/**
 * Incremental Markdown Parser for Streaming
 * 
 * State machine-based parser that handles mid-token boundaries
 * by buffering incomplete tokens and gracefully degrading
 * when markdown is incomplete.
 */

export interface ParserState {
  // Buffer for incomplete tokens
  buffer: string;
  // Current parsing context
  inCodeFence: boolean;
  codeFenceChar: string;
  codeFenceCount: number;
  codeLanguage: string;
  inTable: boolean;
  tableRows: string[][];
  tableHeaderIndex: number;
  // Inline formatting state
  inBold: boolean;
  inItalic: boolean;
  inLink: boolean;
  inLinkText: boolean;
  inCode: boolean;
  // Speculative marks (opened but not closed)
  speculativeMarks: SpeculativeMark[];
}

export interface SpeculativeMark {
  type: 'bold' | 'italic' | 'code' | 'link' | 'strikethrough';
  startPos: number;
  text: string;
  confirmed: boolean;
}

export interface ParsedToken {
  type: 'text' | 'bold' | 'italic' | 'code' | 'link' | 'strikethrough' | 'newline' | 'heading' | 'table' | 'code-block';
  content: string;
  startPos: number;
  endPos: number;
  speculative: boolean;
  metadata?: Record<string, any>;
}

export interface ParseResult {
  tokens: ParsedToken[];
  state: ParserState;
  confirmedLength: number;
  speculativeLength: number;
}

const INITIAL_STATE: ParserState = {
  buffer: '',
  inCodeFence: false,
  codeFenceChar: '',
  codeFenceCount: 0,
  codeLanguage: '',
  inTable: false,
  tableRows: [],
  tableHeaderIndex: -1,
  inBold: false,
  inItalic: false,
  inLink: false,
  inLinkText: false,
  inCode: false,
  speculativeMarks: [],
};

export function createInitialState(): ParserState {
  return { ...INITIAL_STATE, buffer: '', speculativeMarks: [] };
}

/**
 * Parse an incoming markdown chunk incrementally.
 * Adds to the buffer and extracts complete tokens.
 * Handles mid-token boundaries gracefully.
 */
