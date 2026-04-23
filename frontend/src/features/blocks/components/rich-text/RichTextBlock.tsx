import { useRef, useCallback, useEffect, useState } from 'react';
import { RichTextBlock } from '@/contracts/blocks/richText';
import { BlockState } from '@/contracts/block';
import IconButton from '@/ui/tier1/IconButton';

interface RichTextBlockProps {
  block: RichTextBlock;
  onUpdate: (payload: Partial<RichTextBlock['payload']>) => void;
  onStateToggle: (state: BlockState) => void;
}

const DEMO_CONTENT = `<h1>Welcome to Rich Text Editor</h1>
<p>This is a <strong>rich text editor</strong> with <em>WYSIWYG</em> editing capabilities. You can format text directly in the editor.</p>
<h2>Features</h2>
<ul>
  <li><strong>Bold text</strong> for emphasis</li>
  <li><em>Italic text</em> for subtle notes</li>
  <li><u>Underlined text</u> for highlighting</li>
  <li>Lists and headings</li>
  <li>And more formatting options</li>
</ul>
<h2>Try It Out</h2>
<p>Select text and use the toolbar above to apply formatting. The editor supports:</p>
<p>Enjoy the <strong>rich text</strong> experience! 🚀</p>`;

const BoldIcon = (
  <span className="text-xs font-black leading-none">B</span>
);

const ItalicIcon = (
  <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor">
    <path d="M10 4v3h2.21l-3.42 8H6v3h8v-3h-2.21l3.42-8H18V4z" />
  </svg>
);

const UnderlineIcon = (
  <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 17c3.31 0 6-2.69 6-6V3h-2.5v8c0 1.93-1.57 3.5-3.5 3.5S8.5 12.93 8.5 11V3H6v8c0 3.31 2.69 6 6 6zm-7 2v2h14v-2H5z" />
  </svg>
);

const StrikethroughIcon = (
  <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor">
    <path d="M10 4v3h2.21l-3.42 8H6v3h8v-3h-2.21l3.42-8H18V4zM4 11h16v2H4z" />
  </svg>
);

const ChevronDownIcon = (
  <svg className="h-3 w-3" viewBox="0 0 24 24" fill="currentColor">
    <path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6z" />
  </svg>
);

