/**
 * Progressive Markdown → HTML Parser
 * 
 * Parses markdown incrementally, handling incomplete content gracefully.
 * Used during streaming to convert incoming markdown chunks to renderable HTML.
 */

/**
 * Convert markdown to HTML. Handles incomplete/partial markdown gracefully.
 */
export function markdownToHtml(md: string): string {
  if (!md.trim()) return '';

  const lines = md.split('\n');
  const htmlParts: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block
    if (line.startsWith('```')) {
      const langMatch = line.match(/```(\w+)?/);
      const language = langMatch?.[1] || '';
      const codeLines: string[] = [];
      i++;
      let closed = false;
      while (i < lines.length) {
        if (lines[i].startsWith('```')) {
          closed = true;
          i++;
          break;
        }
        codeLines.push(escapeHtml(lines[i]));
        i++;
      }
      const langAttr = language ? ` data-language="${escapeHtml(language)}"` : '';
      htmlParts.push(`<pre${langAttr}><code>${codeLines.join('\n')}${closed ? '' : '<span class="speculative-mark">…</span>'}</code></pre>`);
      continue;
    }

    // Heading
    const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      htmlParts.push(`<h${level}>${inlineFormat(headingMatch[2])}</h${level}>`);
      i++;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(line.trim())) {
      htmlParts.push('<hr />');
      i++;
      continue;
    }

    // Blockquote
    const blockquoteMatch = line.match(/^\>\s?(.*)$/);
    if (blockquoteMatch) {
      htmlParts.push(`<blockquote>${inlineFormat(blockquoteMatch[1])}</blockquote>`);
      i++;
      continue;
    }

    // Table
    if (/^\|(.+)\|$/.test(line.trim())) {
      const tableResult = parseTable(lines, i);
      htmlParts.push(tableResult.html);
      i = tableResult.endIndex;
      continue;
    }

    // Empty line
    if (line.trim() === '') {
      i++;
      continue;
    }

    // Unordered list
    if (/^\s*[-*+]\s+/.test(line) && !line.startsWith('```')) {
      const listResult = parseList(lines, i);
      htmlParts.push(listResult.html);
      i = listResult.endIndex;
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line) && !line.startsWith('```')) {
      const listResult = parseOrderedList(lines, i);
      htmlParts.push(listResult.html);
      i = listResult.endIndex;
      continue;
    }

    // Regular paragraph
    const paragraphLines: string[] = [];
    while (i < lines.length) {
      const l = lines[i];
      if (
        l.trim() === '' ||
        l.startsWith('```') ||
        l.startsWith('#') ||
        /^\|/.test(l) ||
        /^(-{3,}|\*{3,}|_{3,})$/.test(l.trim()) ||
        /^\s*[-*+]\s+/.test(l) ||
        /^\s*\d+\.\s+/.test(l) ||
        /^\>\s?/.test(l)
      ) {
        break;
      }
      paragraphLines.push(l);
      i++;
    }
    if (paragraphLines.length > 0) {
      htmlParts.push(`<p>${paragraphLines.map(l => inlineFormat(l)).join('<br />')}</p>`);
    }
  }

  return htmlParts.join('\n');
}

/**
 * Parse a table from lines starting at index
 */
function parseTable(lines: string[], startIndex: number): { html: string; endIndex: number } {
  const rows: string[][] = [];
  let i = startIndex;
  let separatorIndex = -1;

  while (i < lines.length) {
    const line = lines[i];
    if (/^\|(.+)\|$/.test(line.trim())) {
      const cells = line.trim().split('|').slice(1, -1).map(c => c.trim());
      rows.push(cells);
      i++;
    } else if (/^[\s\-:|]+$/.test(line.trim()) && line.includes('-')) {
      separatorIndex = rows.length - 1;
      i++;
    } else {
      break;
    }
  }

  if (rows.length === 0) {
    return { html: `<p>${escapeHtml(lines[startIndex])}</p>`, endIndex: startIndex + 1 };
  }

  let html = '<table>';

  // Header
  if (separatorIndex >= 0 && rows[separatorIndex]) {
    html += '<thead><tr>';
    for (const cell of rows[separatorIndex]) {
      html += `<th>${inlineFormat(cell)}</th>`;
    }
    html += '</tr></thead>';
  }

  // Body
  html += '<tbody>';
  for (let r = 0; r < rows.length; r++) {
    if (r === separatorIndex) continue;
    html += '<tr>';
    for (const cell of rows[r]) {
      html += `<td>${inlineFormat(cell)}</td>`;
    }
    html += '</tr>';
  }
  html += '</tbody>';
  html += '</table>';

  return { html, endIndex: i };
}

/**
 * Parse unordered list
 */
function parseList(lines: string[], startIndex: number): { html: string; endIndex: number } {
  const items: string[] = [];
  let i = startIndex;

  while (i < lines.length) {
    const match = lines[i].match(/^\s*[-*+]\s+(.+)$/);
    if (!match) break;
    items.push(match[1]);
    i++;
  }

  const html = '<ul>' + items.map(item => `<li>${inlineFormat(item)}</li>`).join('') + '</ul>';
  return { html, endIndex: i };
}

/**
 * Parse ordered list
 */
function parseOrderedList(lines: string[], startIndex: number): { html: string; endIndex: number } {
  const items: string[] = [];
  let i = startIndex;

  while (i < lines.length) {
    const match = lines[i].match(/^\s*\d+\.\s+(.+)$/);
    if (!match) break;
    items.push(match[1]);
    i++;
  }

  const html = '<ol>' + items.map(item => `<li>${inlineFormat(item)}</li>`).join('') + '</ol>';
  return { html, endIndex: i };
}

/**
 * Format inline markdown: bold, italic, code, links, strikethrough
 */
function inlineFormat(text: string): string {
  text = escapeHtml(text);
  // Bold **text** or __text__
  text = text.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  text = text.replace(/__(.+?)__/g, '<strong>$1</strong>');
  // Italic *text* or _text_
  text = text.replace(/\*(.+?)\*/g, '<em>$1</em>');
  text = text.replace(/(?<!\w)_(.+?)_(?!\w)/g, '<em>$1</em>');
  // Inline code
  text = text.replace(/`([^`]+)`/g, '<code>$1</code>');
  // Links
  text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
  // Strikethrough
  text = text.replace(/~~(.+?)~~/g, '<s>$1</s>');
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
