/**
 * Block-level incremental markdown parser for streaming.
 *
 * Takes the full markdown string and returns a list of rendered
 * HTML blocks, one per logical block (paragraph, heading, code block, etc.).
 *
 * Each block has a stable `id` (its index in the document). The caller
 * can track which block indices are already rendered and only append new ones.
 */

export interface Block {
  /** Stable index — nth block in document order */
  id: number;
  /** Rendered HTML for this block */
  html: string;
  /** Block type for styling */
  type: string;
  /** Whether this block is still accumulating content (open code fence, etc.) */
  complete: boolean;
}

/**
 * Parse markdown into a list of independent HTML blocks.
 * Each block is self-contained so it can be rendered once and never re-parsed.
 */
export function parseToBlocks(md: string): Block[] {
  if (!md.trim()) return [];

  const blocks: Block[] = [];
  const lines = md.split('\n');
  let i = 0;
  let blockId = 0;
  const maxIterations = lines.length * 10; // safety limit
  let iterations = 0;

  while (i < lines.length) {
    iterations++;
    if (iterations > maxIterations) {
      console.warn('[parseToBlocks] safety limit hit at line', i, 'of', lines.length);
      break;
    }
    const line = lines[i];
    const lineLen = line.length;

    // ── Fenced code block ──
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
      const codeHtml = codeLines.join('\n');
      const suffix = closed ? '' : '<span class="streaming-cursor">▌</span>';
      blocks.push({
        id: blockId++,
        html: `<pre${langAttr}><code>${codeHtml}${suffix}</code></pre>`,
        type: 'code',
        complete: closed,
      });
      continue;
    }

    // ── Heading ──
    const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      blocks.push({
        id: blockId++,
        html: renderCollapsibleHeading(level, inlineFormat(headingMatch[2])),
        type: 'heading',
        complete: true,
      });
      i++;
      continue;
    }

    // ── Horizontal rule ──
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(line.trim())) {
      blocks.push({
        id: blockId++,
        html: '<hr />',
        type: 'hr',
        complete: true,
      });
      i++;
      continue;
    }

    // ── Blockquote ──
    const bqMatch = line.match(/^\>\s?(.*)$/);
    if (bqMatch) {
      blocks.push({
        id: blockId++,
        html: `<blockquote>${inlineFormat(bqMatch[1])}</blockquote>`,
        type: 'blockquote',
        complete: true,
      });
      i++;
      continue;
    }

    // ── Table ──
    if (/^\|(.+)\|$/.test(line.trim())) {
      const tableStart = i;
      const tableRows: string[][] = [];
      let sepIdx = -1;
      while (i < lines.length && /^\|(.+)\|$/.test(lines[i].trim())) {
        const cells = lines[i].trim().split('|').slice(1, -1).map(c => c.trim());
        tableRows.push(cells);
        i++;
        if (i < lines.length && /^[\s\-:|]+$/.test(lines[i].trim()) && lines[i].includes('-')) {
          sepIdx = tableRows.length - 1;
          i++;
        }
      }
      blocks.push({
        id: blockId++,
        html: renderTable(tableRows, sepIdx),
        type: 'table',
        complete: true,
      });
      continue;
    }

    // ── Unordered list ──
    if (/^\s*[-*+]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
        const m = lines[i].match(/^\s*[-*+]\s+(.+)$/);
        if (m) items.push(m[1]);
        i++;
      }
      blocks.push({
        id: blockId++,
        html: '<ul>' + items.map(item => `<li>${inlineFormat(item)}</li>`).join('') + '</ul>',
        type: 'list',
        complete: true,
      });
      continue;
    }

    // ── Ordered list ──
    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        const m = lines[i].match(/^\s*\d+\.\s+(.+)$/);
        if (m) items.push(m[1]);
        i++;
      }
      blocks.push({
        id: blockId++,
        html: '<ol>' + items.map(item => `<li>${inlineFormat(item)}</li>`).join('') + '</ol>',
        type: 'olist',
        complete: true,
      });
      continue;
    }

    // ── Empty line ──
    if (line.trim() === '') {
      i++;
      continue;
    }

    // ── Paragraph (may span multiple lines) ──
    const paraLines: string[] = [];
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
      ) break;
      paraLines.push(l);
      i++;
    }
    if (paraLines.length > 0) {
      blocks.push({
        id: blockId++,
        html: `<p>${paraLines.map(l => inlineFormat(l)).join('<br />')}</p>`,
        type: 'paragraph',
        complete: true,
      });
    }
  }

  return blocks;
}

/**
 * Render a collapsible heading matching the edit-mode structure.
 * Includes the fold chevron, heading content, level marker, and options button.
 */
function renderCollapsibleHeading(level: number, contentHtml: string): string {
  return `
    <div class="collapsible-heading-wrapper" data-level="${level}" data-folded="false">
      <div class="collapsible-heading-row">
        <button type="button" class="fold-chevron" data-fold-toggle>
          <svg viewBox="0 0 24 24" fill="currentColor"><path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6z"/></svg>
        </button>
        <div class="heading-content">${contentHtml}</div>
        <span class="heading-level-marker">H${level}</span>
        <div class="heading-options">
          <button type="button" class="heading-dots-btn" data-fold-toggle title="Collapse">
            <svg viewBox="0 0 24 24" fill="currentColor">
              <circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/>
            </svg>
          </button>
        </div>
      </div>
    </div>
  `.trim().replace(/\s+/g, ' ');
}

function renderTable(rows: string[][], sepIdx: number): string {
  if (rows.length === 0) return '';
  let html = '<table>';
  if (sepIdx >= 0 && rows[sepIdx]) {
    html += '<thead><tr>';
    for (const cell of rows[sepIdx]) html += `<th>${inlineFormat(cell)}</th>`;
    html += '</tr></thead>';
  }
  html += '<tbody>';
  for (let r = 0; r < rows.length; r++) {
    if (r === sepIdx) continue;
    html += '<tr>';
    for (const cell of rows[r]) html += `<td>${inlineFormat(cell)}</td>`;
    html += '</tr>';
  }
  html += '</tbody></table>';
  return html;
}

function inlineFormat(text: string): string {
  text = escapeHtml(text);
  text = text.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  text = text.replace(/__(.+?)__/g, '<strong>$1</strong>');
  text = text.replace(/\*(.+?)\*/g, '<em>$1</em>');
  text = text.replace(/`([^`]+)`/g, '<code>$1</code>');
  text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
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
