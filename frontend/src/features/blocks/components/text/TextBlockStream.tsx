'use client';

import { useRef, useImperativeHandle, forwardRef, useEffect, useCallback } from 'react';
import { parseToBlocks, type Block } from '@/features/streaming/parser/block-parser';

export interface TextBlockStreamHandle {
  feed: (chunk: string) => void;
  complete: () => void;
  /** Set the chars revealed per frame (1-50) */
  setSpeed: (charsPerFrame: number) => void;
  /** Get current speed */
  getSpeed: () => number;
}

interface TextBlockStreamProps {
  /** Called with the final HTML when streaming completes */
  onComplete: (html: string) => void;
  /** Initial chars per frame (default: 2) */
  initialCharsPerFrame?: number;
  onReorderClick?: () => void;
}

/** Characters revealed per frame — smooth, readable pace */
const CHARS_PER_FRAME = 2;
/** Minimum ms between frames to avoid starving the browser */
const MIN_FRAME_INTERVAL = 16;

/**
 * Streaming surface — reveals markdown character-by-character.
 *
 * Strategy:
 *  - Characters accumulate in `sourceRef` as they arrive via `feed()`.
 *  - A RAF loop reveals charsPerFrame characters each frame into `revealedRef`.
 *  - On each frame we parse the revealed markdown into blocks.
 *  - Blocks are identified by DOM child index (nth child = nth block).
 *  - We diff block HTML via djb2 hash — only changed blocks touch the DOM.
 *  - Headings are progressively folded as new headings appear.
 *  - User can manually fold/unfold headings during streaming.
 */
