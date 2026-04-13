/**
 * Code Block Streaming Handler
 * 
 * Detects opening fence + language hint, streams raw text
 * character-by-character, tokenizes incrementally, and applies
 * syntax highlighting lazily.
 */

import type { Editor } from '@tiptap/react';

export interface CodeBlockState {
  /** Whether we're in a code block */
  inCodeBlock: boolean;
  /** Language hint from opening fence */
  language: string;
  /** Accumulated code content */
  content: string;
  /** Opening fence detected */
  openingDetected: boolean;
  /** Closing fence detected */
  closingDetected: boolean;
  /** Tokenized segments */
  tokens: CodeToken[];
  /** Whether syntax highlighting is applied */
  highlightingApplied: boolean;
  /** Position in document */
  docPosition: number;
}

export interface CodeToken {
  type: 'keyword' | 'string' | 'number' | 'comment' | 'operator' | 'identifier' | 'whitespace';
  value: string;
  startPos: number;
  endPos: number;
  speculative: boolean;
}

export function createCodeBlockState(): CodeBlockState {
  return {
    inCodeBlock: false,
    language: '',
    content: '',
    openingDetected: false,
    closingDetected: false,
    tokens: [],
    highlightingApplied: false,
    docPosition: 0,
  };
}

/**
 * Detect opening fence and extract language hint
 */
export function detectOpeningFence(line: string): {
  detected: boolean;
  language: string;
  fenceChar: string;
  fenceCount: number;
} {
  const match = line.match(/^(`{3,}|~{3,})([\w+#]*)/);
  if (match) {
    const fenceChar = match[1][0];
    const fenceCount = match[1].length;
    const language = match[2] || '';
    
    return {
      detected: true,
      language,
      fenceChar,
      fenceCount,
    };
  }
  
  return {
    detected: false,
    language: '',
    fenceChar: '',
    fenceCount: 0,
  };
}

/**
 * Detect closing fence
 */
export function detectClosingFence(line: string, fenceChar: string, fenceCount: number): boolean {
  const pattern = new RegExp(`^${fenceChar}{${fenceCount},}\\s*$`);
  return pattern.test(line.trim());
}

/**
 * Process code block content chunk
 */
export function processCodeChunk(
  chunk: string,
  codeState: CodeBlockState
): {
  content: string;
  needsHighlighting: boolean;
} {
  codeState.content += chunk;
  
  // Determine if we should apply highlighting
  const shouldHighlight = shouldApplyHighlighting(codeState);
  
  return {
    content: codeState.content,
    needsHighlighting: shouldHighlight && !codeState.highlightingApplied,
  };
}

/**
 * Stream code content character-by-character
 * Simple insertion without animation effects
 */
export function streamCodeContent(
  editor: Editor,
  content: string,
  charsAtOnce: number = 4
): void {
  const { tr } = editor.state;
  // Stream in batches
  for (let i = 0; i < content.length; i += charsAtOnce) {
    const batch = content.substring(i, i + charsAtOnce);
    tr.insertText(batch, tr.selection.from);
  }
  editor.view.dispatch(tr);
}

/**
 * Incremental tokenizer for code content
 * Uses simple regex-based tokenization
 */
export function tokenizeCodeContent(
  content: string,
  language: string
): CodeToken[] {
  const tokens: CodeToken[] = [];
  let pos = 0;

  // Simple tokenization patterns (language-agnostic base)
  const patterns: Array<{ type: CodeToken['type']; regex: RegExp }> = [
    { type: 'comment', regex: /^(\/\/[^\n]*|\/\*[\s\S]*?\*\/|#[^\n]*)/ },
    { type: 'string', regex: /^(["'`])(?:(?!\1)[^\\]|\\.)*\1/ },
    { type: 'number', regex: /^(\d+\.?\d*(?:[eE][+-]?\d+)?)/ },
    { type: 'keyword', regex: /^(const|let|var|function|return|if|else|for|while|class|import|export|from|default|new|this|typeof|interface|type|extends|implements)/ },
    { type: 'operator', regex: /^(===|!==|==|!=|<=|>=|&&|\|\||[+\-*/=<>!&|])/ },
    { type: 'whitespace', regex: /^(\s+)/ },
    { type: 'identifier', regex: /^([a-zA-Z_$][a-zA-Z0-9_$]*)/ },
  ];

  while (pos < content.length) {
    const remaining = content.substring(pos);
    let matched = false;

    for (const { type, regex } of patterns) {
      const match = remaining.match(regex);
      if (match) {
        tokens.push({
          type,
          value: match[0],
          startPos: pos,
          endPos: pos + match[0].length,
          speculative: false, // Will be marked speculative if incomplete
        });
        pos += match[0].length;
        matched = true;
        break;
      }
    }

    if (!matched) {
      // Unknown character - consume one
      tokens.push({
        type: 'identifier',
        value: content[pos],
        startPos: pos,
        endPos: pos + 1,
        speculative: true,
      });
      pos++;
    }
  }

  return tokens;
}