export function RichTextBlockComponent({ block, onUpdate }: RichTextBlockProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const isInitialMount = useRef(true);
  const savedRangeRef = useRef<Range | null>(null);
  const [headingMenuOpen, setHeadingMenuOpen] = useState(false);
  const [activeHeadingLevel, setActiveHeadingLevel] = useState<number>(0);
  const headingMenuRef = useRef<HTMLDivElement>(null);
  const content = block.payload.content || DEMO_CONTENT;

  useEffect(() => {
    if (editorRef.current && isInitialMount.current) {
      editorRef.current.innerHTML = content;
      isInitialMount.current = false;
    }
  }, []);

  const saveSelection = useCallback(() => {
    const selection = window.getSelection();
    if (selection && selection.rangeCount > 0) {
      savedRangeRef.current = selection.getRangeAt(0).cloneRange();
    }
  }, []);

  const detectActiveHeading = useCallback(() => {
    requestAnimationFrame(() => {
      const selection = window.getSelection();
      if (!selection || selection.rangeCount === 0) return;

      let blockElement: Node | null = selection.anchorNode;
      if (!blockElement) {
        blockElement = selection.getRangeAt(0).startContainer;
      }

      while (blockElement && blockElement !== editorRef.current) {
        if (blockElement.nodeType === Node.ELEMENT_NODE) {
          const tagName = (blockElement as HTMLElement).tagName.toLowerCase();
          if (tagName === 'p') {
            setActiveHeadingLevel(0);
            return;
          }
          if (/^h[1-6]$/.test(tagName)) {
            setActiveHeadingLevel(parseInt(tagName[1], 10));
            return;
          }
        }
        blockElement = blockElement.parentNode;
      }
      setActiveHeadingLevel(0);
    });
  }, []);

  const handleBlur = useCallback(() => {
    saveSelection();
    detectActiveHeading();
  }, [saveSelection, detectActiveHeading]);

  const handleContentChange = useCallback(() => {
    if (editorRef.current) {
      onUpdate({ content: editorRef.current.innerHTML });
    }
  }, [onUpdate]);

  const execCommand = useCallback((command: string, value?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, value || '');
    handleContentChange();
  }, [handleContentChange]);

  const applyHeading = useCallback((level: number) => {
    if (!editorRef.current) return;

    // Restore saved selection
    if (savedRangeRef.current) {
      const selection = window.getSelection();
      if (selection) {
        selection.removeAllRanges();
        selection.addRange(savedRangeRef.current);
      }
    }

    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return;

    const range = selection.getRangeAt(0);

    // Start from the node where the caret is
    let node: Node | null = range.startContainer;
    if (node.nodeType === Node.TEXT_NODE) {
      node = node.parentNode;
    }

    // Walk up until we find a direct child of the editor
    while (node && node.parentNode !== editorRef.current) {
      node = node.parentNode;
    }

    // Fallback: try commonAncestorContainer
    if (!node || node.parentNode !== editorRef.current) {
      node = range.commonAncestorContainer;
      if (node.nodeType === Node.TEXT_NODE) {
        node = node.parentNode;
      }
      while (node && node.parentNode !== editorRef.current) {
        node = node.parentNode;
      }
    }

    if (!node || node.nodeType !== Node.ELEMENT_NODE) return;

    const blockEl = node as HTMLElement;
    const tag = blockEl.tagName.toLowerCase();
    if (!['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'div', 'blockquote'].includes(tag)) return;

    // Rename the element by replacing it with a new tag but keeping the exact same attributes and content
    const newTag = level === 0 ? 'p' : `h${level}`;
    const newEl = document.createElement(newTag);

    // Copy all attributes
    for (let i = 0; i < blockEl.attributes.length; i++) {
      const attr = blockEl.attributes[i];
      newEl.setAttribute(attr.name, attr.value);
    }

    // Move all child nodes to preserve DOM structure exactly
    while (blockEl.firstChild) {
      newEl.appendChild(blockEl.firstChild);
    }

    blockEl.parentNode?.replaceChild(newEl, blockEl);

    // Restore cursor at the end
    const newRange = document.createRange();
    newRange.selectNodeContents(newEl);
    newRange.collapse(false);
    selection.removeAllRanges();
    selection.addRange(newRange);

    editorRef.current.focus();
    handleContentChange();
    setActiveHeadingLevel(level);
  }, [handleContentChange]);

  const handleDoubleClick = useCallback(() => {
    // RichTextBlock is always in edit mode when contentEditable, so no action needed
    // This handler is kept for consistency with other block types
  }, []);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey) {
      switch (e.key.toLowerCase()) {
        case 'b':
          e.preventDefault();
          execCommand('bold');
          break;
        case 'i':
          e.preventDefault();
          execCommand('italic');
          break;
        case 'u':
          e.preventDefault();
          execCommand('underline');
          break;
      }
    }
  }, [execCommand]);

  return (
    <div className="rich-text-block-container flex flex-col">
      <style>{`
        .rich-text-editor h1 { font-size: 2em; font-weight: 700; margin: 0.5em 0; line-height: 1.2; }
        .rich-text-editor h2 { font-size: 1.5em; font-weight: 600; margin: 0.5em 0; line-height: 1.3; }
        .rich-text-editor h3 { font-size: 1.25em; font-weight: 600; margin: 0.5em 0; line-height: 1.4; }
        .rich-text-editor h4 { font-size: 1.1em; font-weight: 600; margin: 0.5em 0; line-height: 1.4; }
        .rich-text-editor h5 { font-size: 0.9em; font-weight: 600; margin: 0.5em 0; line-height: 1.5; text-transform: uppercase; letter-spacing: 0.05em; }
        .rich-text-editor h6 { font-size: 0.8em; font-weight: 600; margin: 0.5em 0; line-height: 1.5; color: #6b7280; }
        .rich-text-editor p { margin: 0.5em 0; line-height: 1.6; }
        .rich-text-editor ul { list-style-type: disc; margin-left: 1.5em; margin: 0.5em 0; }
        .rich-text-editor ol { list-style-type: decimal; margin-left: 1.5em; margin: 0.5em 0; }
        .rich-text-editor blockquote { border-left: 3px solid #d1d5db; padding-left: 1em; margin: 0.5em 0; font-style: italic; }
        .rich-text-editor strong { font-weight: 700; }
        .rich-text-editor em { font-style: italic; }
        .rich-text-editor u { text-decoration: underline; }
        .rich-text-editor s { text-decoration: line-through; }
      `}</style>

      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        onInput={handleContentChange}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        onMouseDown={saveSelection}
        onMouseUp={detectActiveHeading}
        onKeyUp={detectActiveHeading}
        onDoubleClick={handleDoubleClick}
        className="rich-text-editor flex-1 min-h-[300px] p-4 rounded-md border border-border focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary prose prose-sm max-w-none bg-canvas-200 text-ink mb-3"
        style={{ outline: 'none' }}
      />

      <div className="flex items-center gap-1 p-2 bg-canvas-200 border border-border rounded-md flex-wrap relative">
        <IconButton
          icon={BoldIcon}
          variant="ghost"
          onClick={() => execCommand('bold')}
          title="Bold (Ctrl+B)"
          aria-label="Bold"
        />
        <IconButton
          icon={ItalicIcon}
          variant="ghost"
          onClick={() => execCommand('italic')}
          title="Italic (Ctrl+I)"
          aria-label="Italic"
        />
        <IconButton
          icon={UnderlineIcon}
          variant="ghost"
          onClick={() => execCommand('underline')}
          title="Underline (Ctrl+U)"
          aria-label="Underline"
        />
        <IconButton
          icon={StrikethroughIcon}
          variant="ghost"
          onClick={() => execCommand('strikeThrough')}
          title="Strikethrough"
          aria-label="Strikethrough"
        />
        <div className="w-px h-6 bg-border mx-1" />

        <div className="heading-dropdown relative flex items-center">
          <IconButton
            icon={
              <span className="flex items-center gap-0.5">
                <span className="text-xs font-bold">
                  {activeHeadingLevel === 0 ? '¶' : `H${activeHeadingLevel}`}
                </span>
                <span className={`transition-transform duration-200 ${headingMenuOpen ? 'rotate-180' : ''}`}>
                  {ChevronDownIcon}
                </span>
              </span>
            }
            variant="ghost"
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => {
              e.stopPropagation();
              saveSelection();
              setHeadingMenuOpen((prev) => !prev);
            }}
            title={headingMenuOpen ? 'Close heading options' : 'Heading options'}
            aria-label="Heading"
          />

          <div
            ref={headingMenuRef}
            className={`overflow-hidden transition-all duration-200 ease-in-out flex items-center gap-1 ${
              headingMenuOpen
                ? 'w-auto opacity-100 ml-1 pl-2 border-l border-border'
                : 'w-0 opacity-0 ml-0 pl-0 border-l-0'
            }`}
            style={{ whiteSpace: 'nowrap' }}
          >
            <button
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyHeading(0)}
              className={`px-2 py-1 rounded text-xs transition-colors shrink-0 ${
                activeHeadingLevel === 0
                  ? 'bg-primary/20 text-primary font-bold'
                  : 'hover:bg-state-hover text-ink-muted'
              }`}
            >
              Text
            </button>
            {[1, 2, 3, 4, 5, 6].map((level) => (
              <button
                key={level}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => applyHeading(level)}
                className={`px-2 py-1 rounded transition-colors shrink-0 ${
                  activeHeadingLevel === level
                    ? 'bg-primary/20 text-primary font-bold'
                    : 'hover:bg-state-hover text-ink-muted'
                }`}
              >
                <span className={
                  level === 1 ? 'text-sm' :
                  level === 2 ? 'text-xs' :
                  'text-[10px]'
                }>
                  H{level}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
