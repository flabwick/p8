'use client';

import { useRef, useImperativeHandle, forwardRef, useEffect } from 'react';
import { parseToBlocks, type Block } from '@/features/streaming/parser/block-parser';

export interface TextBlockStreamHandle {
  feed: (chunk: string) => void;
  complete: () => void;
}

interface TextBlockStreamProps {
  /** Called with the final HTML when streaming completes */
  onComplete: (html: string) => void;
}

const RENDER_THROTTLE = 150;

/**
 * Streaming surface — renders markdown block-by-block as it arrives.
 *
 * Uses DOM child index as block identity: the nth child element is block n.
 * When new blocks appear, we insert them at the correct position via
 * insertBefore. Existing blocks are only re-rendered if their HTML content
 * actually changed (detected via djb2 hash).
 *
 * No full teardown. No O(n²) destruction. DOM only grows.
 */
export const TextBlockStream = forwardRef<TextBlockStreamHandle, TextBlockStreamProps>(
  function TextBlockStream({ onComplete }, ref) {
    const bufferRef = useRef('');
    const doneRef = useRef(false);
    const containerRef = useRef<HTMLDivElement>(null);
    // Track rendered block content: childIndex → hash of html
    const contentHashRef = useRef<number[]>([]);
    const onCompleteRef = useRef(onComplete);
    onCompleteRef.current = onComplete;

    // Simple string hash (djb2)
    function hashStr(s: string): number {
      let h = 5381;
      for (let i = 0; i < s.length; i++) {
        h = ((h << 5) + h) ^ s.charCodeAt(i);
      }
      return h >>> 0;
    }

    const render = () => {
      const t0 = performance.now();
      const container = containerRef.current;
      if (!container) return;

      const md = bufferRef.current;
      if (!md && !doneRef.current) return;

      // Parse into blocks
      const blocks = parseToBlocks(md);
      const parseMs = performance.now() - t0;
      const hashes = contentHashRef.current;

      let appendCount = 0;
      let updateCount = 0;
      let skipCount = 0;

      // DOM children count = number of blocks we've rendered
      const domCount = container.children.length;

      for (let idx = 0; idx < blocks.length; idx++) {
        const block = blocks[idx];
        const newHash = hashStr(block.html);
        const oldHash = hashes[idx];

        // Content unchanged — skip entirely
        if (oldHash === newHash) {
          skipCount++;
          continue;
        }

        let el = container.children[idx] as HTMLDivElement | undefined;
        if (el) {
          // Existing block — update in place
          el.innerHTML = block.html;
          updateCount++;
        } else {
          // New block — append at end
          el = document.createElement('div');
          el.innerHTML = block.html;
          container.appendChild(el);
          appendCount++;
        }

        // Extend hash array if needed
        if (idx >= hashes.length) {
          hashes.push(newHash);
        } else {
          hashes[idx] = newHash;
        }
      }

      // Remove excess DOM children (shouldn't happen with growing content)
      while (container.children.length > blocks.length) {
        container.removeChild(container.lastChild!);
      }

      const domMs = performance.now() - t0 - parseMs;
      const totalMs = performance.now() - t0;
      
      // Log per-block details occasionally
      if (blocks.length <= 8 && (blocks.length > hashes.length - 2)) {
        blocks.forEach((b, idx) => {
          const h = hashStr(b.html);
          const prev = hashes[idx];
          const changed = prev !== h;
          console.log(`[block] idx=${idx} type=${b.type} len=${b.html.length} changed=${changed} "${b.html.substring(0, 40)}"`);
        });
      }
      
      console.log(
        `[stream] parse=${parseMs.toFixed(1)}ms dom=${domMs.toFixed(1)}ms total=${totalMs.toFixed(1)}ms ` +
        `blocks=${blocks.length} new=${appendCount} upd=${updateCount} skip=${skipCount} ` +
        `mdLen=${md.length} lines=${md.split('\n').length} dom=${domCount}`
      );

      if (doneRef.current) {
        const fullHtml = blocks.map(b => b.html).join('\n');
        console.log(`[stream] COMPLETE totalBlocks=${blocks.length}`);
        onCompleteRef.current(fullHtml);
      }
    };

    useEffect(() => {
      const id = setInterval(render, RENDER_THROTTLE);
      return () => clearInterval(id);
    }, []);

    useImperativeHandle(ref, () => ({
      feed: (chunk: string) => {
        bufferRef.current += chunk;
      },
      complete: () => {
        doneRef.current = true;
      },
    }), []);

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
        `}</style>

        <div
          ref={containerRef}
          className="streaming-preview-surface min-h-[300px] overflow-auto max-h-[600px] text-sm"
        />
      </div>
    );
  },
);
