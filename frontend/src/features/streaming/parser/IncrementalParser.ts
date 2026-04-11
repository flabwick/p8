/**
 * Incremental Markdown Parser — Delta-Only Mode
 *
 * Parses ONLY the new characters (delta) appended to the stream.
 * Carries forward context (inside bold, code fence, table, etc.)
 * via a continuation state object. Never sees the full document.
 *
 * Output: confirmed tokens (safe to commit) + updated continuation state.
 * Speculative marks are tracked but not committed until a closing delimiter arrives.
 */

// ───────────────────────────────────────────
// Types
// ───────────────────────────────────────────

export type SpeculativeMarkType = 'bold' | 'italic' | 'code' | 'link' | 'strikethrough';

export interface SpeculativeMark {
  type: SpeculativeMarkType;
  /** Position relative to the start of the current delta batch */
  deltaStart: number;
  /** Accumulated text since the mark opened (only delta chars) */
  text: string;
  /** Whether a closing delimiter has been found */
  confirmed: boolean;
}

export type TokenType =
  | 'text'
  | 'bold'
  | 'italic'
  | 'code'
  | 'link'
  | 'strikethrough'
  | 'newline'
  | 'heading'
  | 'table-row'
  | 'code-block-open'
  | 'code-block-content'
  | 'code-block-close'
  | 'horizontal-rule'
  | 'blockquote'
  | 'list-item'
  | 'ordered-list-item';

export interface ParsedToken {
  type: TokenType;
  content: string;
  /** Position in the delta buffer */
  deltaStart: number;
  /** End position in the delta buffer */
  deltaEnd: number;
  /** Whether this token was speculative (closing delimiter not yet found) */
  speculative: boolean;
  metadata?: Record<string, unknown>;
}

export interface ParserState {
  // Inline formatting context
  inBold: boolean;
  inItalic: boolean;
  inCode: boolean;
  inLinkText: boolean;
  inLinkUrl: boolean;
  linkText: string;
  linkUrl: string;
  // Block context
  inCodeFence: boolean;
  codeFenceChar: string;
  codeFenceCount: number;
  codeLanguage: string;
  codeBuffer: string;
  inTable: boolean;
  tableRows: string[][];
  tableSeparatorSeen: boolean;
  inBlockquote: boolean;
  blockquoteBuffer: string;
  pendingLine: string;
  // Speculative marks
  speculativeMarks: SpeculativeMark[];
  // How many characters of delta were consumed
  consumed: number;
}

export interface ParseResult {
  tokens: ParsedToken[];
  state: ParserState;
}

// ───────────────────────────────────────────
// Factory
// ───────────────────────────────────────────

export function createParserState(): ParserState {
  return {
    inBold: false,
    inItalic: false,
    inCode: false,
    inLinkText: false,
    inLinkUrl: false,
    linkText: '',
    linkUrl: '',
    inCodeFence: false,
    codeFenceChar: '',
    codeFenceCount: 0,
    codeLanguage: '',
    codeBuffer: '',
    inTable: false,
    tableRows: [],
    tableSeparatorSeen: false,
    inBlockquote: false,
    blockquoteBuffer: '',
    pendingLine: '',
    speculativeMarks: [],
    consumed: 0,
  };
}

// ───────────────────────────────────────────
// Main entry: parse a delta chunk
// ───────────────────────────────────────────

export function parseDelta(
  delta: string,
  prevState: ParserState,
): ParseResult {
  const state: ParserState = {
    ...prevState,
    speculativeMarks: prevState.speculativeMarks.map((m) => ({ ...m })),
    tableRows: prevState.tableRows.map((r) => [...r]),
    consumed: 0,
  };

  const tokens: ParsedToken[] = [];

  // Route based on current context
  if (state.inCodeFence) {
    parseCodeFenceDelta(delta, state, tokens);
  } else if (state.inTable) {
    parseTableDelta(delta, state, tokens);
  } else {
    parseInlineDelta(delta, state, tokens);
  }

  state.consumed = delta.length;
  return { tokens, state };
}

// ───────────────────────────────────────────
// Code fence parsing
// ───────────────────────────────────────────

