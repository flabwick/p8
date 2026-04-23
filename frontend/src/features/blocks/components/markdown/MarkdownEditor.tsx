import { useState, useMemo, useCallback } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import {
  EditorView,
  ViewPlugin,
  Decoration,
  ViewUpdate,
  DecorationSet,
  keymap,
} from '@codemirror/view';
import { RangeSetBuilder, Transaction, Prec } from '@codemirror/state';

interface MarkdownEditorProps {
  content: string;
  onChange: (value: string) => void;
  readOnly?: boolean;
  onDoubleClick?: () => void;
}

function parseHeadings(content: string): { lineNum: number; id: string; level: number }[] {
  const lines = content.split('\n');
  const headings: { lineNum: number; id: string; level: number }[] = [];
  let counter = 0;
  for (let i = 0; i < lines.length; i++) {
    const match = lines[i].match(/^(#{1,6})\s+(.+)$/);
    if (match) {
      counter++;
      headings.push({ lineNum: i + 1, id: `heading-${counter}`, level: match[1].length });
    }
  }
  return headings;
}

// ── List helpers ──
interface ListInfo {
  indent: number;
  marker: string; // e.g., "-", "1.", "*"
  isOrdered: boolean;
  content: string;
}

function parseListItem(line: string): ListInfo | null {
  // Match unordered list: optional spaces, then -, *, or +, then space(s), then content
  const ulMatch = line.match(/^(\s*)([-*+])\s+(.*)$/);
  if (ulMatch) {
    return {
      indent: ulMatch[1].length,
      marker: ulMatch[2],
      isOrdered: false,
      content: ulMatch[3],
    };
  }
  // Match ordered list: optional spaces, then digits and period, then space(s), then content
  const olMatch = line.match(/^(\s*)(\d+)\.\s+(.*)$/);
  if (olMatch) {
    return {
      indent: olMatch[1].length,
      marker: `${olMatch[2]}.`,
      isOrdered: true,
      content: olMatch[3],
    };
  }
  return null;
}

function getListContinuation(prevLine: string): string | null {
  const info = parseListItem(prevLine);
  if (!info) return null;

  if (info.isOrdered) {
    const num = parseInt(info.marker, 10);
    return `${' '.repeat(info.indent)}${num + 1}. `;
  }
  return `${' '.repeat(info.indent)}${info.marker} `;
}

// ── Auto-indent list markers on typing ──
function listAutoIndentPlugin(readOnly: boolean) {
  return ViewPlugin.fromClass(
    class {
      update(update: ViewUpdate) {
        if (readOnly) return;
        if (!update.docChanged) return;

        let lastInsert = '';
        let cursorPos = 0;
        update.changes.iterChanges((_fromA, _toA, _fromB, toB, inserted) => {
          lastInsert = inserted.toString();
          cursorPos = toB;
        });

        // Only care when user types a single space
        if (lastInsert !== ' ') return;

        // Use setTimeout to dispatch after current transaction completes
        setTimeout(() => {
          const state = update.view.state;
          const line = state.doc.lineAt(cursorPos);
          const cursorOffset = cursorPos - line.from;
          const textBeforeCursor = line.text.slice(0, cursorOffset);

          // Check if space completed a list marker
          const ulMarker = textBeforeCursor.match(/^(\s*)([-*+]) $/);
          const olMarker = textBeforeCursor.match(/^(\s*)(\d+)\. $/);
          const markerMatch = ulMarker || olMarker;

          if (!markerMatch || line.number <= 1) return;

          // Search backward for the nearest list item (skip empty lines and non-list lines)
          let prevListInfo: ListInfo | null = null;
          let searchLine = line.number - 1;
          while (searchLine >= 1) {
            const prevLine = state.doc.line(searchLine);
            prevListInfo = parseListItem(prevLine.text);
            if (prevListInfo) break;
            // Stop searching if we hit a non-empty, non-list line (like a paragraph)
            if (prevLine.text.trim() !== '') break;
            searchLine--;
          }

          if (!prevListInfo) return;

          const targetIndent = prevListInfo.indent;
          const currentIndent = markerMatch[1].length;
          if (currentIndent === targetIndent) return;

          const fullText = `${' '.repeat(targetIndent)}${markerMatch[2]} `;

          update.view.dispatch({
            changes: { from: line.from, to: cursorPos, insert: fullText },
            selection: { anchor: line.from + fullText.length },
            scrollIntoView: true,
            annotations: [Transaction.addToHistory.of(true)],
          });
        }, 0);
      }
    },
  );
}

// ── List keymap (highest priority to override defaults) ──
function listKeymapPlugin(readOnly: boolean) {
  return Prec.highest(keymap.of([
    {
      key: 'Tab',
      run: (view) => {
        if (readOnly) return false;
        const state = view.state;
        const { from } = state.selection.main;
        const line = state.doc.lineAt(from);
        const listInfo = parseListItem(line.text);
        if (!listInfo) return false;

        const newIndent = listInfo.indent + 2;
        const newText = `${' '.repeat(newIndent)}${listInfo.marker} ${listInfo.content}`;
        view.dispatch({
          changes: { from: line.from, to: line.to, insert: newText },
          selection: { anchor: from + 2 },
          scrollIntoView: true,
        });
        return true;
      },
    },
    {
      key: 'Shift-Tab',
      run: (view) => {
        if (readOnly) return false;
        const state = view.state;
        const { from } = state.selection.main;
        const line = state.doc.lineAt(from);
        const listInfo = parseListItem(line.text);
        if (!listInfo) return false;

        const newIndent = Math.max(0, listInfo.indent - 2);
        const newText = `${' '.repeat(newIndent)}${listInfo.marker} ${listInfo.content}`;
        view.dispatch({
          changes: { from: line.from, to: line.to, insert: newText },
          selection: { anchor: Math.max(line.from + newIndent, from - 2) },
          scrollIntoView: true,
        });
        return true;
      },
    },
    {
      key: 'Enter',
      run: (view) => {
        if (readOnly) return false;
        const state = view.state;
        const { from } = state.selection.main;
        const line = state.doc.lineAt(from);
        const listInfo = parseListItem(line.text);

        // Empty list item → remove marker, leave blank line
        if (listInfo && listInfo.content.trim() === '') {
          view.dispatch({
            changes: { from: line.from, to: line.to, insert: '' },
            selection: { anchor: line.from },
            scrollIntoView: true,
          });
          return true;
        }

        // On a list item → continue list on next line
        if (listInfo) {
          const cont = getListContinuation(line.text);
          if (cont) {
            const insertStr = '\n' + cont;
            // Insert at end of line (line.to - but not including line break)
            // We replace the line with itself + newline + continuation
            const newLineText = line.text + insertStr;
            view.dispatch({
              changes: { from: line.from, to: line.to, insert: newLineText },
              selection: { anchor: line.from + line.text.length + insertStr.length },
              scrollIntoView: true,
            });
            return true;
          }
        }
        return false;
      },
    },
    {
      key: 'Backspace',
      run: (view) => {
        if (readOnly) return false;
        const state = view.state;
        const { from, to } = state.selection.main;
        if (from !== to) return false;

        const line = state.doc.lineAt(from);
        const listInfo = parseListItem(line.text);
        if (!listInfo) return false;

        const cursorOffset = from - line.from;
        const markerEndPos = listInfo.indent + listInfo.marker.length + 1;

        // Cursor right after marker with no content → remove marker
        if (cursorOffset === markerEndPos && listInfo.content.trim() === '') {
          view.dispatch({
            changes: { from: line.from, to: line.to, insert: '' },
            selection: { anchor: line.from },
            scrollIntoView: true,
          });
          return true;
        }

        // Cursor in indentation area → reduce indent
        if (cursorOffset <= listInfo.indent && cursorOffset > 0) {
          const newIndent = Math.max(0, listInfo.indent - 2);
          const newText = `${' '.repeat(newIndent)}${listInfo.marker} ${listInfo.content}`;
          view.dispatch({
            changes: { from: line.from, to: line.to, insert: newText },
            selection: { anchor: line.from + newIndent },
            scrollIntoView: true,
          });
          return true;
        }

        return false;
      },
    },
  ]));
}

function getHiddenLineNumbers(content: string, foldedIds: Set<string>): Set<number> {
  const headings = parseHeadings(content);
  const lines = content.split('\n');
  const hidden = new Set<number>();

  for (const heading of headings) {
    if (!foldedIds.has(heading.id)) continue;
    if (heading.level > 3) continue;

    let contentEnd = lines.length + 1;
    for (const other of headings) {
      if (other.lineNum > heading.lineNum && other.level <= heading.level) {
        contentEnd = other.lineNum;
        break;
      }
    }

    for (let i = heading.lineNum + 1; i < contentEnd; i++) {
      hidden.add(i);
    }
  }

  return hidden;
}

// Pre-created mark decorations
const hiddenMark = Decoration.mark({ class: 'cm-fmt' });
const boldMark = Decoration.mark({ class: 'cm-bold' });
const italicMark = Decoration.mark({ class: 'cm-italic' });
const codeMark = Decoration.mark({ class: 'cm-code' });
const linkTextMark = Decoration.mark({ class: 'cm-link-text' });
const linkUrlMark = Decoration.mark({ class: 'cm-link-url' });
const strikeMark = Decoration.mark({ class: 'cm-strike' });

function collectMarks(lineText: string, lineFrom: number): { from: number; to: number; deco: Decoration }[] {
  const marks: { from: number; to: number; deco: Decoration }[] = [];

  function mark(from: number, to: number, deco: Decoration) {
    if (from >= to || from < 0 || to > lineText.length) return;
    marks.push({ from: lineFrom + from, to: lineFrom + to, deco });
  }

  const len = lineText.length;
  let i = 0;

  while (i < len) {
    let skip = false;
    for (const m of marks) {
      const lf = m.from - lineFrom;
      const lt = m.to - lineFrom;
      if (i >= lf && i < lt) { i = lt; skip = true; break; }
    }
    if (skip) continue;

    const ch = lineText[i];

    if (i === 0) {
      const hm = lineText.match(/^(#{1,6})(\s)/);
      if (hm) { mark(0, hm[1].length, hiddenMark); i = hm[1].length; continue; }
    }

    if (i === 0) {
      const bq = lineText.match(/^(\s*)>(\s?)/);
      if (bq) { mark(bq[1].length, bq[1].length + 1, hiddenMark); i = bq[0].length; continue; }
    }

    if (i === 0) {
      const fc = lineText.match(/^(```|~~~)\w*/);
      if (fc) { mark(0, fc[0].length, hiddenMark); i = fc[0].length; continue; }
    }

    if (i === 0) {
      const hr = lineText.match(/^(\s*)(-{3,}|\*{3,}|_{3,})(\s*)$/);
      if (hr) { mark(hr[1].length, lineText.length - hr[3].length, hiddenMark); i = len; continue; }
    }

    if (ch === '|' && (i === 0 || lineText[i - 1] !== '\\')) {
      mark(i, i + 1, hiddenMark); i++; continue;
    }

    if (ch === '*' && lineText[i + 1] === '*') {
      const ci = lineText.indexOf('**', i + 2);
      if (ci > i + 2 && lineText.slice(i + 2, ci).trim().length > 0) {
        mark(i, i + 2, hiddenMark); mark(i + 2, ci, boldMark); mark(ci, ci + 2, hiddenMark);
        i = ci + 2; continue;
      }
    }

    if (ch === '_' && lineText[i + 1] === '_') {
      const ci = lineText.indexOf('__', i + 2);
      if (ci > i + 2 && lineText.slice(i + 2, ci).trim().length > 0) {
        mark(i, i + 2, hiddenMark); mark(i + 2, ci, boldMark); mark(ci, ci + 2, hiddenMark);
        i = ci + 2; continue;
      }
    }

    if (ch === '*' && lineText[i + 1] !== '*' && (i === 0 || lineText[i - 1] !== '*')) {
      const isLM = (i === 0 || lineText.slice(0, i).trim() === '') && lineText[i + 1] === ' ';
      if (!isLM) {
        for (let j = i + 1; j < len; j++) {
          if (lineText[j] === '*' && lineText[j + 1] !== '*' && lineText[j - 1] !== '*' && j > i + 1) {
            mark(i, i + 1, hiddenMark); mark(i + 1, j, italicMark); mark(j, j + 1, hiddenMark);
            i = j + 1; break;
          }
        }
        i++; continue;
      }
    }

    if (ch === '`') {
      const ci = lineText.indexOf('`', i + 1);
      if (ci > i + 1) {
        mark(i, i + 1, hiddenMark); mark(i + 1, ci, codeMark); mark(ci, ci + 1, hiddenMark);
        i = ci + 1; continue;
      }
    }

    if (ch === '[') {
      const cb = lineText.indexOf(']', i + 1);
      if (cb > i + 1 && lineText[cb + 1] === '(') {
        const cp = lineText.indexOf(')', cb + 2);
        if (cp > cb + 2) {
          mark(i, i + 1, hiddenMark); mark(i + 1, cb, linkTextMark);
          mark(cb, cb + 1, hiddenMark); mark(cb + 1, cb + 2, hiddenMark);
          mark(cb + 2, cp, linkUrlMark); mark(cp, cp + 1, hiddenMark);
          i = cp + 1; continue;
        }
      }
    }

    if (ch === '!' && lineText[i + 1] === '[') {
      const cb = lineText.indexOf(']', i + 2);
      if (cb > i + 2 && lineText[cb + 1] === '(') {
        const cp = lineText.indexOf(')', cb + 2);
        if (cp > cb + 2) {
          mark(i, i + 2, hiddenMark); mark(cb, cb + 1, hiddenMark);
          mark(cb + 1, cb + 2, hiddenMark); mark(cp, cp + 1, hiddenMark);
          i = cp + 1; continue;
        }
      }
    }

    if (ch === '~' && lineText[i + 1] === '~') {
      const ci = lineText.indexOf('~~', i + 2);
      if (ci > i + 2 && lineText.slice(i + 2, ci).trim().length > 0) {
        mark(i, i + 2, hiddenMark); mark(i + 2, ci, strikeMark); mark(ci, ci + 2, hiddenMark);
        i = ci + 2; continue;
      }
    }

    i++;
  }

  return marks;
}

// ── Formatting plugin ──
function formattingPlugin(readOnly: boolean, hiddenLines: Set<number>) {
  return ViewPlugin.fromClass(
    class {
      decorations: DecorationSet;
      hidden: Set<number>;
      constructor(view: EditorView) {
        this.hidden = hiddenLines;
        this.decorations = buildFormatting(view, readOnly ? 0 : -1, hiddenLines);
      }
      update(update: ViewUpdate) {
        if (update.docChanged || update.selectionSet) {
          const cl = readOnly ? 0 : update.view.state.doc.lineAt(update.view.state.selection.main.head).number;
          this.decorations = buildFormatting(update.view, cl, this.hidden);
        }
      }
    },
    { decorations: (v) => v.decorations }
  );
}

function buildFormatting(view: EditorView, cursorLine: number, hiddenLines: Set<number>): DecorationSet {
  const builder = new RangeSetBuilder<Decoration>();
  const doc = view.state.doc;

  for (let lineNum = 1; lineNum <= doc.lines; lineNum++) {
    const line = doc.line(lineNum);
    if (line.text.trim().length === 0) continue;
    if (hiddenLines.has(lineNum)) continue;
    if (cursorLine > 0 && lineNum === cursorLine) continue;

    const marks = collectMarks(line.text, line.from);
    marks.sort((a, b) => a.from - b.from);

    let lastEnd = -1;
    for (const m of marks) {
      if (m.from >= lastEnd) {
        builder.add(m.from, m.to, m.deco);
        lastEnd = Math.max(lastEnd, m.to);
      }
    }
  }

  return builder.finish();
}

// ── Fold hiding plugin - adds line decorations to collapsed lines ──
function foldHidingPlugin(hiddenLines: Set<number>) {
  return ViewPlugin.fromClass(
    class {
      decorations: DecorationSet;
      hidden: Set<number>;
      constructor(view: EditorView) {
        this.hidden = hiddenLines;
        this.decorations = this.build(view);
      }
      update(update: ViewUpdate) {
        if (update.docChanged) this.decorations = this.build(update.view);
      }
      build(view: EditorView): DecorationSet {
        const builder = new RangeSetBuilder<Decoration>();
        for (let i = 1; i <= view.state.doc.lines; i++) {
          if (this.hidden.has(i)) {
            const line = view.state.doc.line(i);
            builder.add(line.from, line.from, Decoration.line({ class: 'cm-fold-hidden' }));
          }
        }
        return builder.finish();
      }
    },
    { decorations: (v) => v.decorations }
  );
}

// ── Line styling plugin ──
function lineStylingPlugin(hiddenLines: Set<number>, foldedIds: Set<string>) {
  return ViewPlugin.fromClass(
    class {
      decorations: DecorationSet;
      hidden: Set<number>;
      folded: Set<string>;
      constructor(view: EditorView) {
        this.hidden = hiddenLines;
        this.folded = foldedIds;
        this.decorations = this.build(view);
      }
      update(update: ViewUpdate) {
        if (update.docChanged) this.decorations = this.build(update.view);
      }
      build(view: EditorView): DecorationSet {
        const builder = new RangeSetBuilder<Decoration>();
        const headings = parseHeadings(view.state.doc.toString());

        for (let i = 1; i <= view.state.doc.lines; i++) {
          if (this.hidden.has(i)) continue;

          const line = view.state.doc.line(i);
          const hm = line.text.match(/^(#{1,6})\s/);

          if (hm) {
            const level = hm[1].length;
            const attrs: Record<string, string> = {};
            if (level <= 3) {
              const h = headings.find((x) => x.lineNum === i);
              if (h) {
                attrs['data-heading-id'] = h.id;
                attrs['data-heading-level'] = String(level);
                attrs['data-heading-folded'] = this.folded.has(h.id) ? 'true' : 'false';
              }
            }
            builder.add(line.from, line.from, Decoration.line({
              class: `cm-heading-${level}`,
              attributes: attrs,
            }));
          }
        }
        return builder.finish();
      }
    },
    { decorations: (v) => v.decorations }
  );
}

// ── List indentation styling plugin ──
function listIndentPlugin() {
  return ViewPlugin.fromClass(
    class {
      decorations: DecorationSet;
      constructor(view: EditorView) {
        this.decorations = this.build(view);
      }
      update(update: ViewUpdate) {
        if (update.docChanged || update.viewportChanged) {
          this.decorations = this.build(update.view);
        }
      }
      build(view: EditorView): DecorationSet {
        const builder = new RangeSetBuilder<Decoration>();
        const doc = view.state.doc;

        for (let i = 1; i <= doc.lines; i++) {
          const line = doc.line(i);
          const match = line.text.match(/^(\s*)([-*+]|\d+\.)\s/);
          if (match) {
            const indent = match[1].length;
            const level = Math.min(Math.floor(indent / 2), 8);
            // Use mark decoration with marginLeft on the entire line
            builder.add(line.from, line.to, Decoration.mark({
              class: `cm-list-li-${level}`,
              tagName: 'span',
            }));
          }
        }
        return builder.finish();
      }
    },
    { decorations: (v) => v.decorations }
  );
}

// ── Theme ──
function markdownEditorTheme() {
  return EditorView.theme({
    '&': { fontFamily: 'inherit', fontSize: 'inherit', lineHeight: '1.7', backgroundColor: 'transparent' },
    '.cm-scroller': { fontFamily: 'var(--font-sans)', fontSize: 'inherit', lineHeight: '1.7' },
    '.cm-content': { padding: '1rem', caretColor: 'var(--color-ink)' },
    '.cm-line': { padding: '0', fontFamily: 'var(--font-sans)', whiteSpace: 'pre-wrap' },
    // Chevron
    '.cm-line[data-heading-level]': { position: 'relative', paddingLeft: '0.5rem', marginLeft: '1.25rem' },
    '.cm-line[data-heading-level]::before': {
      content: '"▾"', position: 'absolute', left: '-1.25rem', top: '50%',
      transform: 'translateY(-50%) rotate(0deg)', fontSize: '0.75em', opacity: '0.5',
      transition: 'transform 0.2s ease', pointerEvents: 'auto', lineHeight: '1', width: '1rem', textAlign: 'center',
    },
    '.cm-line[data-heading-folded="true"]::before': { transform: 'translateY(-50%) rotate(-90deg)' },
    // Preview mode
    '.cm-content.readonly .cm-line[data-heading-level]': { cursor: 'pointer', userSelect: 'none' },
    // Edit mode
    '.cm-content:not(.readonly) .cm-line[data-heading-level]': { cursor: 'text', userSelect: 'text' },
    '.cm-content:not(.readonly) .cm-line[data-heading-level]::before': { cursor: 'pointer' },
    // Formatting marks
    '.cm-fmt': { opacity: '0', pointerEvents: 'none', userSelect: 'none' },
    '.cm-bold': { fontWeight: '700' },
    '.cm-italic': { fontStyle: 'italic' },
    '.cm-code': {
      fontFamily: 'var(--font-mono) !important', fontSize: '0.875em',
      backgroundColor: 'color-mix(in srgb, var(--color-ink-light) 12%, transparent)',
      color: 'var(--color-ink)', padding: '0.2em 0.4em', borderRadius: '0.375rem',
      fontWeight: '500', border: '1px solid color-mix(in srgb, var(--color-ink-light) 20%, transparent)',
    },
    '.cm-link-text': { color: 'var(--color-primary)', textDecoration: 'underline' },
    '.cm-link-url': { color: 'var(--color-ink-muted)', fontStyle: 'italic' },
    '.cm-strike': { textDecoration: 'line-through' },
    // Folded lines - collapse to zero height
    '.cm-fold-hidden': {
      height: '0 !important',
      minHeight: '0 !important',
      maxHeight: '0 !important',
      lineHeight: '0 !important',
      fontSize: '0 !important',
      overflow: 'hidden !important',
      visibility: 'hidden !important',
      pointerEvents: 'none !important',
      padding: '0 !important',
      margin: '0 !important',
      border: 'none !important',
    },
    // Headings
    '& .cm-heading-1': { fontSize: '2rem !important', fontWeight: '800', letterSpacing: '-0.025em', lineHeight: '1.2' },
    '& .cm-heading-2': { fontSize: '1.625rem !important', fontWeight: '700', letterSpacing: '-0.02em', lineHeight: '1.3' },
    '& .cm-heading-3': { fontSize: '1.375rem !important', fontWeight: '600', letterSpacing: '-0.015em', lineHeight: '1.35' },
    '& .cm-heading-4': { fontSize: '1.125rem !important', fontWeight: '600', color: 'var(--color-ink-muted)', lineHeight: '1.4' },
    '& .cm-heading-5': { fontSize: '1rem !important', fontWeight: '600', color: 'var(--color-ink-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', lineHeight: '1.4' },
    '& .cm-heading-6': { fontSize: '0.875rem !important', fontWeight: '600', color: 'var(--color-ink-light)', textTransform: 'uppercase', letterSpacing: '0.075em', lineHeight: '1.4' },
    '.cm-gutters': { display: 'none' },
    '.cm-activeLine': { backgroundColor: 'transparent' },
    '.cm-activeLineGutter': { backgroundColor: 'transparent' },
    '&.cm-focused': { outline: 'none' },
  });
}

// Console error override removed - was causing React hook order issues

// ── Component ──
export function MarkdownEditor({ content, onChange, readOnly = false, onDoubleClick }: MarkdownEditorProps) {
  const [foldedIds, setFoldedIds] = useState<Set<string>>(new Set());
  const hiddenLines = useMemo(() => getHiddenLineNumbers(content, foldedIds), [content, foldedIds]);

  const handleOnChange = useCallback((value: string) => onChange(value), [onChange]);

  const toggleFold = useCallback((id: string) => {
    setFoldedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleEditorView = useCallback((view: EditorView | null) => {}, []);

  const clickHandler = useMemo(() => {
    return EditorView.domEventHandlers({
      click: (event, view) => {
        const target = event.target as HTMLElement | null;
        if (!target) return false;
        let el: HTMLElement | null = target;
        while (el && el !== view.dom) {
          if (el.classList.contains('cm-line') && el.hasAttribute('data-heading-id')) {
            const headingId = el.getAttribute('data-heading-id');
            if (!headingId) return false;
            if (!readOnly) {
              const rect = el.getBoundingClientRect();
              const clickX = event.clientX - rect.left;
              if (clickX > 22) return false;
            }
            event.preventDefault();
            event.stopPropagation();
            toggleFold(headingId);
            return true;
          }
          el = el.parentElement;
        }
        return false;
      },
      dblclick: (event, view) => {
        if (onDoubleClick && !readOnly) {
          event.preventDefault();
          event.stopPropagation();
          onDoubleClick();
          return true;
        }
        return false;
      },
    });
  }, [readOnly, toggleFold, onDoubleClick]);

  const extensions = useMemo(() => {
    return [
      markdownEditorTheme(),
      EditorView.lineWrapping,
      foldHidingPlugin(hiddenLines),
      lineStylingPlugin(hiddenLines, foldedIds),
      listIndentPlugin(),
      formattingPlugin(readOnly, hiddenLines),
      listAutoIndentPlugin(readOnly),
      clickHandler,
      listKeymapPlugin(readOnly),
      EditorView.editable.of(!readOnly),
      ...(readOnly ? [EditorView.contentAttributes.of({ class: 'readonly' })] : []),
    ];
  }, [readOnly, hiddenLines, foldedIds, clickHandler]);

  return (
    <div className="markdown-editor w-full">
      <CodeMirror
        value={content}
        onChange={handleOnChange}
        extensions={extensions}
        onCreateEditor={handleEditorView}
        basicSetup={{
          lineNumbers: false, foldGutter: false, dropCursor: false,
          allowMultipleSelections: false, indentOnInput: false,
          bracketMatching: false, closeBrackets: false, autocompletion: false,
          highlightActiveLine: false, highlightSelectionMatches: false, searchKeymap: false,
        }}
        className="bg-transparent"
      />
    </div>
  );
}
