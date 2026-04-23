import { useState, useEffect, useRef } from 'react';

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

interface ParsedHeading {
  id: string;
  level: number;
  html: string; // the heading element itself
}

interface ParsedSegment {
  type: 'heading' | 'content';
  heading?: ParsedHeading;
  html: string; // raw HTML for content, or heading element for heading
}

/**
 * Lightweight markdown renderer supporting common syntax:
 * headings (h1-h6), bold, italic, code, links, images, lists,
 * blockquotes, horizontal rules, tables, and fenced code blocks.
 * Headings H1-H3 are collapsible via click-to-fold interaction.
 * Folding a heading hides all content beneath it (including nested
 * headings/content) until a heading of the same or higher level appears.
 */
export function MarkdownRenderer({ content, className }: MarkdownRendererProps) {
  const [foldedHeadings, setFoldedHeadings] = useState<Set<string>>(new Set());
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleToggle = (e: Event) => {
      const detail = (e as CustomEvent).detail as string;
      setFoldedHeadings((prev) => {
        const next = new Set(prev);
        if (next.has(detail)) {
          next.delete(detail);
        } else {
          next.add(detail);
        }
        return next;
      });
    };

    window.addEventListener('markdown-heading-toggle', handleToggle);
    return () => {
      window.removeEventListener('markdown-heading-toggle', handleToggle);
    };
  }, []);

  if (!content.trim()) {
    return <p className="text-sm text-ink/60 italic">Empty content</p>;
  }

  const segments = parseMarkdown(content);
  const html = buildCollapsibleHtml(segments, foldedHeadings);

  return (
    <div
      ref={containerRef}
      className={`markdown-body ${className ?? ''}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

/**
 * Parse markdown into a flat list of segments (headings and content blocks).
 * Each heading tracks its level so we can build nested collapsible sections.
 */
function parseMarkdown(md: string): ParsedSegment[] {
  const lines = md.split('\n');
  const segments: ParsedSegment[] = [];
  let inTable = false;
  let tableRows: string[][] = [];
  let tableHeaderIndex = -1;
  let headingCounter = 0;

  // Accumulate content lines into a buffer that gets flushed as a content segment
  let contentBuffer: string[] = [];

  function flushContent() {
    if (contentBuffer.length > 0) {
      segments.push({ type: 'content', html: contentBuffer.join('\n') });
      contentBuffer = [];
    }
  }

  function closeTable() {
    if (inTable && tableRows.length > 0) {
      contentBuffer.push('<table>');
      tableRows.forEach((row, idx) => {
        const isHeader = idx === tableHeaderIndex;
        const tag = isHeader ? 'th' : 'td';
        const cells = row.map((cell) => `<${tag}>${inlineFormat(cell)}</${tag}>`).join('');
        contentBuffer.push(`<tr>${cells}</tr>`);
      });
      contentBuffer.push('</table>');
      inTable = false;
      tableRows = [];
      tableHeaderIndex = -1;
    }
  }

  function isTableRow(line: string): boolean {
    return /^\|(.+)\|$/.test(line.trim());
  }

  function isTableSeparator(line: string): boolean {
    const trimmed = line.trim();
    if (!trimmed.startsWith('|')) return false;
    const cells = trimmed.split('|').slice(1, -1);
    return cells.every((cell) => /^[\s\-:]+$/.test(cell));
  }

  // Parse lists with proper nesting based on indentation
  function parseLists() {
    let i = 0;
    let listBuffer: string[] = [];

    function flushList() {
      if (listBuffer.length > 0) {
        const html = buildNestedList(listBuffer);
        contentBuffer.push(html);
        listBuffer = [];
      }
    }

    while (i < lines.length) {
      const line = lines[i];

      // Headings
      const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
      if (headingMatch) {
        flushList();
        closeTable();
        flushContent();
        const level = headingMatch[1].length;
        headingCounter++;
        const headingId = `heading-${headingCounter}`;
        const isCollapsible = level <= 3;
        const chevron = isCollapsible
          ? `<span class="markdown-heading-chevron">▾</span>`
          : '';
        const interactiveAttrs = isCollapsible
          ? `data-heading-level="${level}" onclick="window.__markdownToggle('${headingId}')" style="cursor:pointer;user-select:none;"`
          : '';
        const hHtml = `<h${level} class="markdown-heading" data-heading-id="${headingId}" ${interactiveAttrs}>${chevron}${inlineFormat(headingMatch[2])}</h${level}>`;
        segments.push({
          type: 'heading',
          heading: { id: headingId, level, html: hHtml },
          html: hHtml,
        });
        i++;
        continue;
      }

      // Horizontal rule
      if (/^(-{3,}|\*{3,}|_{3,})$/.test(line.trim())) {
        flushList();
        closeTable();
        contentBuffer.push('<hr />');
        i++;
        continue;
      }

      // Blockquote
      const blockquoteMatch = line.match(/^\>\s?(.*)$/);
      if (blockquoteMatch) {
        flushList();
        closeTable();
        contentBuffer.push(`<blockquote>${inlineFormat(blockquoteMatch[1])}</blockquote>`);
        i++;
        continue;
      }

      // Table detection
      if (isTableRow(line)) {
        flushList();
        const cells = line.trim().split('|').slice(1, -1).map((c) => c.trim());

        if (i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
          inTable = true;
          tableHeaderIndex = 0;
          tableRows = [cells];
          i += 2;
          continue;
        } else if (inTable) {
          tableRows.push(cells);
          i++;
          continue;
        }
      }

      if (inTable && isTableSeparator(line)) {
        i++;
        continue;
      }

      if (inTable && !isTableRow(line)) {
        closeTable();
      }

      // List items (unordered: -, *, + | ordered: 1., 2., etc.)
      const isListItem = /^(\s*)([-*+]|\d+\.)\s+(.+)$/.test(line) && !line.startsWith('```');

      if (isListItem) {
        listBuffer.push(line);
        i++;
        continue;
      }

      // Not a list item - flush any buffered list
      flushList();

      // Code block (fenced)
      if (line.startsWith('```')) {
        closeTable();
        const langMatch = line.match(/```(\w+)?/);
        const language = langMatch?.[1] || '';
        const codeLines: string[] = [];
        i++;
        while (i < lines.length && !lines[i].startsWith('```')) {
          codeLines.push(escapeHtml(lines[i]));
          i++;
        }
        const langAttr = language ? ` data-language="${escapeHtml(language)}"` : '';
        contentBuffer.push(`<pre${langAttr}><code>${codeLines.join('\n')}</code></pre>`);
        continue;
      }

      // Empty line
      if (line.trim() === '') {
        flushList();
        closeTable();
        i++;
        continue;
      }

      // Regular paragraph
      flushList();
      closeTable();
      contentBuffer.push(`<p>${inlineFormat(line)}</p>`);
      i++;
    }

    flushList();
  }

  parseLists();
  flushContent();

  return segments;
}