function parseCodeFenceDelta(
  delta: string,
  state: ParserState,
  tokens: ParsedToken[],
) {
  // Check for closing fence
  const closeMatch = delta.match(
    new RegExp(`^${state.codeFenceChar}{${state.codeFenceCount},}\\s*`),
  );

  if (closeMatch) {
    // Emit accumulated code as confirmed
    if (state.codeBuffer.length > 0) {
      tokens.push({
        type: 'code-block-content',
        content: state.codeBuffer,
        deltaStart: 0,
        deltaEnd: 0, // relative to this delta, code was in previous deltas
        speculative: false,
        metadata: { language: state.codeLanguage },
      });
    }
    tokens.push({
      type: 'code-block-close',
      content: closeMatch[0].trim(),
      deltaStart: delta.length - closeMatch[0].length,
      deltaEnd: delta.length,
      speculative: false,
    });
    state.inCodeFence = false;
    state.codeBuffer = '';
    state.codeLanguage = '';
    return;
  }

  // Accumulate more code
  state.codeBuffer += delta;
  tokens.push({
    type: 'code-block-content',
    content: delta,
    deltaStart: 0,
    deltaEnd: delta.length,
    speculative: true,
    metadata: { language: state.codeLanguage },
  });
}

// ───────────────────────────────────────────
// Table parsing
// ───────────────────────────────────────────

function parseTableDelta(
  delta: string,
  state: ParserState,
  tokens: ParsedToken[],
) {
  const lines = delta.split('\n');
  let offset = 0;

  for (const line of lines) {
    const lineStart = offset;
    const lineEnd = offset + line.length + 1; // +1 for newline
    offset = lineEnd;

    // Table row: | cell | cell |
    if (/^\|(.+)\|$/.test(line.trim())) {
      const cells = line.trim().split('|').slice(1, -1).map((c) => c.trim());
      state.tableRows.push(cells);

      tokens.push({
        type: 'table-row',
        content: line,
        deltaStart: lineStart,
        deltaEnd: lineEnd,
        speculative: false,
        metadata: { cells, rowIndex: state.tableRows.length - 1 },
      });
      continue;
    }

    // Separator row: |---|---|
    if (/^[\s\-:|]+$/.test(line.trim()) && line.includes('-')) {
      state.tableSeparatorSeen = true;
      state.tableRows = []; // Reset — separator means previous rows were headers
      continue;
    }

    // Something that's not a table row — end of table
    if (line.trim() !== '') {
      state.inTable = false;
      state.tableRows = [];
      state.tableSeparatorSeen = false;
      // Push remaining line back for re-parsing
      state.pendingLine = line;
      break;
    }
  }
}

// ───────────────────────────────────────────
// Inline / block parsing (main path)
// ───────────────────────────────────────────