export const TextBlockStream = forwardRef<TextBlockStreamHandle, TextBlockStreamProps>(
  function TextBlockStream({ onComplete, initialCharsPerFrame = 2, onReorderClick }, ref) {
    const sourceRef = useRef('');
    const revealedRef = useRef('');
    const doneRef = useRef(false);
    const containerRef = useRef<HTMLDivElement>(null);
    const contentHashRef = useRef<number[]>([]);
    const lastRevealedLenRef = useRef(0);
    const onCompleteRef = useRef(onComplete);
    onCompleteRef.current = onComplete;
    const animFrameRef = useRef<number>(0);
    const lastFrameTimeRef = useRef(0);
    const foldedHeadingsRef = useRef<Map<number, boolean>>(new Map());
    const charsPerFrameRef = useRef(initialCharsPerFrame);

    // Simple string hash (djb2)
    function hashStr(s: string): number {
      let h = 5381;
      for (let i = 0; i < s.length; i++) {
        h = ((h << 5) + h) ^ s.charCodeAt(i);
      }
      return h >>> 0;
    }

    function escapeHtml(text: string): string {
      return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
    }

    /**
     * Apply progressive folding logic to headings as new ones appear.
     * When a new heading of level N appears, fold all previous headings
     * that are at the same or lower level (higher number = lower level).
     */
    const applyProgressiveFolding = useCallback(() => {
      const container = containerRef.current;
      if (!container) return;

      // Get all block divs
      const blockDivs = Array.from(container.children) as HTMLElement[];

      // Find which block indices contain collapsible headings
      const headingBlockIndices: number[] = [];
      blockDivs.forEach((div, idx) => {
        if (div.querySelector('.collapsible-heading-wrapper')) {
          headingBlockIndices.push(idx);
        }
      });

      // For each heading block, determine if it should be folded
      for (let i = 0; i < headingBlockIndices.length; i++) {
        const blockIdx = headingBlockIndices[i];
        const blockDiv = blockDivs[blockIdx];
        const wrapper = blockDiv.querySelector('.collapsible-heading-wrapper') as HTMLElement;
        if (!wrapper) continue;

        const level = parseInt(wrapper.getAttribute('data-level') || '1', 10);
        const manualFoldState = foldedHeadingsRef.current.get(blockIdx);

        // Look ahead: if there's a heading at same or higher level after this one,
        // this heading should be folded
        let shouldAutoFold = false;
        for (let j = i + 1; j < headingBlockIndices.length; j++) {
          const nextBlockIdx = headingBlockIndices[j];
          const nextBlockDiv = blockDivs[nextBlockIdx];
          const nextWrapper = nextBlockDiv.querySelector('.collapsible-heading-wrapper') as HTMLElement;
          if (!nextWrapper) continue;
          const nextLevel = parseInt(nextWrapper.getAttribute('data-level') || '1', 10);
          if (nextLevel <= level) {
            shouldAutoFold = true;
            break;
          }
        }

        // If user manually unfolded, respect that
        if (manualFoldState === false) continue;

        // Apply fold state
        const isFolded = wrapper.getAttribute('data-folded') === 'true';
        if (shouldAutoFold && !isFolded) {
          wrapper.setAttribute('data-folded', 'true');
          foldContent(blockDivs, blockIdx, level);
        } else if (!shouldAutoFold && isFolded && manualFoldState !== true) {
          // Auto-unfold if it was auto-folded and no longer should be
          wrapper.setAttribute('data-folded', 'false');
          unfoldContent(blockDivs, blockIdx, level);
        }
      }
    }, []);

    /**
     * Fold content: hide all block divs between this heading and the next
     * heading of the same or higher level.
     */
    function foldContent(
      blockDivs: HTMLElement[],
      currentIdx: number,
      level: number
    ) {
      for (let i = currentIdx + 1; i < blockDivs.length; i++) {
        const div = blockDivs[i];
        const wrapper = div.querySelector('.collapsible-heading-wrapper');
        if (wrapper) {
          const siblingLevel = parseInt(wrapper.getAttribute('data-level') || '1', 10);
          if (siblingLevel <= level) break;
        }
        div.style.display = 'none';
      }
    }

    /**
     * Unfold content: show all block divs between this heading and the next
     * heading of the same or higher level.
     */
    function unfoldContent(
      blockDivs: HTMLElement[],
      currentIdx: number,
      level: number
    ) {
      for (let i = currentIdx + 1; i < blockDivs.length; i++) {
        const div = blockDivs[i];
        const wrapper = div.querySelector('.collapsible-heading-wrapper');
        if (wrapper) {
          const siblingLevel = parseInt(wrapper.getAttribute('data-level') || '1', 10);
          if (siblingLevel <= level) break;
        }
        div.style.display = '';
      }
    }

    /**
     * No-op — ink bleed removed, text renders directly.
     */
    function applyInkBleedToBlock(
      _el: HTMLDivElement,
      _prevRevealedLen: number,
      _newRevealedLen: number
    ) {
      // Ink bleed animation removed - text renders as plain text
    }

    /**
     * Handle fold/unfold clicks on headings during streaming.
     */
    const handleFoldClick = useCallback((e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const btn = target.closest('[data-fold-toggle]') || target.closest('.fold-chevron') || target.closest('.heading-dots-btn');
      if (!btn) return;

      e.preventDefault();
      e.stopPropagation();

      // Find the wrapper
      const wrapper = target.closest('.collapsible-heading-wrapper');
      if (!wrapper) return;

      const container = containerRef.current;
      if (!container) return;

      const blockDivs = Array.from(container.children) as HTMLElement[];

      // Find which block div contains this wrapper
      let currentIdx = -1;
      for (let i = 0; i < blockDivs.length; i++) {
        if (blockDivs[i].contains(wrapper)) {
          currentIdx = i;
          break;
        }
      }
      if (currentIdx === -1) return;

      const level = parseInt(wrapper.getAttribute('data-level') || '1', 10);
      const isFolded = wrapper.getAttribute('data-folded') === 'true';
      const newFolded = !isFolded;

      wrapper.setAttribute('data-folded', newFolded.toString());

      // Track manual fold state
      foldedHeadingsRef.current.set(currentIdx, newFolded);

      if (newFolded) {
        foldContent(blockDivs, currentIdx, level);
      } else {
        unfoldContent(blockDivs, currentIdx, level);
      }
    }, []);

    /**
     * Render the currently revealed markdown into the container.
     * Uses block-level hashing to skip unchanged DOM nodes.
     */
    const render = useCallback(() => {
      const container = containerRef.current;
      if (!container) return;

      const md = revealedRef.current;
      if (!md) return;

      const blocks = parseToBlocks(md);
      const hashes = contentHashRef.current;
      const prevLen = lastRevealedLenRef.current;

      for (let idx = 0; idx < blocks.length; idx++) {
        const block = blocks[idx];
        const newHash = hashStr(block.html);
        const oldHash = hashes[idx] ?? 0;

        // Skip unchanged blocks
        if (oldHash === newHash) {
          continue;
        }

        // Before updating, capture fold state of headings in this block
        const oldEl = container.children[idx] as HTMLDivElement | undefined;
        let oldFoldedState = false;

        if (oldEl) {
          const wrapper = oldEl.querySelector('.collapsible-heading-wrapper');
          if (wrapper) {
            oldFoldedState = wrapper.getAttribute('data-folded') === 'true';
          }
        }

        let el = container.children[idx] as HTMLDivElement | undefined;

        if (el) {
          el.innerHTML = block.html;
        } else {
          el = document.createElement('div');
          el.innerHTML = block.html;
          container.appendChild(el);
        }

        // Restore fold state
        const wrapper = el.querySelector('.collapsible-heading-wrapper');
        if (wrapper && oldFoldedState) {
          wrapper.setAttribute('data-folded', 'true');
        }

        // No ink-bleed applied - text renders directly

        // Update hash tracking
        if (idx >= hashes.length) {
          hashes.push(newHash);
        } else {
          hashes[idx] = newHash;
        }
      }

      // Remove excess DOM children (rare — content normally only grows)
      while (container.children.length > blocks.length) {
        container.removeChild(container.lastChild!);
      }

      // Apply progressive folding after rendering
      applyProgressiveFolding();

      lastRevealedLenRef.current = md.length;

      if (doneRef.current) {
        const fullHtml = blocks.map(b => b.html).join('\n');
        onCompleteRef.current(fullHtml);
      }
    }, [applyProgressiveFolding]);

    /** RAF-driven animation loop */
    const tick = useCallback((timestamp: number) => {
      if (!lastFrameTimeRef.current) lastFrameTimeRef.current = timestamp;
      const elapsed = timestamp - lastFrameTimeRef.current;

      if (elapsed >= MIN_FRAME_INTERVAL) {
        lastFrameTimeRef.current = timestamp;

        // Reveal new characters from the buffer
        const pending = sourceRef.current.length - revealedRef.current.length;
        if (pending > 0) {
          const reveal = Math.min(pending, charsPerFrameRef.current);
          const newLen = revealedRef.current.length + reveal;
          revealedRef.current = sourceRef.current.substring(0, newLen);
        }

        render();

        // Update the done-class on the container for cursor visibility
        const container = containerRef.current;
        if (container) {
          container.classList.toggle('is-done', doneRef.current);
        }

        // Keep looping while there's content to reveal or we're not done
        if (revealedRef.current.length < sourceRef.current.length || !doneRef.current) {
          animFrameRef.current = requestAnimationFrame(tick);
        } else {
          animFrameRef.current = 0; // signal loop has stopped
        }
      } else {
        animFrameRef.current = requestAnimationFrame(tick);
      }
    }, [render]);

    /** Start / stop the RAF loop */
    useEffect(() => {
      animFrameRef.current = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(animFrameRef.current);
    }, [tick]);

    // Attach fold click handler
    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;
      
      container.addEventListener('click', handleFoldClick);
      return () => container.removeEventListener('click', handleFoldClick);
    }, [handleFoldClick]);

    useImperativeHandle(ref, () => ({
      feed: (chunk: string) => {
        sourceRef.current += chunk;
        // Restart the loop if it stopped
        if (!animFrameRef.current) {
          lastFrameTimeRef.current = 0;
          animFrameRef.current = requestAnimationFrame(tick);
        }
      },
      complete: () => {
        doneRef.current = true;
      },
      setSpeed: (charsPerFrame: number) => {
        charsPerFrameRef.current = Math.max(1, Math.min(50, charsPerFrame));
      },
      getSpeed: () => charsPerFrameRef.current,
    }), [tick]);

    return (
      <div>
        <style>{`
          .streaming-preview-surface {
            padding: 1rem;
            background: var(--color-surface-raised);
            color: var(--color-ink);
            font-family: var(--font-sans);
            position: relative;
          }
          .streaming-preview-surface p { margin: 0.5em 0; line-height: 1.7; }
          .streaming-preview-surface strong { font-weight: 700; }
          .streaming-preview-surface em { font-style: italic; }
          .streaming-preview-surface u { text-decoration: underline; }
          .streaming-preview-surface blockquote {
            border-left: 4px solid var(--color-primary);
            padding-left: 1em; margin: 0.5em 0; font-style: italic;
            background: color-mix(in srgb, var(--color-primary) 8%, transparent);
            border-radius: 0 0.5rem 0.5rem 0;
          }
          .streaming-preview-surface ul, .streaming-preview-surface ol { margin: 0.5em 0; padding-left: 1.5em; }
          .streaming-preview-surface ul { list-style-type: disc; }
          .streaming-preview-surface ol { list-style-type: decimal; }
          .streaming-preview-surface li { margin: 0.2em 0; line-height: 1.6; }
          .streaming-preview-surface li::marker { color: var(--color-ink, inherit); }
          .streaming-preview-surface hr {
            border: none; border-top: 2px solid var(--color-ink-light); margin: 1.5em 0; }
          .streaming-preview-surface pre {
            background: var(--color-surface-deep, #1e1e1e); color: var(--color-ink, #eee);
            padding: 1rem; border-radius: 4px; overflow-x: auto;
            font-family: var(--font-mono, monospace); font-size: 0.875rem; line-height: 1.6;
            border: 2px solid var(--color-ink, #111); margin: 0.75em 0; }
          .streaming-preview-surface pre code { background: none; padding: 0; color: inherit; font-size: inherit; }
          .streaming-preview-surface code {
            font-family: var(--font-mono, monospace);
            background: color-mix(in srgb, var(--color-ink-muted, #888) 12%, transparent);
            padding: 0.1em 0.3em; border-radius: 3px; font-size: 0.9em; }
          .streaming-preview-surface table { border-collapse: collapse; width: 100%; margin: 0.75em 0; }
          .streaming-preview-surface th, .streaming-preview-surface td {
            border: 1px solid var(--color-ink-light, #ccc); padding: 6px 12px; text-align: left; }
          .streaming-preview-surface th {
            background: var(--color-surface-deep, #f5f5f5); font-weight: 600;
            font-size: 0.85em; text-transform: uppercase; letter-spacing: 0.03em; }
          .streaming-preview-surface a { color: var(--color-primary, #3b82f6); text-decoration: underline; }

          /* Collapsible heading styles matching edit mode */
          .streaming-preview-surface .collapsible-heading-wrapper {
            position: relative;
            margin: 0.75em 0 0.5em;
          }
          .streaming-preview-surface .collapsible-heading-row {
            display: flex;
            align-items: center;
            gap: 0.4em;
            padding: 0.4em 0.6em;
            border: 2px solid var(--color-ink);
            border-radius: 0;
            background: var(--color-surface-raised);
            transition: box-shadow 0s steps(1);
          }
          .streaming-preview-surface .collapsible-heading-row:hover {
            box-shadow: 2px 2px 0 0 var(--color-ink);
          }
          .streaming-preview-surface .fold-chevron {
            color: var(--color-ink-muted);
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            height: 1.5rem;
            width: 1.5rem;
            border-radius: 0.125rem;
            transition: color 0.15s, background-color 0.15s;
            flex-shrink: 0;
            margin-top: 0.1em;
          }
          .streaming-preview-surface .fold-chevron:hover {
            color: var(--color-ink);
            background: var(--color-state-hover);
          }
          .streaming-preview-surface .fold-chevron svg {
            height: 1rem;
            width: 1rem;
            transition: transform 0.15s;
          }
          .streaming-preview-surface .collapsible-heading-wrapper[data-folded="true"] .fold-chevron svg {
            transform: rotate(-90deg);
          }
          .streaming-preview-surface .heading-content {
            flex: 1;
            min-width: 0;
          }
          .streaming-preview-surface .heading-content > * {
            margin: 0 !important;
            padding: 0 !important;
            border: none !important;
            background: transparent !important;
          }
          .streaming-preview-surface .heading-level-marker {
            color: var(--color-ink-light);
            background: var(--color-surface-deep);
            border: 1px solid var(--color-ink-light);
            opacity: 0.6;
            transition: opacity 0.15s ease;
            margin-left: auto;
            font-size: 0.55em;
            font-weight: 700;
            letter-spacing: 0.05em;
            padding: 0.05em 0.25em;
            border-radius: 0.125rem;
            flex-shrink: 0;
          }
          .streaming-preview-surface .collapsible-heading-row:hover .heading-level-marker {
            opacity: 0.9;
          }
          .streaming-preview-surface .heading-options {
            position: relative;
            flex-shrink: 0;
            margin-top: 0.15em;
          }
          .streaming-preview-surface .heading-dots-btn {
            color: var(--color-ink-light);
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            height: 1.5rem;
            width: 1.5rem;
            border-radius: 0.125rem;
            transition: color 0.15s, background-color 0.15s;
          }
          .streaming-preview-surface .heading-dots-btn:hover {
            color: var(--color-ink);
            background: var(--color-state-hover);
          }
          .streaming-preview-surface .heading-dots-btn svg {
            height: 0.875rem;
            width: 0.875rem;
          }

          /* Heading level sizes */
          .streaming-preview-surface .collapsible-heading-wrapper[data-level="1"] .heading-content {
            font-size: 2rem;
            font-weight: 800;
            line-height: 1.2;
            letter-spacing: -0.025em;
          }
          .streaming-preview-surface .collapsible-heading-wrapper[data-level="2"] .heading-content {
            font-size: 1.5rem;
            font-weight: 700;
            line-height: 1.3;
            letter-spacing: -0.015em;
          }
          .streaming-preview-surface .collapsible-heading-wrapper[data-level="3"] .heading-content {
            font-size: 1.25rem;
            font-weight: 600;
            line-height: 1.35;
          }
          .streaming-preview-surface .collapsible-heading-wrapper[data-level="4"] .heading-content {
            font-size: 1.125rem;
            font-weight: 600;
            line-height: 1.4;
          }
          .streaming-preview-surface .collapsible-heading-wrapper[data-level="5"] .heading-content {
            font-size: 1rem;
            font-weight: 600;
            line-height: 1.45;
          }
          .streaming-preview-surface .collapsible-heading-wrapper[data-level="6"] .heading-content {
            font-size: 0.875rem;
            font-weight: 600;
            line-height: 1.5;
          }

          /* Folded content ellipsis */
          .streaming-preview-surface .folded-ellipsis {
            color: var(--color-ink-muted);
            font-weight: 700;
            letter-spacing: 0.1em;
            opacity: 0.65;
            cursor: pointer;
            transition: opacity 0.1s ease;
            margin-left: 0.1em;
            display: inline;
          }
          .streaming-preview-surface .folded-ellipsis:hover {
            opacity: 1;
          }

          /* ── Blinking cursor for incomplete code fences ── */
          .streaming-cursor {
            display: inline-block;
            animation: blink 1s step-end infinite;
            color: var(--color-primary);
            font-weight: 400;
          }
          @keyframes blink {
            0%, 100% { opacity: 1; }
            50% { opacity: 0; }
          }

          /* ── Blinking insertion cursor (pseudo-element) ── */
          .streaming-preview-surface::after {
            content: '\u258C';
            display: inline-block;
            color: var(--color-primary);
            animation: blink 1s step-end infinite;
            font-weight: 400;
            margin-left: 1px;
            pointer-events: none;
          }
          .streaming-preview-surface.is-done::after {
            display: none;
          }
        `}</style>

        <div
          ref={containerRef}
          className="streaming-preview-surface text-sm"
        />
      </div>
    );
  },
);
