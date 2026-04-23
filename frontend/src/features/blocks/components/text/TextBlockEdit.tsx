// @ts-nocheck
'use client';

import { useCallback, useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Placeholder from '@tiptap/extension-placeholder';
import IconButton from '@/ui/tier1/IconButton';

// Import extensions from the main TextBlock module
import {
  CollapsibleHeadingExt,
  FoldExtension,
  InlineCodeBlockExt,
  InlineTableExt,
  HEADING_OPTIONS,
} from './TextBlockExtensions';

interface TextBlockEditProps {
  content: string;
  onChange: (html: string) => void;
  className?: string;
  onReorderClick?: () => void;
}

/**
 * Full TipTap editor — the edit mode view.
 * Extracted from the original TextBlock.tsx.
 */
export function TextBlockEdit({ content, onChange, className, onReorderClick }: TextBlockEditProps) {
  const [showAddBlockCarousel, setShowAddBlockCarousel] = useState(false);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: false }),
      CollapsibleHeadingExt.configure({ levels: [1, 2, 3] }),
      Underline,
      Placeholder.configure({ placeholder: 'Start typing…' }),
      FoldExtension,
      InlineCodeBlockExt,
      InlineTableExt,
    ],
    content: content || '<p>Start writing here…</p>',
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
    editorProps: {
      attributes: {
        class: 'prose prose-sm max-w-none focus:outline-none p-4',
      },
    },
  });

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (!editor) return;
      if (e.ctrlKey || e.metaKey) {
        switch (e.key.toLowerCase()) {
          case 'b':
            e.preventDefault();
            editor.chain().focus().toggleBold().run();
            break;
          case 'i':
            e.preventDefault();
            editor.chain().focus().toggleItalic().run();
            break;
          case 'u':
            e.preventDefault();
            editor.chain().focus().toggleUnderline().run();
            break;
        }
      }
    },
    [editor],
  );

  const toggleHeading = useCallback(
    (level: number) => {
      if (!editor) return;
      if (level === 0) editor.chain().focus().setParagraph().run();
      else editor.chain().focus().setCollapsibleHeading({ level }).run();
    },
    [editor],
  );

  const getActiveHeadingLevel = useCallback((): number => {
    if (!editor) return 0;
    const { from } = editor.state.selection;
    const $pos = editor.state.doc.resolve(from);
    for (let d = $pos.depth; d > 0; d--) {
      const n = $pos.node(d);
      if (n.type.name === 'collapsibleHeading') return n.attrs.level;
    }
    return 0;
  }, [editor]);

  if (!editor) return <div className="min-h-[300px] p-4">Loading…</div>;

  const activeLevel = getActiveHeadingLevel();

  return (
    <div className={`text-block-container flex flex-col ${className ?? ''}`}>
      <style>{`
        .text-editor .ProseMirror {
          padding: 1rem;
          background: var(--color-surface-raised);
          color: var(--color-ink);
          font-family: var(--font-sans);
        }
        .text-editor .ProseMirror:focus {
          outline: none;
        }
        .text-editor .ProseMirror p {
          margin: 0;
          line-height: 1.7;
          min-height: 1.7em;
        }
        .text-editor .ProseMirror p:not(:last-child) {
          margin-bottom: 0.5em;
        }
        .text-editor .ProseMirror ul, .text-editor .ProseMirror ol {
          margin: 0.5em 0;
          padding-left: 1.5em;
        }
        .text-editor .ProseMirror ul { list-style-type: disc; }
        .text-editor .ProseMirror ol { list-style-type: decimal; }
        .text-editor .ProseMirror li {
          margin: 0.2em 0;
          line-height: 1.6;
        }
        .text-editor .ProseMirror li::marker {
          color: var(--color-ink, inherit);
        }
        .collapsible-heading-wrapper {
          position: relative;
          margin: 0.75em 0 0.5em;
        }
        .collapsible-heading-row {
          display: flex;
          align-items: center;
          gap: 0.4em;
          padding: 0.4em 0.6em;
          border: 2px solid var(--color-ink);
          border-radius: 0;
          background: var(--color-surface-raised);
          transition: box-shadow 0s steps(1);
        }
        .collapsible-heading-row:hover {
          box-shadow: 2px 2px 0 0 var(--color-ink);
        }
        .fold-chevron {
          color: var(--color-ink-muted);
          cursor: pointer;
        }
        .fold-chevron:hover {
          color: var(--color-ink);
          background: var(--color-state-hover);
        }
        .folded-heading-ellipsis {
          color: var(--color-ink-muted);
          font-weight: 700;
          letter-spacing: 0.12em;
          opacity: 0.65;
          cursor: pointer;
          transition: opacity 0.1s ease;
          margin-left: 0.1em;
        }
        .folded-heading-ellipsis:hover {
          opacity: 1;
        }
        .heading-inline-content {
          min-width: 0;
        }
        .heading-inline-content > * {
          margin: 0 !important;
          padding: 0 !important;
          border: none !important;
          background: transparent !important;
        }
        .pm-heading-folded {
          position: relative;
          display: inline;
        }
        .pm-heading-folded::after {
          content: "···";
          color: var(--color-ink-muted);
          font-weight: 700;
          letter-spacing: 0.1em;
          opacity: 0.65;
          margin-left: 0.15em;
          cursor: pointer;
          transition: opacity 0.1s ease;
          display: inline;
        }
        .pm-heading-folded:hover::after {
          opacity: 1;
        }
        .heading-level-marker {
          color: var(--color-ink-light);
          background: var(--color-surface-deep);
          border: 1px solid var(--color-ink-light);
          opacity: 0.6;
          transition: opacity 0.15s ease;
          margin-left: auto;
        }
        .collapsible-heading-row:hover .heading-level-marker {
          opacity: 0.9;
        }
        .heading-options {
          z-index: var(--z-dropdown);
        }
        .heading-dots-btn {
          color: var(--color-ink-light);
          cursor: pointer;
        }
        .heading-dots-btn:hover {
          color: var(--color-ink);
          background: var(--color-state-hover);
        }
        .heading-options-menu {
          background: var(--color-surface-raised);
          color: var(--color-ink);
        }
        .heading-options-menu button {
          color: var(--color-ink);
        }
        .heading-options-menu button:hover {
          background: var(--color-state-hover);
        }
        .text-editor .ProseMirror blockquote {
          border-left: 4px solid var(--color-primary);
          padding-left: 1em;
          margin: 0.5em 0;
          font-style: italic;
          background: color-mix(in srgb, var(--color-primary) 8%, transparent);
          border-radius: 0 0.5rem 0.5rem 0;
        }
        .text-editor .ProseMirror strong { font-weight: 700; }
        .text-editor .ProseMirror em { font-style: italic; }
        .text-editor .ProseMirror u { text-decoration: underline; }
        .text-editor .ProseMirror s { text-decoration: line-through; }
        .text-editor .ProseMirror p.is-editor-empty:first-child::before {
          content: attr(data-placeholder);
          float: left;
          color: var(--color-ink-muted);
          pointer-events: none;
          height: 0;
        }
        .inline-code-block { margin: 0.5em 0; }
        .inline-code-block-container { transition: box-shadow 0s steps(1); }
        .inline-code-block-container:hover { box-shadow: 2px 2px 0 0 var(--color-ink); }
        .inline-code-block-content textarea { font-family: var(--font-mono); tab-size: 2; }
        .inline-code-block-content textarea:focus { outline: none; }
        .inline-table-block { margin: 0.5em 0; }
        .inline-table-container { transition: box-shadow 0s steps(1); }
        .inline-table-container:hover { box-shadow: 2px 2px 0 0 var(--color-ink); }
        .inline-table-content table { border-spacing: 0; }
        .inline-table-content input { font-family: var(--font-sans); }
        .inline-table-content input:focus { outline: none; }
      `}</style>

      <div className="text-editor mb-3">
        <EditorContent editor={editor} onKeyDown={handleKeyDown} />
      </div>

      {/* Toolbar */}
      <div className="flex items-center gap-1 p-2 bg-surface-deep border-2 border-ink rounded-sm flex-wrap relative">
        {/* Add Block Button */}
        <div className="relative">
          <IconButton
            icon={
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" />
              </svg>
            }
            variant="ghost"
            onClick={() => setShowAddBlockCarousel(!showAddBlockCarousel)}
            title="Add block"
          />

          {showAddBlockCarousel && (
            <div className="absolute left-0 top-full mt-2 z-50 bg-surface-raised border-2 border-ink rounded-sm shadow-drop p-2 min-w-[180px]">
              <div className="flex flex-col gap-1">
                <button
                  type="button"
                  onClick={() => {
                    editor.chain().focus().insertInlineTable().run();
                    setShowAddBlockCarousel(false);
                  }}
                  className="flex items-center gap-2 px-3 py-2 rounded-sm text-sm text-ink hover:bg-state-hover transition-colors text-left"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M3 3v18h18V3H3zm8 16H5v-6h6v6zm0-8H5V5h6v6zm8 8h-6v-6h6v6zm0-8h-6V5h6v6z" />
                  </svg>
                  <span>Add Table</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    editor.chain().focus().insertInlineCodeBlock().run();
                    setShowAddBlockCarousel(false);
                  }}
                  className="flex items-center gap-2 px-3 py-2 rounded-sm text-sm text-ink hover:bg-state-hover transition-colors text-left"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M9.4 16.6L4.8 12l4.6-4.6L8 6l-6 6 6 6 1.4-1.4zm5.2 0l4.6-4.6-4.6-4.6L16 6l6 6-6 6-1.4-1.4z" />
                  </svg>
                  <span>Add Code Block</span>
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="w-0.5 h-6 bg-ink-light/30 mx-1" />

        <IconButton
          icon={<span className="text-xs font-black leading-none">B</span>}
          variant="ghost"
          isActive={editor.isActive('bold')}
          onClick={() => editor.chain().focus().toggleBold().run()}
          title="Bold (Ctrl+B)"
        />
        <IconButton
          icon={
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor">
              <path d="M10 4v3h2.21l-3.42 8H6v3h8v-3h-2.21l3.42-8H18V4z" />
            </svg>
          }
          variant="ghost"
          isActive={editor.isActive('italic')}
          onClick={() => editor.chain().focus().toggleItalic().run()}
          title="Italic (Ctrl+I)"
        />
        <IconButton
          icon={
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 17c3.31 0 6-2.69 6-6V3h-2.5v8c0 1.93-1.57 3.5-3.5 3.5S8.5 12.93 8.5 11V3H6v8c0 3.31 2.69 6 6 6zm-7 2v2h14v-2H5z" />
            </svg>
          }
          variant="ghost"
          isActive={editor.isActive('underline')}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          title="Underline (Ctrl+U)"
        />
        <IconButton
          icon={
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor">
              <path d="M10 4v3h2.21l-3.42 8H6v3h8v-3h-2.21l3.42-8H18V4zM4 11h16v2H4z" />
            </svg>
          }
          variant="ghost"
          onClick={() => editor.chain().focus().toggleStrike().run()}
          title="Strikethrough"
        />
        <div className="w-0.5 h-6 bg-ink-light/30 mx-1" />

        {/* Heading selector */}
        <div className="flex items-center gap-1">
          {HEADING_OPTIONS.map(({ label, level, className: labelClass }) => (
            <button
              key={level}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => toggleHeading(level)}
              className={`px-2 py-1 rounded-sm text-xs transition-colors shrink-0 ${
                activeLevel === level
                  ? 'bg-primary/20 text-primary font-bold'
                  : 'text-ink-muted hover:bg-state-hover'
              }`}
            >
              <span className={labelClass}>{label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
