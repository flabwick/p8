/**
 * TipTap Streaming Renderer
 *
 * Receives raw text and inserts it into a TipTap editor
 * using batched transactions — one transaction per frame,
 * not per character. Also applies speculative CSS
 * decorations for bold/italic/code marks during streaming.
 */

import type { Editor } from '@tiptap/react';
import { Plugin, PluginKey, type EditorState } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import type { SpeculativeMark } from '../parser/IncrementalParser';

export interface TipTapRendererOptions {
  editor: Editor;
  enableSpeculativeDecorations?: boolean;
}

/**
 * Batched text renderer for streaming.
 * Call processText() each frame, then flush() to commit.
 */
export class TipTapRenderer {
  private editor: Editor;
  private insertPos: number;
  private pendingText = '';
  private enableDecorations: boolean;
  private speculativeMarks: SpeculativeMark[] = [];

  constructor(options: TipTapRendererOptions) {
    this.editor = options.editor;
    this.enableDecorations = options.enableSpeculativeDecorations ?? true;
    this.insertPos = this.editor.state.doc.content.size;
  }

  /** Reset insert position to end of document */
  resetPosition(): void {
    this.insertPos = this.editor.state.doc.content.size;
    this.pendingText = '';
  }

  /** Get current insert position */
  getPosition(): number {
    return this.insertPos;
  }

  /** Set insert position explicitly */
  setPosition(pos: number): void {
    this.insertPos = pos;
  }

  /**
   * Queue raw text for insertion.
   * Call flush() to commit as a single transaction.
   */
  processText(text: string): void {
    this.pendingText += text;
  }

  /** Flush all pending text as one transaction */
  flush(): void {
    if (!this.pendingText) return;

    const { tr } = this.editor.state;
    tr.insertText(this.pendingText, this.insertPos);
    this.editor.view.dispatch(tr);
    this.insertPos += this.pendingText.length;
    this.pendingText = '';
  }

  // ── Speculative marks ──

  /** Update the list of active speculative marks (for decoration rendering) */
  setSpeculativeMarks(marks: SpeculativeMark[]): void {
    this.speculativeMarks = marks;
  }

  /** Get current speculative marks */
  getSpeculativeMarks(): SpeculativeMark[] {
    return this.speculativeMarks;
  }

  // ── ProseMirror plugin for speculative decorations ──

  /**
   * Returns a ProseMirror plugin that renders speculative marks
   * as CSS decorations (no DOM mutation — just visual styling).
   */
  createSpeculativePlugin(): Plugin {
    const renderer = this;

    return new Plugin({
      key: new PluginKey('streaming-speculative'),
      props: {
        decorations: (state: EditorState) => {
          if (!renderer.enableDecorations) return DecorationSet.empty;

          const marks = renderer.speculativeMarks;
          if (marks.length === 0) return DecorationSet.empty;

          const decos: Decoration[] = [];

          for (const mark of marks) {
            if (mark.confirmed) continue;
            if (mark.text.length === 0) continue;

            // Absolute positions: from the end of the document back to the mark start
            // Marks are tracked relative to the streaming start
            const docSize = state.doc.content.size;
            const textEnd = renderer.insertPos;
            const markEnd = textEnd;
            const markStart = markEnd - mark.text.length;

            if (markStart >= 0 && markEnd > markStart) {
              decos.push(
                Decoration.inline(markStart, markEnd, {
                  class: `speculative-mark speculative-${mark.type}`,
                  'data-speculative-type': mark.type,
                }),
              );
            }
          }

          return decos.length > 0 ? DecorationSet.create(state.doc, decos) : DecorationSet.empty;
        },
      },
    });
  }
}

/**
 * Insert multiple text segments in a single transaction.
 * Segments must be sorted by position (ascending).
 */
export function batchInsertText(
  editor: Editor,
  segments: Array<{ text: string; pos: number }>,
): void {
  if (segments.length === 0) return;

  const sorted = [...segments].sort((a, b) => a.pos - b.pos);
  const tr = editor.state.tr;

  // Insert in reverse order to avoid position shifting
  for (let i = sorted.length - 1; i >= 0; i--) {
    tr.insertText(sorted[i].text, sorted[i].pos);
  }
  editor.view.dispatch(tr);
}
