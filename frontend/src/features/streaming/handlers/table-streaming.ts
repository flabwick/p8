/**
 * Table Streaming Handler
 * 
 * Incrementally parses markdown table syntax, shows skeleton
 * placeholders while structure is incomplete, and streams
 * cell content using the speculative inline renderer.
 */

import type { Editor } from '@tiptap/react';
import { insertTextWithInkBleed } from '../renderer/speculative-renderer';

export interface TableState {
  /** Whether we're currently parsing a table */
  isParsing: boolean;
  /** Table rows accumulated so far */
  rows: string[][];
  /** Index of header row (-1 if not yet identified) */
  headerIndex: number;
  /** Expected column count */
  expectedCols: number;
  /** Incomplete row buffer */
  incompleteRow: string[];
  /** Whether structure is confirmed */
  structureConfirmed: boolean;
}

export function createTableState(): TableState {
  return {
    isParsing: false,
    rows: [],
    headerIndex: -1,
    expectedCols: 0,
    incompleteRow: [],
    structureConfirmed: false,
  };
}

/**
 * Process incoming table markdown incrementally
 */
export function processTableChunk(
  chunk: string,
  tableState: TableState
): {
  rows: string[][];
  structureComplete: boolean;
  needsSkeleton: boolean;
} {
  const lines = chunk.split('\n').filter(l => l.trim());
  const newRows: string[][] = [];
  let structureComplete = false;

  for (const line of lines) {
    // Check for table row: | cell | cell |
    if (/^\|(.+)\|$/.test(line.trim())) {
      const cells = line.trim().split('|').slice(1, -1).map(c => c.trim());
      
      if (tableState.expectedCols === 0) {
        tableState.expectedCols = cells.length;
      }

      // Check if row is complete
      if (cells.length === tableState.expectedCols) {
        newRows.push(cells);
        tableState.rows.push(cells);
      } else {
        // Incomplete row - buffer
        tableState.incompleteRow = cells;
      }
    }
    // Check for separator row: |---|---|
    else if (/^[\s\-:|]+$/.test(line.trim()) && line.includes('-')) {
      tableState.headerIndex = tableState.rows.length - 1;
      structureComplete = true;
      tableState.structureConfirmed = true;
    }
  }

  const needsSkeleton = !structureComplete && newRows.length === 0;

  return {
    rows: newRows,
    structureComplete,
    needsSkeleton,
  };
}

/**
 * Render skeleton placeholder while table structure is incomplete
 */
export function renderTableSkeleton(colCount: number = 3): string {
  const headerCells = Array.from({ length: colCount }, (_, i) => 
    `<th class="table-skeleton-cell"><div class="skeleton-placeholder"></div></th>`
  ).join('');
  
  const bodyRows = Array.from({ length: 2 }, () => {
    const cells = Array.from({ length: colCount }, () => 
      `<td class="table-skeleton-cell"><div class="skeleton-placeholder"></div></td>`
    ).join('');
    return `<tr>${cells}</tr>`;
  }).join('');

  return `
    <table class="streaming-table-skeleton">
      <thead><tr>${headerCells}</tr></thead>
      <tbody>${bodyRows}</tbody>
    </table>
  `;
}

/**
 * Stream table cell content with ink bleed animation
 * Called once cell structure is confirmed
 */
export function streamCellContent(
  editor: Editor,
  rowIndex: number,
  colIndex: number,
  content: string
): void {
  // Calculate position in document for this cell
  // This is approximate - actual implementation would track cell positions
  insertTextWithInkBleed(editor, content);
}

/**
 * Batch update all cells in a single transaction
 */
export function batchUpdateCells(
  editor: Editor,
  rows: string[][],
  headerIndex: number
): void {
  const updates: Array<{ text: string; pos: number }> = [];
  
  // Build table HTML
  let tableHtml = '<table class="streaming-table">';
  
  // Header
  if (headerIndex >= 0 && rows[headerIndex]) {
    tableHtml += '<thead><tr>';
    for (const cell of rows[headerIndex]) {
      tableHtml += `<th>${escapeHtml(cell)}</th>`;
    }
    tableHtml += '</tr></thead>';
  }
  
  // Body
  tableHtml += '<tbody>';
  for (let i = 0; i < rows.length; i++) {
    if (i === headerIndex) continue;
    tableHtml += '<tr>';
    for (const cell of rows[i]) {
      tableHtml += `<td>${escapeHtml(cell)}</td>`;
    }
    tableHtml += '</tr>';
  }
  tableHtml += '</tbody>';
  tableHtml += '</table>';
  
  // Insert table
  editor.chain().insertContent(tableHtml).run();
}

/**
 * Check if a line is a table row
 */
export function isTableRow(line: string): boolean {
  return /^\|(.+)\|$/.test(line.trim());
}

/**
 * Check if a line is a table separator
 */
export function isTableSeparator(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.startsWith('|')) return false;
  const cells = trimmed.split('|').slice(1, -1);
  return cells.every(cell => /^[\s\-:]+$/.test(cell));
}

/**
 * Parse table from markdown incrementally
 * Returns updated table state and whether it's complete
 */
export function parseTableIncremental(
  lines: string[],
  startIndex: number = 0
): {
  tableState: TableState;
  endIndex: number;
  isComplete: boolean;
} {
  const state = createTableState();
  let i = startIndex;

  for (; i < lines.length; i++) {
    const line = lines[i];

    if (isTableRow(line)) {
      state.isParsing = true;
      const cells = line.trim().split('|').slice(1, -1).map(c => c.trim());
      state.rows.push(cells);
      
      if (state.expectedCols === 0) {
        state.expectedCols = cells.length;
      }
    } else if (state.isParsing && isTableSeparator(line)) {
      state.headerIndex = state.rows.length - 1;
      state.structureConfirmed = true;
    } else if (state.isParsing) {
      // End of table
      return {
        tableState: state,
        endIndex: i,
        isComplete: state.structureConfirmed,
      };
    }
  }

  return {
    tableState: state,
    endIndex: i,
    isComplete: false,
  };
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