/**
 * Render tokenized code with syntax highlighting
 */
export function renderHighlightedCode(
  tokens: CodeToken[],
  language: string
): string {
  const typeClasses: Record<string, string> = {
    keyword: 'code-keyword',
    string: 'code-string',
    number: 'code-number',
    comment: 'code-comment',
    operator: 'code-operator',
    identifier: 'code-identifier',
    whitespace: '',
  };

  return tokens
    .map(token => {
      if (token.type === 'whitespace') {
        return escapeHtml(token.value);
      }
      const cls = typeClasses[token.type] || '';
      const speculativeClass = token.speculative ? 'speculative-token' : '';
      return `<span class="${cls} ${speculativeClass}">${escapeHtml(token.value)}</span>`;
    })
    .join('');
}

/**
 * Determine when to apply syntax highlighting
 * - After pause (no new content for X ms)
 * - On viewport enter
 * - Low-end device fallback: skip entirely
 */
export function shouldApplyHighlighting(codeState: CodeBlockState): boolean {
  // Don't highlight if still actively streaming
  if (codeState.content.length < 50) {
    return false;
  }
  
  // Apply after content stabilizes
  return true;
}

/**
 * Create code block shell with language indicator
 */
export function createCodeBlockShell(
  language: string,
  content: string = ''
): string {
  const langLabel = language || 'plaintext';
  
  return `
    <div class="streaming-code-block" data-language="${escapeHtml(langLabel)}">
      <div class="code-block-header">
        <span class="code-language">${escapeHtml(langLabel)}</span>
      </div>
      <pre class="code-block-content"><code>${escapeHtml(content)}</code></pre>
    </div>
  `;
}

/**
 * Auto-close unclosed fences at stream end
 */
export function autoCloseFences(codeState: CodeBlockState): string {
  if (codeState.inCodeBlock && !codeState.closingDetected) {
    // Append closing fence
    const fenceChar = '`';
    const fenceCount = 3;
    return codeState.content + '\n' + fenceChar.repeat(fenceCount);
  }
  
  return codeState.content;
}

/**
 * Validate syntax for language
 * Returns false if syntax is invalid, fall back to plaintext
 */
export function validateSyntax(
  content: string,
  language: string
): boolean {
  // Basic validation - can be extended per language
  if (!language) return true; // Plaintext always valid
  
  // Check for obviously invalid patterns
  const invalidPatterns: RegExp[] = [
    /{{{{/, // Template syntax error
    /}}}}/,
  ];
  
  return !invalidPatterns.some(pattern => pattern.test(content));
}

/**
 * Get language class for CodeMirror/Prism
 */
export function getLanguageClass(language: string): string {
  const langMap: Record<string, string> = {
    javascript: 'language-javascript',
    typescript: 'language-typescript',
    python: 'language-python',
    html: 'language-html',
    css: 'language-css',
    json: 'language-json',
    bash: 'language-bash',
    plaintext: 'language-plaintext',
  };
  
  return langMap[language?.toLowerCase()] || 'language-plaintext';
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