/**
 * Build nested list HTML from a buffer of list item lines.
 * Uses indentation levels to create proper nested <ul>/<ol> structures.
 */
function buildNestedList(lines: string[]): string {
  const INDENT_UNIT = 2; // spaces per indent level

  interface ListItem {
    indent: number;
    isOrdered: boolean;
    content: string;
    children: ListItem[];
  }

  // Parse all list items
  const items: ListItem[] = lines.map((line) => {
    const match = line.match(/^(\s*)([-*+]|\d+\.)\s+(.+)$/);
    if (!match) {
      return { indent: 0, isOrdered: false, content: line, children: [] };
    }
    const indent = match[1].length;
    const marker = match[2];
    const isOrdered = /^\d+$/.test(marker);
    const content = match[3];
    return { indent, isOrdered, content, children: [] };
  });

  // Build tree structure
  const root: ListItem[] = [];
  const stack: { item: ListItem; level: number }[] = [];

  for (const item of items) {
    const level = Math.floor(item.indent / INDENT_UNIT);

    const node: ListItem = { ...item, children: [] };

    // Pop stack until we find the parent
    while (stack.length > 0 && stack[stack.length - 1].level >= level) {
      stack.pop();
    }

    if (stack.length === 0) {
      root.push(node);
    } else {
      stack[stack.length - 1].item.children.push(node);
    }

    stack.push({ item: node, level });
  }

  // Render tree to HTML
  function renderList(items: ListItem[], ordered: boolean): string {
    if (items.length === 0) return '';
    const tag = ordered ? 'ol' : 'ul';
    const itemsHtml = items.map((item) => {
      const contentHtml = inlineFormat(item.content);
      if (item.children.length > 0) {
        // Group children by their list type
        const ulChildren = item.children.filter((c) => !c.isOrdered);
        const olChildren = item.children.filter((c) => c.isOrdered);

        let nestedHtml = '';
        if (ulChildren.length > 0) {
          nestedHtml += renderList(ulChildren, false);
        }
        if (olChildren.length > 0) {
          nestedHtml += renderList(olChildren, true);
        }

        return `<li>${contentHtml}${nestedHtml}</li>`;
      }
      return `<li>${contentHtml}</li>`;
    }).join('');

    return `<${tag}>${itemsHtml}</${tag}>`;
  }

  // Determine if root list is ordered or unordered
  const isRootOrdered = items.length > 0 && items[0].isOrdered;
  return renderList(root, isRootOrdered);
}