export function parseIncremental(
  chunk: string,
  prevState: ParserState
): ParseResult {
  const state = { ...prevState, buffer: prevState.buffer + chunk };
  const tokens: ParsedToken[] = [];
  
  let i = 0;
  const len = state.buffer.length;
  let confirmedLength = 0;

  // If we're in a code fence, consume until closing fence
  if (state.inCodeFence) {
    const result = parseCodeFenceContent(state.buffer, state);
    tokens.push(...result.tokens);
    state.buffer = result.remaining;
    confirmedLength = result.confirmedLength;
    return {
      tokens,
      state,
      confirmedLength,
      speculativeLength: state.buffer.length,
    };
  }

  // If we're in a table, parse table rows
  if (state.inTable) {
    const result = parseTableContent(state.buffer, state);
    tokens.push(...result.tokens);
    state.buffer = result.remaining;
    confirmedLength = result.confirmedLength;
    return {
      tokens,
      state,
      confirmedLength,
      speculativeLength: state.buffer.length,
    };
  }

  // Main parsing loop for regular markdown
  while (i < len) {
    const char = state.buffer[i];
    const nextChar = state.buffer[i + 1] || '';

    // Check for code fence start
    if (char === '`' && !state.inCode && !state.inBold && !state.inItalic && !state.inLink) {
      if (nextChar === '`' && state.buffer[i + 2] === '`') {
        // Opening fence - check if we have language
        const lineEnd = state.buffer.indexOf('\n', i + 3);
        if (lineEnd === -1) {
          // Incomplete line, buffer
          break;
        }
        const lang = state.buffer.substring(i + 3, lineEnd).trim();
        state.inCodeFence = true;
        state.codeFenceChar = '`';
        state.codeFenceCount = 3;
        state.codeLanguage = lang;
        state.buffer = state.buffer.substring(lineEnd + 1);
        
        tokens.push({
          type: 'code-block',
          content: '',
          startPos: i,
          endPos: lineEnd,
          speculative: false,
          metadata: { language: lang, opening: true },
        });
        break; // Switch to code fence mode
      } else if (!state.inBold && !state.inItalic) {
        // Inline code
        state.inCode = true;
        const codeStart = i;
        const result = parseInlineCode(state.buffer.substring(i + 1));
        if (result.complete) {
          tokens.push({
            type: 'code',
            content: result.content,
            startPos: codeStart,
            endPos: codeStart + result.consumed + 2,
            speculative: false,
          });
          i = codeStart + result.consumed + 2;
          state.inCode = false;
          continue;
        } else {
          // Incomplete inline code - speculative
          tokens.push({
            type: 'code',
            content: state.buffer.substring(i + 1),
            startPos: codeStart,
            endPos: len,
            speculative: true,
          });
          state.buffer = '';
          break;
        }
      }
    }

    // Bold marker (**)
    if (char === '*' && nextChar === '*' && !state.inCode) {
      if (state.inBold) {
        // Closing bold
        state.inBold = false;
        const mark = state.speculativeMarks.pop();
        if (mark) {
          mark.confirmed = true;
          tokens.push({
            type: 'bold',
            content: mark.text,
            startPos: mark.startPos,
            endPos: i + 2,
            speculative: false,
          });
        }
        i += 2;
        continue;
      } else {
        // Opening bold - speculative until closed
        state.inBold = true;
        state.speculativeMarks.push({
          type: 'bold',
          startPos: i,
          text: '',
          confirmed: false,
        });
        i += 2;
        continue;
      }
    }

    // Italic marker (*)
    if (char === '*' && !state.inBold && !state.inCode) {
      if (state.inItalic) {
        // Closing italic
        state.inItalic = false;
        const mark = state.speculativeMarks.pop();
        if (mark) {
          mark.confirmed = true;
          tokens.push({
            type: 'italic',
            content: mark.text,
            startPos: mark.startPos,
            endPos: i + 1,
            speculative: false,
          });
        }
        i += 1;
        continue;
      } else {
        // Opening italic - speculative
        state.inItalic = true;
        state.speculativeMarks.push({
          type: 'italic',
          startPos: i,
          text: '',
          confirmed: false,
        });
        i += 1;
        continue;
      }
    }

    // Link syntax [text](url)
    if (char === '[' && !state.inCode && !state.inBold && !state.inItalic) {
      state.inLinkText = true;
      const linkStart = i;
      const result = parseLink(state.buffer.substring(i));
      if (result.complete) {
        tokens.push({
          type: 'link',
          content: result.text,
          startPos: linkStart,
          endPos: linkStart + result.consumed,
          speculative: false,
          metadata: { url: result.url },
        });
        i = linkStart + result.consumed;
        state.inLinkText = false;
        continue;
      } else {
        // Incomplete link - speculative
        tokens.push({
          type: 'text',
          content: state.buffer.substring(i),
          startPos: i,
          endPos: len,
          speculative: true,
        });
        state.buffer = '';
        break;
      }
    }

    // Strikethrough marker (~~)
    if (char === '~' && nextChar === '~' && !state.inCode) {
      i += 2;
      continue;
    }

    // Newline
    if (char === '\n') {
      tokens.push({
        type: 'newline',
        content: '\n',
        startPos: i,
        endPos: i + 1,
        speculative: false,
      });
      i += 1;
      confirmedLength = i;
      continue;
    }

    // Regular text character
    i++;
  }

  // Extract remaining text as speculative
  if (i < len) {
    const remainingText = state.buffer.substring(i);
    // Check if we have any open speculative marks
    const hasOpenMarks = state.speculativeMarks.length > 0 || 
                        state.inBold || state.inItalic || state.inLinkText;
    
    if (hasOpenMarks) {
      // Update the last speculative mark with accumulated text
      if (state.speculativeMarks.length > 0) {
        const lastMark = state.speculativeMarks[state.speculativeMarks.length - 1];
        lastMark.text += remainingText;
      }
      state.buffer = '';
    } else {
      tokens.push({
        type: 'text',
        content: remainingText,
        startPos: i,
        endPos: len,
        speculative: false,
      });
      state.buffer = '';
      confirmedLength = len;
    }
  }

  return {
    tokens,
    state,
    confirmedLength,
    speculativeLength: state.buffer.length + 
      state.speculativeMarks.reduce((sum, m) => sum + m.text.length, 0),
  };
}

/**
 * Parse inline code content
 */
function parseInlineCode(text: string): { complete: boolean; content: string; consumed: number } {
  const endIdx = text.indexOf('`');
  if (endIdx === -1) {
    return { complete: false, content: text, consumed: text.length };
  }
  return { complete: true, content: text.substring(0, endIdx), consumed: endIdx };
}

/**
 * Parse link syntax [text](url)
 */
