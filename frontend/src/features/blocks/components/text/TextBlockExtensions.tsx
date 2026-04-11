// @ts-nocheck
'use client';

/**
 * Shared TipTap extensions used by TextBlockEdit and TextBlockStream.
 * Extracted to avoid circular dependencies.
 */

import { Node, mergeAttributes, Extension } from '@tiptap/core';
import { ReactNodeViewRenderer, NodeViewWrapper, NodeViewContent } from '@tiptap/react';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import { useCallback, useState, useEffect, useRef } from 'react';

// ═══════════════════════════════════════════
// Inline Code Block Node View & Extension
// ═══════════════════════════════════════════

function InlineCodeBlockNodeView({ node, getPos, editor }: any) {
  const [code, setCode] = useState(node.attrs.code || '');
  const [language, setLanguage] = useState(node.attrs.language || 'javascript');
  const [expanded, setExpanded] = useState(true);

  const updateAttributes = useCallback((attrs: any) => {
    const pos = getPos();
    if (typeof pos !== 'number') return;
    editor.commands.command(({ tr }) => {
      tr.setNodeMarkup(pos, null, { ...node.attrs, ...attrs });
      return true;
    });
  }, [getPos, editor, node.attrs]);

  return (
    <NodeViewWrapper className="inline-code-block" as="div">
      <div className="inline-code-block-container border-2 border-ink rounded-sm bg-surface-deep my-2">
        <div className="inline-code-block-header flex items-center justify-between px-3 py-2 border-b-2 border-ink bg-surface-raised">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setExpanded(!expanded)}
              className="h-5 w-5 flex items-center justify-center rounded-sm hover:bg-state-hover cursor-pointer text-ink-muted hover:text-ink transition-colors"
            >
              <svg className={`h-3.5 w-3.5 transition-transform ${expanded ? '' : '-rotate-90'}`} viewBox="0 0 24 24" fill="currentColor">
                <path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6z" />
              </svg>
            </button>
            <span className="text-xs font-bold text-ink">Code Block</span>
            <select
              value={language}
              onChange={(e) => { setLanguage(e.target.value); updateAttributes({ code, language: e.target.value }); }}
              className="text-xs px-2 py-1 rounded-sm border border-ink-light bg-surface-raised text-ink"
            >
              <option value="javascript">JavaScript</option>
              <option value="typescript">TypeScript</option>
              <option value="python">Python</option>
              <option value="html">HTML</option>
              <option value="css">CSS</option>
              <option value="json">JSON</option>
              <option value="bash">Bash</option>
            </select>
          </div>
          <button
            type="button"
            onClick={() => {
              const pos = getPos();
              if (typeof pos === 'number') {
                editor.chain().focus().deleteRange({ from: pos, to: pos + node.nodeSize }).run();
              }
            }}
            className="h-5 w-5 flex items-center justify-center rounded-sm hover:bg-state-hover cursor-pointer text-ink-muted hover:text-ink transition-colors"
          >
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor">
              <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
            </svg>
          </button>
        </div>
        {expanded && (
          <div className="inline-code-block-content p-3">
            <textarea
              value={code}
              onChange={(e) => { setCode(e.target.value); updateAttributes({ code: e.target.value, language }); }}
              className="w-full min-h-[120px] p-2 font-mono text-sm bg-surface-deep text-ink border border-ink-light rounded-sm focus:outline-none focus:border-primary resize-y"
              placeholder="Enter your code here..."
              spellCheck={false}
            />
          </div>
        )}
      </div>
    </NodeViewWrapper>
  );
}

export const InlineCodeBlockExt = Node.create({
  name: 'inlineCodeBlock',
  group: 'block',
  atom: true,
  isolating: true,
  addAttributes() {
    return { code: { default: '' }, language: { default: 'javascript' } };
  },
  parseHTML() { return [{ tag: 'div[data-type="inline-code-block"]' }]; },
  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-type': 'inline-code-block' })];
  },
  addNodeView() { return ReactNodeViewRenderer(InlineCodeBlockNodeView); },
  addCommands() {
    return {
      insertInlineCodeBlock:
        () =>
        ({ commands }: { commands: any }) =>
          commands.insertContent({ type: this.name, attrs: {} }),
    };
  },
});

// ═══════════════════════════════════════════
// Inline Table Node View & Extension
// ═══════════════════════════════════════════