/**
 * Build the final HTML with collapsible sections.
 *
 * For each heading, its "content" is everything from after that heading up to
 * (but not including) the next heading of the *same or higher* level (i.e. level
 * number <= this heading's level). This naturally includes all nested (deeper)
 * headings and their content.
 *
 * Uses a recursive builder so nested headings get their own content wrappers
 * inside the parent wrapper — no duplication.
 */
function buildCollapsibleHtml(
  segments: ParsedSegment[],
  foldedHeadings: Set<string>
): string {
  const headingIndices: number[] = [];
  segments.forEach((seg, idx) => {
    if (seg.type === 'heading') headingIndices.push(idx);
  });

  if (headingIndices.length === 0) {
    return segments.map((s) => s.html).join('\n');
  }

  /**
   * Recursively build HTML for a range of segments [start, end).
   * When a heading segment is encountered, output the heading element
   * plus a collapsible content wrapper that recursively builds its children.
   */
  function buildRange(start: number, end: number): string {
    const parts: string[] = [];
    let idx = start;

    while (idx < end) {
      const seg = segments[idx];

      if (seg.type === 'heading' && seg.heading) {
        const headingId = seg.heading.id;
        const level = seg.heading.level;
        const isFolded = foldedHeadings.has(headingId);
        const isCollapsible = level <= 3;

        // Update chevron class for fold state
        let headingHtml = seg.html;
        if (isCollapsible) {
          const chevronClass = isFolded ? 'markdown-heading-chevron folded' : 'markdown-heading-chevron';
          headingHtml = headingHtml.replace('class="markdown-heading-chevron"', `class="${chevronClass}"`);
        }

        parts.push(headingHtml);

        // This heading's content runs until the next heading of same-or-higher level
        const contentStart = idx + 1;
        let contentEnd = end;
        for (let j = idx + 1; j < end; j++) {
          const nextSeg = segments[j];
          if (nextSeg.type === 'heading' && nextSeg.heading && nextSeg.heading.level <= level) {
            contentEnd = j;
            break;
          }
        }

        if (contentStart < contentEnd) {
          parts.push(
            `<div class="markdown-heading-content ${isCollapsible && isFolded ? 'collapsed' : ''}" data-heading-content-id="${headingId}">`
          );
          parts.push(buildRange(contentStart, contentEnd));
          parts.push('</div>');
        }

        // Skip past this heading's content range
        idx = contentEnd;
      } else {
        // Plain content segment
        parts.push(seg.html);
        idx++;
      }
    }

    return parts.join('\n');
  }

  const result: string[] = [];

  // Orphan content before the first heading
  for (let i = 0; i < headingIndices[0]; i++) {
    result.push(segments[i].html);
  }

  // Build everything from the first heading onward (recursive)
  result.push(buildRange(headingIndices[0], segments.length));

  return result.join('\n');
}

// Expose toggle function to window for onclick handlers
if (typeof window !== 'undefined') {
  (window as any).__markdownToggle = (id: string) => {
    window.dispatchEvent(new CustomEvent('markdown-heading-toggle', { detail: id }));
  };
}

function inlineFormat(text: string): string {
  text = escapeHtml(text);
  text = text.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  text = text.replace(/__(.+?)__/g, '<strong>$1</strong>');
  text = text.replace(/\*(.+?)\*/g, '<em>$1</em>');
  text = text.replace(/(?<!\w)_(.+?)_(?!\w)/g, '<em>$1</em>');
  text = text.replace(/`([^`]+)`/g, '<code>$1</code>');
  text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
  text = text.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" />');
  text = text.replace(/  $/, '<br />');
  return text;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
