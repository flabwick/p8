/**
 * Speculative Formatting Renderer
 * 
 * Handles inline speculative marks (bold, italic, code, links)
 * using ProseMirror decorations. Renders opening formatting
 * as-if-closed until confirmed, with graceful rollback.
 */

import { Editor } from '@tiptap/react';
import { Transaction, Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import type { SpeculativeMark } from '../parser/incremental-markdown-parser';

export interface SpeculativeRendererState {
  /** Active speculative marks */
  marks: SpeculativeMark[];
  /** Position offset in document */
  docOffset: number;
  /** Whether we're in streaming mode */
  isStreaming: boolean;
}

/**
 * ProseMirror plugin for speculative decorations
 */
export function createSpeculativeDecorationPlugin(
  getState: () => SpeculativeRendererState
): Plugin {
  return new Plugin({
    key: new PluginKey('speculative-decorations'),
    props: {
      decorations(state) {
        const rendererState = getState();
        if (!rendererState.isStreaming || rendererState.marks.length === 0) {
          return DecorationSet.empty;
        }

        const { doc } = state;
        const decos: Decoration[] = [];

        for (const mark of rendererState.marks) {
          if (!mark.confirmed && mark.startPos >= 0) {
            // Add speculative decoration
            const from = mark.startPos + rendererState.docOffset;
            const to = from + mark.text.length;

            if (to > from) {
              decos.push(
                Decoration.inline(from, to, {
                  class: `speculative-mark speculative-${mark.type}`,
                  'data-speculative-type': mark.type,
                })
              );
            }
          }
        }

        return decos.length > 0 ? DecorationSet.create(doc, decos) : DecorationSet.empty;
      },
    },
  });
}

/**
 * Stage speculative changes to TipTap editor
 * Applies formatting marks as decorations without committing them
 */
export function stageSpeculativeChanges(
  editor: Editor,
  marks: SpeculativeMark[],
  docOffset: number
): void {
  const tr = editor.state.tr;
  
  // We use decorations only, no actual marks applied yet
  // The plugin handles rendering speculative marks
  editor.view.dispatch(tr);
}

/**
 * Confirm speculative marks and apply real formatting
 * Called when marks are confirmed by closing delimiter
 */
export function confirmSpeculativeMarks(
  editor: Editor,
  marks: SpeculativeMark[],
  docOffset: number
): Transaction | null {
  const tr = editor.state.tr;
  const { schema } = tr.doc.type;

  for (const mark of marks) {
    if (!mark.confirmed) continue;

    const from = mark.startPos + docOffset;
    const to = from + mark.text.length;

    if (to <= from) continue;

    // Apply real mark based on type
    const markType = getMarkType(mark.type, schema);
    if (markType) {
      try {
        tr.addMark(from, to, markType.create());
      } catch (e) {
        // Mark may not be applicable (e.g., across nodes)
        // Gracefully skip
      }
    }
  }

  if (tr.docChanged) {
    return tr;
  }

  return null;
}

/**
 * Rollback unconfirmed speculative marks
 * Called when stream ends or on error
 */
export function rollbackSpeculativeMarks(
  marks: SpeculativeMark[]
): void {
  // Filter out unconfirmed marks
  for (let i = marks.length - 1; i >= 0; i--) {
    if (!marks[i].confirmed) {
      marks.splice(i, 1);
    }
  }
}

/**
 * Get TipTap mark type from speculative mark type
 */
function getMarkType(type: string, schema: any): any {
  switch (type) {
    case 'bold':
      return schema.marks.strong || schema.marks.bold;
    case 'italic':
      return schema.marks.em;
    case 'code':
      return schema.marks.code;
    case 'strikethrough':
      return schema.marks.strike || schema.marks.strikethrough;
    case 'link':
      return schema.marks.link;
    default:
      return null;
  }
}

/**
 * Insert text with ink bleed animation
 * Creates character spans with fade-in effect
 */
export function insertTextWithInkBleed(
  editor: Editor,
  text: string,
  position?: number
): void {
  const { tr } = editor.state;
  const pos = position ?? tr.selection.from;

  // Insert text
  tr.insertText(text, pos);
  editor.view.dispatch(tr);
  
  // Apply ink bleed animation to newly inserted characters
  applyInkBleedToRange(editor, pos, pos + text.length);
}

/**
 * Apply ink bleed CSS to a range in the editor
 */
function applyInkBleedToRange(
  editor: Editor,
  from: number,
  to: number
): void {
  const dom = editor.view.domAtPos?.(from);
  if (!dom) return;
  
  // Find the text node and apply animation classes
  const node = dom.node;
  if (node.nodeType === Node.TEXT_NODE) {
    const parent = node.parentElement;
    if (parent) {
      // Wrap each character in a span with ink bleed animation
      // This is expensive, so we do it sparingly
      const text = node.textContent || '';
      parent.innerHTML = text
        .split('')
        .map((char, i) => {
          const delay = i * 20; // 20ms stagger
          return `<span class="ink-bleed-char" style="animation: inkBleed 180ms ease-out ${delay}ms both; display: inline;">${escapeHtml(char)}</span>`;
        })
        .join('');
    }
  }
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
 * Batch insert multiple text segments
 */
export function batchInsertText(
  editor: Editor,
  segments: Array<{ text: string; pos: number }>,
  batchSize: number = 3
): void {
  // Sort by position
  segments.sort((a, b) => a.pos - b.pos);
  
  // Process in batches
  for (let i = 0; i < segments.length; i += batchSize) {
    const batch = segments.slice(i, i + batchSize);
    
    // Single transaction for the batch
    const tr = editor.state.tr;
    for (const segment of batch) {
      tr.insertText(segment.text, segment.pos);
    }
    editor.view.dispatch(tr);
    
    // Apply ink bleed to each segment
    for (const segment of batch) {
      applyInkBleedToRange(editor, segment.pos, segment.pos + segment.text.length);
    }
  }
}