function parseLink(text: string): { complete: boolean; text: string; url: string; consumed: number } {
  if (!text.startsWith('[')) {
    return { complete: false, text: '', url: '', consumed: 0 };
  }

  const closeBracket = text.indexOf(']');
  if (closeBracket === -1) {
    return { complete: false, text: text.substring(1), url: '', consumed: text.length };
  }

  const linkText = text.substring(1, closeBracket);
  
  if (text[closeBracket + 1] !== '(') {
    return { complete: false, text: linkText, url: '', consumed: closeBracket + 1 };
  }

  const closeParen = text.indexOf(')', closeBracket + 2);
  if (closeParen === -1) {
    return { complete: false, text: linkText, url: text.substring(closeBracket + 2), consumed: text.length };
  }

  const url = text.substring(closeBracket + 2, closeParen);
  return { 
    complete: true, 
    text: linkText, 
    url, 
    consumed: closeParen + 1 
  };
}

/**
 * Parse code fence content until closing fence
 */
function parseCodeFenceContent(
  text: string,
  state: ParserState
): { tokens: ParsedToken[]; remaining: string; confirmedLength: number } {
  const tokens: ParsedToken[] = [];
  
  // Look for closing fence
  const fencePattern = new RegExp(`^${state.codeFenceChar}{3,}\\s*$`, 'm');
  const match = text.match(fencePattern);
  
  if (match) {
    const codeContent = text.substring(0, match.index);
    tokens.push({
      type: 'code-block',
      content: codeContent,
      startPos: 0,
      endPos: match.index! + match[0].length,
      speculative: false,
      metadata: { language: state.codeLanguage },
    });
    
    state.inCodeFence = false;
    state.codeLanguage = '';
    
    return {
      tokens,
      remaining: text.substring(match.index! + match[0].length),
      confirmedLength: match.index! + match[0].length,
    };
  }
  
  // No closing fence yet - all content is speculative
  tokens.push({
    type: 'code-block',
    content: text,
    startPos: 0,
    endPos: text.length,
    speculative: true,
    metadata: { language: state.codeLanguage },
  });
  
  return {
    tokens,
    remaining: '',
    confirmedLength: 0,
  };
}

/**
 * Parse table content incrementally
 */
function parseTableContent(
  text: string,
  state: ParserState
): { tokens: ParsedToken[]; remaining: string; confirmedLength: number } {
  const tokens: ParsedToken[] = [];
  const lines = text.split('\n');
  let confirmedLength = 0;
  let processedLength = 0;

  for (const line of lines) {
    processedLength += line.length + 1; // +1 for newline
    
    // Check for table row
    if (/^\|(.+)\|$/.test(line.trim())) {
      const cells = line.trim().split('|').slice(1, -1).map(c => c.trim());
      state.tableRows.push(cells);
      
      // Check if this is a complete row (has matching columns)
      if (state.tableHeaderIndex >= 0 && state.tableRows.length > 0) {
        const expectedCols = state.tableRows[state.tableHeaderIndex].length;
        if (cells.length === expectedCols) {
          confirmedLength = processedLength;
          tokens.push({
            type: 'table',
            content: line,
            startPos: processedLength - line.length - 1,
            endPos: processedLength,
            speculative: false,
            metadata: { row: state.tableRows.length - 1, cells },
          });
        } else {
          // Incomplete row - speculative
          tokens.push({
            type: 'table',
            content: line,
            startPos: processedLength - line.length - 1,
            endPos: processedLength,
            speculative: true,
            metadata: { row: state.tableRows.length - 1, cells },
          });
        }
      }
    } else if (/^[\s\-:|]+$/.test(line.trim()) && line.includes('-')) {
      // Table separator row
      state.tableHeaderIndex = state.tableRows.length - 1;
      confirmedLength = processedLength;
    } else {
      // End of table
      state.inTable = false;
      state.tableRows = [];
      state.tableHeaderIndex = -1;
      state.buffer = text.substring(processedLength - line.length - 1);
      return {
        tokens,
        remaining: state.buffer,
        confirmedLength,
      };
    }
  }

  return {
    tokens,
    remaining: '',
    confirmedLength,
  };
}

/**
 * Get speculative marks for decoration
 */
export function getSpeculativeMarks(state: ParserState): SpeculativeMark[] {
  return state.speculativeMarks.filter(m => !m.confirmed);
}

/**
 * Check if parser has incomplete/in-flight tokens
 */
export function hasIncompleteTokens(state: ParserState): boolean {
  return state.inCodeFence || 
         state.inBold || 
         state.inItalic || 
         state.inLinkText ||
         state.inTable ||
         state.buffer.length > 0;
}