function parseInlineDelta(
  delta: string,
  state: ParserState,
  tokens: ParsedToken[],
) {
  // If we have a pending line from previous table exit, prepend it
  let input = state.pendingLine + delta;
  let offset = state.pendingLine.length;
  state.pendingLine = '';

  let i = 0;
  const len = input.length;

  while (i < len) {
    const ch = input[i];
    const next = i + 1 < len ? input[i + 1] : '';
    const rest = input.substring(i);

    // ── Block-level: code fence open ──
    if (
      ch === '`' &&
      next === '`' &&
      i + 2 < len &&
      input[i + 2] === '`' &&
      !state.inBold &&
      !state.inItalic &&
      !state.inCode &&
      !state.inLinkText &&
      !state.inBlockquote
    ) {
      // Check this is at a line boundary
      const lineStart = input.lastIndexOf('\n', i - 1) + 1;
      const prefix = input.substring(lineStart, i);
      if (prefix.trim() === '' || i === 0) {
        const nlIdx = input.indexOf('\n', i + 3);
        const langEnd = nlIdx === -1 ? len : nlIdx;
        const lang = input.substring(i + 3, langEnd).trim();

        state.inCodeFence = true;
        state.codeFenceChar = '`';
        state.codeFenceCount = 3;
        state.codeLanguage = lang;

        tokens.push({
          type: 'code-block-open',
          content: lang,
          deltaStart: i - offset,
          deltaEnd: langEnd - offset,
          speculative: false,
          metadata: { language: lang },
        });

        // Remaining content after fence line goes to code buffer
        if (langEnd < len) {
          state.codeBuffer = input.substring(langEnd + 1);
        }
        return;
      }
    }

    // ── Block-level: horizontal rule ──
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(rest.split('\n')[0].trim())) {
      const lineEnd = input.indexOf('\n', i);
      const end = lineEnd === -1 ? len : lineEnd;
      tokens.push({
        type: 'horizontal-rule',
        content: input.substring(i, end).trim(),
        deltaStart: i - offset,
        deltaEnd: end - offset,
        speculative: false,
      });
      i = end;
      continue;
    }

    // ── Block-level: heading ──
    if (ch === '#') {
      const lineStart = input.lastIndexOf('\n', i - 1) + 1;
      const prefix = input.substring(lineStart, i);
      if (prefix.trim() === '' || i === lineStart) {
        const headingMatch = rest.match(/^(#{1,6})\s+(.+?)(?:\n|$)/);
        if (headingMatch) {
          const level = headingMatch[1].length;
          const text = headingMatch[2];
          tokens.push({
            type: 'heading',
            content: text,
            deltaStart: i - offset,
            deltaEnd: i - offset + headingMatch[0].length,
            speculative: false,
            metadata: { level },
          });
          i += headingMatch[0].length;
          continue;
        }
      }
    }

    // ── Block-level: blockquote ──
    if (ch === '>' && !state.inBold && !state.inItalic && !state.inCode) {
      const lineStart = input.lastIndexOf('\n', i - 1) + 1;
      const prefix = input.substring(lineStart, i);
      if (prefix.trim() === '' || i === lineStart) {
        const nlIdx = input.indexOf('\n', i);
        const end = nlIdx === -1 ? len : nlIdx;
        const text = input.substring(i + 1, end).trimStart();
        tokens.push({
          type: 'blockquote',
          content: text,
          deltaStart: i - offset,
          deltaEnd: end - offset,
          speculative: false,
        });
        i = end;
        continue;
      }
    }

    // ── Block-level: table row start ──
    if (ch === '|' && !state.inBold && !state.inItalic && !state.inCode) {
      const lineStart = input.lastIndexOf('\n', i - 1) + 1;
      const prefix = input.substring(lineStart, i);
      if (prefix.trim() === '' || i === lineStart) {
        const nlIdx = input.indexOf('\n', i);
        const line = nlIdx === -1 ? input.substring(i) : input.substring(i, nlIdx);

        if (/^\|(.+)\|$/.test(line.trim())) {
          state.inTable = true;
          // Re-enter table parsing with remaining content
          const remaining = nlIdx === -1 ? '' : input.substring(nlIdx + 1);
          parseTableDelta(remaining, state, tokens);
          return;
        }
      }
    }

    // ── Block-level: unordered list item ──
    if (
      (ch === '-' || ch === '*' || ch === '+') &&
      next === ' ' &&
      !state.inBold &&
      !state.inItalic &&
      !state.inCode
    ) {
      const lineStart = input.lastIndexOf('\n', i - 1) + 1;
      const prefix = input.substring(lineStart, i);
      if (prefix.trim() === '' || i === lineStart) {
        const nlIdx = input.indexOf('\n', i);
        const end = nlIdx === -1 ? len : nlIdx;
        const text = input.substring(i + 2, end);
        tokens.push({
          type: 'list-item',
          content: text,
          deltaStart: i - offset,
          deltaEnd: end - offset,
          speculative: false,
        });
        i = end;
        continue;
      }
    }

    // ── Block-level: ordered list item ──
    if (/\d/.test(ch) && rest.match(/^\d+\.\s/)) {
      const lineStart = input.lastIndexOf('\n', i - 1) + 1;
      const prefix = input.substring(lineStart, i);
      if (prefix.trim() === '' || i === lineStart) {
        const nlIdx = input.indexOf('\n', i);
        const end = nlIdx === -1 ? len : nlIdx;
        const match = rest.match(/^\d+\.\s(.+)/);
        const text = match ? match[1] : input.substring(i, end);
        tokens.push({
          type: 'ordered-list-item',
          content: text,
          deltaStart: i - offset,
          deltaEnd: end - offset,
          speculative: false,
        });
        i = end;
        continue;
      }
    }

    // ── Inline: code tick ──
    if (ch === '`' && !state.inBold && !state.inItalic) {
      if (state.inCode) {
        // Close inline code
        state.inCode = false;
        const mark = state.speculativeMarks.find(
          (m) => m.type === 'code' && !m.confirmed,
        );
        if (mark) {
          mark.confirmed = true;
          tokens.push({
            type: 'code',
            content: mark.text,
            deltaStart: mark.deltaStart,
            deltaEnd: i - offset,
            speculative: false,
          });
        }
        i++;
        continue;
      } else {
        // Open inline code
        state.inCode = true;
        state.speculativeMarks.push({
          type: 'code',
          deltaStart: i - offset,
          text: '',
          confirmed: false,
        });
        i++;
        continue;
      }
    }

    // ── Inline: bold ** ──
    if (ch === '*' && next === '*' && !state.inCode) {
      if (state.inBold) {
        state.inBold = false;
        const mark = state.speculativeMarks.find(
          (m) => m.type === 'bold' && !m.confirmed,
        );
        if (mark) {
          mark.confirmed = true;
          tokens.push({
            type: 'bold',
            content: mark.text,
            deltaStart: mark.deltaStart,
            deltaEnd: i - offset,
            speculative: false,
          });
        }
        i += 2;
        continue;
      } else {
        state.inBold = true;
        state.speculativeMarks.push({
          type: 'bold',
          deltaStart: i - offset,
          text: '',
          confirmed: false,
        });
        i += 2;
        continue;
      }
    }

    // ── Inline: italic * ──
    if (ch === '*' && !state.inBold && !state.inCode) {
      if (state.inItalic) {
        state.inItalic = false;
        const mark = state.speculativeMarks.find(
          (m) => m.type === 'italic' && !m.confirmed,
        );
        if (mark) {
          mark.confirmed = true;
          tokens.push({
            type: 'italic',
            content: mark.text,
            deltaStart: mark.deltaStart,
            deltaEnd: i - offset,
            speculative: false,
          });
        }
        i++;
        continue;
      } else {
        state.inItalic = true;
        state.speculativeMarks.push({
          type: 'italic',
          deltaStart: i - offset,
          text: '',
          confirmed: false,
        });
        i++;
        continue;
      }
    }

    // ── Inline: link [text](url) ──
    if (ch === '[' && !state.inCode && !state.inBold && !state.inItalic) {
      state.inLinkText = true;
      state.linkText = '';
      i++;
      continue;
    }

    if (state.inLinkText && ch === ']' && next === '(') {
      state.inLinkText = false;
      state.inLinkUrl = true;
      state.linkUrl = '';
      i += 2;
      continue;
    }

    if (state.inLinkUrl && ch === ')') {
      state.inLinkUrl = false;
      tokens.push({
        type: 'link',
        content: state.linkText,
        deltaStart: 0,
        deltaEnd: i - offset,
        speculative: false,
        metadata: { url: state.linkUrl },
      });
      state.linkText = '';
      state.linkUrl = '';
      i++;
      continue;
    }

    if (state.inLinkText) {
      state.linkText += ch;
      i++;
      continue;
    }

    if (state.inLinkUrl) {
      state.linkUrl += ch;
      i++;
      continue;
    }

    // ── Inline: strikethrough ~~ ──
    if (ch === '~' && next === '~' && !state.inCode) {
      i += 2; // Simplified — skip for now, can be extended
      continue;
    }

    // ── Newline ──
    if (ch === '\n') {
      tokens.push({
        type: 'newline',
        content: '\n',
        deltaStart: i - offset,
        deltaEnd: i + 1 - offset,
        speculative: false,
      });
      i++;
      continue;
    }

    // ── Regular text character — accumulate into speculative marks or emit ──
    if (state.inBold || state.inItalic || state.inCode) {
      // Append text to the open speculative mark
      const activeMarks = state.speculativeMarks.filter((m) => !m.confirmed);
      for (const m of activeMarks) {
        m.text += ch;
      }
    } else {
      // Plain text — emit as-is (will be batched with siblings)
      tokens.push({
        type: 'text',
        content: ch,
        deltaStart: i - offset,
        deltaEnd: i + 1 - offset,
        speculative: false,
      });
    }

    i++;
  }
}

// ───────────────────────────────────────────
// Helpers
// ───────────────────────────────────────────

/** Get unconfirmed speculative marks */
export function getUnconfirmedMarks(state: ParserState): SpeculativeMark[] {
  return state.speculativeMarks.filter((m) => !m.confirmed);
}

/** Check if parser has open context (incomplete tokens) */
export function hasOpenContext(state: ParserState): boolean {
  return (
    state.inCodeFence ||
    state.inBold ||
    state.inItalic ||
    state.inCode ||
    state.inLinkText ||
    state.inLinkUrl ||
    state.inTable ||
    state.pendingLine.length > 0
  );
}

/** Finalize — close all open speculative marks and return remaining tokens */
export function finalizeStream(state: ParserState): ParsedToken[] {
  const tokens: ParsedToken[] = [];

  // Confirm any open marks as-is (stream ended without closing delimiter)
  for (const mark of state.speculativeMarks) {
    if (!mark.confirmed && mark.text.length > 0) {
      tokens.push({
        type: mark.type,
        content: mark.text,
        deltaStart: mark.deltaStart,
        deltaEnd: mark.deltaStart + mark.text.length,
        speculative: false, // treat as confirmed at stream end
      });
    }
  }

  // Flush code buffer if in code fence
  if (state.inCodeFence && state.codeBuffer.length > 0) {
    tokens.push({
      type: 'code-block-content',
      content: state.codeBuffer,
      deltaStart: 0,
      deltaEnd: 0,
      speculative: false,
      metadata: { language: state.codeLanguage },
    });
  }

  // Flush blockquote
  if (state.inBlockquote && state.blockquoteBuffer.length > 0) {
    tokens.push({
      type: 'blockquote',
      content: state.blockquoteBuffer,
      deltaStart: 0,
      deltaEnd: 0,
      speculative: false,
    });
  }

  return tokens;
}
