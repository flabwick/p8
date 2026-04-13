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
 * Batch insert multiple text segments
 * Simple insertion without any animation effects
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
  }
}
