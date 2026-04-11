'use client';

import { useRef, useImperativeHandle, forwardRef, useEffect, useCallback } from 'react';
import { parseToBlocks, type Block } from '@/features/streaming/parser/block-parser';

export interface TextBlockStreamHandle {
  feed: (chunk: string) => void;
  complete: () => void;
}

interface TextBlockStreamProps {
  /** Called with the final HTML when streaming completes */
  onComplete: (html: string) => void;
}

/** Characters revealed per frame — smooth, readable pace */
const CHARS_PER_FRAME = 2;
/** Minimum ms between frames to avoid starving the browser */
const MIN_FRAME_INTERVAL = 16;

/**
 * Streaming surface — reveals markdown character-by-character with a
 * subtle ink-bleed animation.
 *
 * Strategy:
 *  - Characters accumulate in `sourceRef` as they arrive via `feed()`.
 *  - A RAF loop reveals CHARS_PER_FRAME characters each frame into `revealedRef`.
 *  - On each frame we parse the revealed markdown into blocks.
 *  - Blocks are identified by DOM child index (nth child = nth block).
 *  - We diff block HTML via djb2 hash — only changed blocks touch the DOM.
 *  - Fresh characters in the active (last) block get wrapped in
 *    `<span class="ink-bleed-char">` with staggered CSS animation delays.
 */
export const TextBlockStream = forwardRef<TextBlockStreamHandle, TextBlockStreamProps>(
  function TextBlockStream({ onComplete }, ref) {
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
     * Walk the DOM of a block element and wrap freshly revealed
     * characters with ink-bleed spans.
     *
     * We track a global character offset across all text nodes so we
     * know which characters are "new" compared to `prevRevealedLen`.
     */
    function applyInkBleedToBlock(
      el: HTMLDivElement,
      prevRevealedLen: number,
      newRevealedLen: number
    ) {
      if (prevRevealedLen >= newRevealedLen) return;

      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
      let node: Node | null;
      let globalOffset = 0;

      while ((node = walker.nextNode())) {
        if (node.nodeType !== Node.TEXT_NODE) {
          continue;
        }

        const text = node.textContent || '';
        const nodeStart = globalOffset;
        const nodeEnd = globalOffset + text.length;

        // Does this text node overlap with the fresh range?
        const freshBegin = Math.max(nodeStart, prevRevealedLen);
        const freshEnd = Math.min(nodeEnd, newRevealedLen);

        if (freshEnd > freshBegin) {
          const textNode = node as Text;
          const localFreshStart = freshBegin - nodeStart;
          const localFreshEnd = freshEnd - nodeStart;
          const before = textNode.textContent!.substring(0, localFreshStart);
          const fresh = textNode.textContent!.substring(localFreshStart, localFreshEnd);
          const after = textNode.textContent!.substring(localFreshEnd);

          const frag = document.createDocumentFragment();
          if (before) frag.appendChild(document.createTextNode(before));

          // Wrap each fresh character in an animated span
          const freshHtml = fresh
            .split('')
            .map((ch, i) => {
              const delay = i * 18;
              const display = ch === ' ' ? '\u00A0' : escapeHtml(ch);
              return `<span class="ink-bleed-char" style="animation:inkBleed 220ms cubic-bezier(.2,.8,.3,1) ${delay}ms both">${display}</span>`;
            })
            .join('');

          const temp = document.createElement('span');
          temp.innerHTML = freshHtml;
          while (temp.firstChild) frag.appendChild(temp.firstChild);

          if (after) frag.appendChild(document.createTextNode(after));

          textNode.parentNode?.replaceChild(frag, textNode);
          // Only process the first overlapping text node to avoid double-wrapping
          return;
        }

        globalOffset = nodeEnd;
      }
    }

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

      let appendCount = 0;
      let updateCount = 0;
      let skipCount = 0;

      for (let idx = 0; idx < blocks.length; idx++) {
        const block = blocks[idx];
        const newHash = hashStr(block.html);
        const oldHash = hashes[idx] ?? 0;

        // Skip unchanged blocks
        if (oldHash === newHash) {
          skipCount++;
          continue;
        }

        let el = container.children[idx] as HTMLDivElement | undefined;

        if (el) {
          el.innerHTML = block.html;
          updateCount++;
        } else {
          el = document.createElement('div');
          el.innerHTML = block.html;
          container.appendChild(el);
          appendCount++;
        }

        // Apply ink-bleed to fresh characters in the last (active) block
        if (idx === blocks.length - 1 && md.length > prevLen) {
          applyInkBleedToBlock(el, prevLen, md.length);
        }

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

      lastRevealedLenRef.current = md.length;

      if (doneRef.current) {
        const fullHtml = blocks.map(b => b.html).join('\n');
        onCompleteRef.current(fullHtml);
      }
    }, []);

    /** RAF-driven animation loop */
    const tick = useCallback((timestamp: number) => {
      if (!lastFrameTimeRef.current) lastFrameTimeRef.current = timestamp;
      const elapsed = timestamp - lastFrameTimeRef.current;

      if (elapsed >= MIN_FRAME_INTERVAL) {
        lastFrameTimeRef.current = timestamp;

        // Reveal new characters from the buffer
        const pending = sourceRef.current.length - revealedRef.current.length;
        if (pending > 0) {
          const reveal = Math.min(pending, CHARS_PER_FRAME);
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
    }), [tick]);

    return (
      <div>
        <style>{`
          .streaming-preview-surface {
            min-height: 300px;
            padding: 1rem;
            border: 3px solid var(--color-ink);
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
          .streaming-preview-surface li { margin: 0.2em 0; line-height: 1.6; }
          .streaming-preview-surface h1 { font-size: 2rem; font-weight: 800; margin: 0.75em 0 0.5em; line-height: 1.2; }
          .streaming-preview-surface h2 { font-size: 1.5rem; font-weight: 700; margin: 0.75em 0 0.5em; line-height: 1.3; }
          .streaming-preview-surface h3 { font-size: 1.25rem; font-weight: 600; margin: 0.75em 0 0.5em; line-height: 1.35; }
          .streaming-preview-surface h4, .streaming-preview-surface h5, .streaming-preview-surface h6 {
            font-weight: 600; margin: 0.5em 0 0.3em; }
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

          /* ── Ink Bleed Character Animation ── */
          .ink-bleed-char {
            display: inline-block;
            color: var(--color-ink);
            filter: blur(2px);
            opacity: 0;
            transform: scale(1.08) translateY(0.5px);
          }
          @keyframes inkBleed {
            0% {
              opacity: 0;
              filter: blur(2.5px);
              transform: scale(1.12) translateY(1px);
              text-shadow: 0 0 4px color-mix(in srgb, var(--color-ink) 40%, transparent);
            }
            25% {
              opacity: 0.7;
              filter: blur(1px);
              transform: scale(1.04) translateY(0.3px);
            }
            60% {
              opacity: 1;
              filter: blur(0px);
              transform: scale(1) translateY(0);
              text-shadow: 0 0 0px transparent;
            }
            100% {
              opacity: 1;
              filter: blur(0px);
              transform: scale(1) translateY(0);
              text-shadow: 0 0 0px transparent;
            }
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
          className="streaming-preview-surface min-h-[300px] overflow-auto max-h-[600px] text-sm"
        />
      </div>
    );
  },
);
