/**
 * Streaming Text Module
 *
 * Provides streaming text rendering with:
 * - Delta-only incremental parsing with state continuation
 * - RAF-driven adaptive pacing (no setInterval)
 * - Batched TipTap transactions (one per frame, not per character)
 * - Speculative formatting via CSS decorations (no DOM churn)
 * - Global coordinator for single active editor per page
 */

// One-shot markdown → HTML (for preview mode only)
export { markdownToHtml } from './parser/markdown-to-html';

// Coordinator — global lock for edit/stream
export {
  StreamingCoordinatorProvider,
  useStreamingCoordinator,
  type BlockMode,
  type LockableMode,
} from './coordinator';

// Streaming engine — RAF loop, adaptive pacing, cue management
export {
  StreamingEngine,
  DEFAULT_CONFIG,
  getLowEndConfig,
  isLowEndDevice,
  resolveConfig,
  type StreamingConfig,
  type StreamController,
} from './engine/StreamingEngine';

// Incremental parser — delta-only with state continuation
export {
  createParserState,
  parseDelta,
  getUnconfirmedMarks,
  hasOpenContext,
  finalizeStream,
  type ParserState,
  type ParsedToken,
  type SpeculativeMark,
  type TokenType,
  type ParseResult,
} from './parser/IncrementalParser';

// Renderer — batched TipTap insertions + speculative decorations
export {
  TipTapRenderer,
  MarkTracker,
  batchInsertText,
  type TipTapRendererOptions,
} from './renderer/TipTapRenderer';

// Legacy handlers (kept for compatibility)
export {
  createTableState,
  processTableChunk,
  renderTableSkeleton,
  streamCellContent,
  batchUpdateCells,
  parseTableIncremental,
  isTableRow,
  isTableSeparator,
  type TableState,
} from './handlers/table-streaming';

export {
  createCodeBlockState,
  detectOpeningFence,
  detectClosingFence,
  processCodeChunk,
  streamCodeContent,
  tokenizeCodeContent,
  renderHighlightedCode,
  createCodeBlockShell,
  autoCloseFences,
  validateSyntax,
  getLanguageClass,
  type CodeBlockState,
  type CodeToken,
} from './handlers/code-streaming';