function InlineTableNodeView({ node, getPos, editor }: any) {
  const cols = node.attrs.tableData?.cols || 3;
  const defaultHeaders = Array.from({ length: cols }, (_, i) => `Column ${i + 1}`);
  const initialTableData = node.attrs.tableData || { rows: 3, cols: 3, cells: {}, headers: defaultHeaders };
  if (!initialTableData.headers) initialTableData.headers = defaultHeaders;
  const [tableData, setTableData] = useState(initialTableData);
  const [expanded, setExpanded] = useState(true);
  const inputRefs = useRef<HTMLInputElement[][]>([]);

  const updateAttributes = useCallback((attrs: any) => {
    const pos = getPos();
    if (typeof pos !== 'number') return;
    editor.commands.command(({ tr }) => {
      tr.setNodeMarkup(pos, null, { ...node.attrs, ...attrs });
      return true;
    });
  }, [getPos, editor, node.attrs]);

  const getCellKey = (row: number, col: number) => `${row}-${col}`;

  const addRow = () => setTableData({ ...tableData, rows: tableData.rows + 1 });
  const addCol = () => {
    const headers = tableData.headers || [];
    setTableData({ ...tableData, cols: tableData.cols + 1, headers: [...headers, `Column ${headers.length + 1}`] });
  };

  return (
    <NodeViewWrapper className="inline-table-block" as="div">
      <div className="inline-table-container border-2 border-ink rounded-sm bg-surface-deep my-2">
        <div className="inline-table-header flex items-center justify-between px-3 py-2 border-b-2 border-ink bg-surface-raised">
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setExpanded(!expanded)}
              className="h-5 w-5 flex items-center justify-center rounded-sm hover:bg-state-hover cursor-pointer text-ink-muted hover:text-ink transition-colors">
              <svg className={`h-3.5 w-3.5 transition-transform ${expanded ? '' : '-rotate-90'}`} viewBox="0 0 24 24" fill="currentColor">
                <path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6z" />
              </svg>
            </button>
            <span className="text-xs font-bold text-ink">Table</span>
          </div>
          <button type="button" onClick={() => {
            const pos = getPos();
            if (typeof pos === 'number') editor.chain().focus().deleteRange({ from: pos, to: pos + node.nodeSize }).run();
          }} className="h-5 w-5 flex items-center justify-center rounded-sm hover:bg-state-hover cursor-pointer text-ink-muted hover:text-ink transition-colors">
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor">
              <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
            </svg>
          </button>
        </div>
        {expanded && (
          <div className="inline-table-content p-3 overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  {Array.from({ length: tableData.cols }).map((_, colIdx) => (
                    <th key={colIdx} className="border border-ink-light px-3 py-2 bg-surface-raised text-xs font-bold text-ink">
                      <input
                        type="text"
                        value={tableData.headers?.[colIdx] || `Column ${colIdx + 1}`}
                        onChange={(e) => {
                          const headers = [...(tableData.headers || [])];
                          headers[colIdx] = e.target.value;
                          setTableData({ ...tableData, headers });
                        }}
                        className="w-full bg-transparent text-inherit font-bold text-center px-1 py-1 focus:outline-none"
                      />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: tableData.rows }).map((_, rowIdx) => (
                  <tr key={rowIdx}>
                    {Array.from({ length: tableData.cols }).map((_, colIdx) => (
                      <td key={colIdx} className="border border-ink-light px-3 py-2">
                        <input
                          ref={(el) => {
                            if (!inputRefs.current[rowIdx]) inputRefs.current[rowIdx] = [];
                            inputRefs.current[rowIdx][colIdx] = el;
                          }}
                          type="text"
                          value={tableData.cells[getCellKey(rowIdx, colIdx)] || ''}
                          onChange={(e) => {
                            setTableData({
                              ...tableData,
                              cells: { ...tableData.cells, [getCellKey(rowIdx, colIdx)]: e.target.value },
                            });
                          }}
                          className="w-full text-sm bg-transparent text-ink focus:outline-none"
                          placeholder={`Cell ${rowIdx + 1},${colIdx + 1}`}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex gap-2 mt-2">
              <button type="button" onClick={addRow} className="text-xs px-2 py-1 rounded-sm border border-ink hover:bg-state-hover">+ Row</button>
              <button type="button" onClick={addCol} className="text-xs px-2 py-1 rounded-sm border border-ink hover:bg-state-hover">+ Col</button>
            </div>
          </div>
        )}
      </div>
    </NodeViewWrapper>
  );
}

export const InlineTableExt = Node.create({
  name: 'inlineTable',
  group: 'block',
  atom: true,
  isolating: true,
  addAttributes() {
    return { tableData: { default: { rows: 3, cols: 3, cells: {} } } };
  },
  parseHTML() { return [{ tag: 'div[data-type="inline-table"]' }]; },
  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-type': 'inline-table' })];
  },
  addNodeView() { return ReactNodeViewRenderer(InlineTableNodeView); },
  addCommands() {
    return {
      insertInlineTable:
        () =>
        ({ commands }: { commands: any }) =>
          commands.insertContent({ type: this.name, attrs: {} }),
    };
  },
});

// ═══════════════════════════════════════════
// Collapsible Heading
// ═══════════════════════════════════════════

const HEADING_SIZE: Record<number, string> = {
  1: 'text-[2rem] font-extrabold leading-[1.2] tracking-tight',
  2: 'text-[1.5rem] font-bold leading-[1.3] tracking-tight',
  3: 'text-[1.25rem] font-semibold leading-[1.35]',
};

function CollapsibleHeadingNodeView({ node, getPos, editor }: any) {
  const [folded, setFolded] = useState(node.attrs.folded ?? false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const level = node.attrs.level as number;

  useEffect(() => { setFolded(node.attrs.folded ?? false); }, [node.attrs.folded]);

  useEffect(() => {
    if (!menuOpen) return;
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [menuOpen]);

  const toggleFold = useCallback(() => {
    const pos = getPos();
    if (typeof pos !== 'number') return;
    const newFolded = !folded;
    editor.commands.command(({ tr }) => {
      tr.setNodeMarkup(pos, null, { ...node.attrs, folded: newFolded });
      return true;
    });
    setFolded(newFolded);
    setMenuOpen(false);
  }, [folded, getPos, editor, node.attrs]);

  return (
    <NodeViewWrapper className="collapsible-heading-wrapper" as="div" data-level={level} data-folded={folded ? 'true' : 'false'}>
      <div className={`collapsible-heading-row group flex items-start gap-2 ${HEADING_SIZE[level] ?? ''}`}>
        <button type="button" className="fold-chevron mt-[0.1em] shrink-0 h-6 w-6 flex items-center justify-center rounded-sm transition-colors cursor-pointer"
          onMouseDown={(e) => e.preventDefault()} onClick={toggleFold} title={folded ? 'Expand' : 'Collapse'}>
          <svg className={`h-4 w-4 transition-transform duration-150 ${folded ? '-rotate-90' : ''}`} viewBox="0 0 24 24" fill="currentColor">
            <path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6z" />
          </svg>
        </button>
        <NodeViewContent className="heading-inline-content outline-none" as="div" />
        <span className="heading-level-marker shrink-0 mt-[0.2em] px-1 py-px rounded-sm text-[0.55em] font-bold tracking-wider select-none leading-none">H{level}</span>
        <div className="heading-options shrink-0 relative mt-[0.15em]">
          <button type="button" className="heading-dots-btn h-6 w-6 flex items-center justify-center rounded-sm transition-colors cursor-pointer"
            onMouseDown={(e) => e.preventDefault()} onClick={(e) => { e.stopPropagation(); setMenuOpen((o) => !o); }} title="Heading options">
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor">
              <circle cx="5" cy="12" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="19" cy="12" r="2" />
            </svg>
          </button>
          {menuOpen && (
            <div ref={menuRef} className="heading-options-menu absolute right-0 top-full mt-1 z-50 border-2 border-ink rounded-sm shadow-drop p-1 min-w-[140px]">
              <button onMouseDown={(e) => e.preventDefault()} onClick={toggleFold}
                className="w-full text-left px-2 py-1 rounded-sm text-xs transition-colors">
                {folded ? '▶  Expand' : '▼  Collapse'}
              </button>
            </div>
          )}
        </div>
      </div>
    </NodeViewWrapper>
  );
}

export const CollapsibleHeadingExt = Node.create({
  name: 'collapsibleHeading',
  group: 'block',
  content: 'inline*',
  defining: true,
  isolating: true,
  addOptions() { return { levels: [1, 2, 3], HTMLAttributes: {} }; },
  addAttributes() {
    return {
      level: {
        default: 1,
        parseHTML: (el) => { const m = el.tagName.toLowerCase().match(/^h(\d)$/); return m ? parseInt(m[1], 10) : 1; },
        renderHTML: (a) => ({ 'data-level': a.level }),
      },
      folded: {
        default: false,
        parseHTML: (el) => el.getAttribute('data-folded') === 'true',
        renderHTML: (a) => (a.folded ? { 'data-folded': 'true' } : {}),
      },
    };
  },
  parseHTML() { return this.options.levels.map((level: number) => ({ tag: `h${level}`, attrs: { level } })); },
  renderHTML({ node, HTMLAttributes }) {
    return [`h${node.attrs.level}`, mergeAttributes(this.options.HTMLAttributes, HTMLAttributes), 0];
  },
  addNodeView() { return ReactNodeViewRenderer(CollapsibleHeadingNodeView); },
  addCommands() {
    return {
      setCollapsibleHeading:
        (attrs: { level: number }) =>
        ({ commands }: { commands: any }) =>
          commands.setNode(this.name, attrs),
    };
  },
});

// ═══════════════════════════════════════════
// Fold Extension
// ═══════════════════════════════════════════

export const FoldExtension = Extension.create({
  name: 'foldExtension',
  addProseMirrorPlugins() { return [foldPlugin()]; },
});

function foldPlugin() {
  return new Plugin({
    key: new PluginKey('fold-hide-content'),
    props: {
      handleDOMEvents: {
        copy(view, event: ClipboardEvent) {
          const { state } = view;
          const { from, to } = state.selection;
          if (from === to) return false;
          let shouldIntercept = false;
          state.doc.descendants((node: any, pos: number) => {
            if (node.type.name !== 'collapsibleHeading' || !node.attrs.folded) return;
            if (to > pos && from < pos + node.nodeSize) shouldIntercept = true;
          });
          if (!shouldIntercept) return false;
          const foldedRanges: { from: number; to: number }[] = [];
          state.doc.descendants((node: any, pos: number) => {
            if (node.type.name !== 'collapsibleHeading' || !node.attrs.folded) return;
            const headingLevel = node.attrs.level;
            const contentFrom = pos + node.nodeSize;
            let contentTo = contentFrom;
            let iterPos = 0;
            for (let i = 0; i < state.doc.content.childCount; i++) {
              const child = state.doc.content.child(i);
              if (iterPos < contentFrom) { iterPos += child.nodeSize; continue; }
              if (child.type.name === 'collapsibleHeading' && child.attrs.level <= headingLevel) break;
              contentTo = iterPos + child.nodeSize;
              iterPos = contentTo;
            }
            if (to > pos && from < contentTo) foldedRanges.push({ from: pos, to: contentTo });
          });
          if (foldedRanges.length === 0) return false;
          const minFrom = Math.min(from, ...foldedRanges.map(r => r.from));
          const maxTo = Math.max(to, ...foldedRanges.map(r => r.to));
          const slice = state.doc.slice(minFrom, maxTo);
          const text = slice.content.textBetween(0, slice.content.size, '\n');
          event.clipboardData!.setData('text/plain', text);
          event.preventDefault();
          return true;
        },
      },
      decorations(state) {
        const { doc } = state;
        const decos: Decoration[] = [];
        const foldedArr: number[] = [];
        doc.descendants((node: any, pos: number) => {
          if (node.type.name === 'collapsibleHeading' && node.attrs.folded) foldedArr.push(pos);
        });
        if (foldedArr.length === 0) return DecorationSet.empty;
        for (const fhPos of foldedArr) {
          const headingNode = doc.nodeAt(fhPos);
          if (!headingNode) continue;
          const headingLevel = headingNode.attrs.level;
          const contentStart = fhPos + headingNode.nodeSize;
          const ellipsisPos = fhPos + headingNode.nodeSize - 1;
          decos.push(
            Decoration.widget(ellipsisPos, (view) => {
              const span = document.createElement('span');
              span.className = 'folded-heading-ellipsis';
              span.textContent = '···';
              span.setAttribute('contenteditable', 'false');
              span.addEventListener('click', (e) => {
                e.stopPropagation();
                const tr = view.state.tr;
                tr.setNodeMarkup(fhPos, null, { ...doc.nodeAt(fhPos)!.attrs, folded: false });
                view.dispatch(tr);
              });
              return span;
            }, { key: `fold-ellipsis-${fhPos}`, side: -1 })
          );
          let pos = 0;
          for (let i = 0; i < doc.content.childCount; i++) {
            const child = doc.content.child(i);
            if (pos < contentStart) { pos += child.nodeSize; continue; }
            if (child.type.name === 'collapsibleHeading' && child.attrs.level <= headingLevel) break;
            decos.push(Decoration.node(pos, pos + child.nodeSize, { style: 'display:none !important' }));
            pos += child.nodeSize;
          }
        }
        return decos.length ? DecorationSet.create(doc, decos) : DecorationSet.empty;
      },
    },
  });
}

// ═══════════════════════════════════════════
// Heading options
// ═══════════════════════════════════════════

export const HEADING_OPTIONS = [
  { label: 'Text', level: 0, className: 'text-xs' },
  { label: 'H1', level: 1, className: 'text-sm font-bold' },
  { label: 'H2', level: 2, className: 'text-xs font-bold' },
  { label: 'H3', level: 3, className: 'text-xs font-semibold' },
  { label: 'H4', level: 4, className: 'text-xs font-medium' },
  { label: 'H5', level: 5, className: 'text-xs font-medium' },
  { label: 'H6', level: 6, className: 'text-xs' },
];
