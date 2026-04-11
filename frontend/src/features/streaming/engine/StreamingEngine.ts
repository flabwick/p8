/**
 * Streaming Engine — RAF-Driven Delta Processing
 *
 * Characters arrive via feed() and accumulate in a buffer.
 * A requestAnimationFrame loop consumes N characters per frame,
 * parses them incrementally, and hands tokens to the renderer.
 * Adaptive pacing adjusts chars-per-frame based on device performance.
 */

import type { ParsedToken, ParserState } from '../parser/IncrementalParser';
import { parseDelta } from '../parser/IncrementalParser';

// ───────────────────────────────────────────
// Config
// ───────────────────────────────────────────

export interface StreamingConfig {
  /** Initial characters to consume per RAF frame */
  charsPerFrame: number;
  /** Minimum chars/frame (low-end safeguard) */
  minCharsPerFrame: number;
  /** Maximum chars/frame (high-end cap) */
  maxCharsPerFrame: number;
  /** Frames to average for performance measurement */
  perfWindow: number;
  /** Threshold ms above which we reduce pacing */
  slowFrameThreshold: number;
  /** Threshold ms below which we increase pacing */
  fastFrameThreshold: number;
  /** Minimum ms between frames (low-end device guard) */
  minFrameInterval: number;
  /** Callback on stream complete */
  onComplete?: () => void;
  /** Callback when tokens are produced (per frame) */
  onTokens?: (tokens: ParsedToken[], raw: string) => void;
  /** Callback when raw characters are consumed (for progress) */
  onProgress?: (consumed: number, total: number) => void;
}

export const DEFAULT_CONFIG: StreamingConfig = {
  charsPerFrame: 6,
  minCharsPerFrame: 1,
  maxCharsPerFrame: 20,
  perfWindow: 16,
  slowFrameThreshold: 20,
  fastFrameThreshold: 14,
  minFrameInterval: 0,
};

/** Optimized config for low-end devices */
export function getLowEndConfig(): StreamingConfig {
  return {
    charsPerFrame: 2,
    minCharsPerFrame: 1,
    maxCharsPerFrame: 4,
    perfWindow: 16,
    slowFrameThreshold: 25,
    fastFrameThreshold: 14,
    minFrameInterval: 8,
  };
}

export function isLowEndDevice(): boolean {
  if (typeof navigator !== 'undefined' && navigator.hardwareConcurrency) {
    return navigator.hardwareConcurrency <= 2;
  }
  return false;
}

export function resolveConfig(base: StreamingConfig): StreamingConfig {
  if (isLowEndDevice()) {
    return { ...base, ...getLowEndConfig() };
  }
  return base;
}

// ───────────────────────────────────────────
// Engine
// ───────────────────────────────────────────

export interface StreamController {
  /** Feed a chunk of markdown text */
  feed: (chunk: string) => void;
  /** Signal that the stream is complete */
  complete: () => void;
  /** Cancel the stream immediately */
  cancel: () => void;
  /** Whether the engine is currently running */
  isActive: () => boolean;
  /** Total characters fed into the stream so far */
  getTotalChars: () => number;
  /** Total characters processed (committed to editor) */
  getCommittedChars: () => number;
}

export class StreamingEngine {
  private buffer = '';
  private totalChars = 0;
  private committedChars = 0;
  private running = false;
  private completed = false;
  private rafId: number | null = null;
  private lastFrameTime = 0;
  private frameTimes: number[] = [];
  private config: StreamingConfig;
  private parserState: ParserState;
  private onTokens: StreamingConfig['onTokens'];
  private onProgress: StreamingConfig['onProgress'];
  private onComplete: StreamingConfig['onComplete'];

  constructor(
    parserState: ParserState,
    config: StreamingConfig = DEFAULT_CONFIG,
    callbacks: {
      onTokens?: (tokens: ParsedToken[], raw: string) => void;
      onProgress?: (consumed: number, total: number) => void;
      onComplete?: () => void;
    } = {},
  ) {
    this.parserState = parserState;
    this.config = resolveConfig(config);
    this.onTokens = callbacks.onTokens;
    this.onProgress = callbacks.onProgress;
    this.onComplete = callbacks.onComplete;
  }

  // ── Public API ──

  getController(): StreamController {
    return {
      feed: (chunk: string) => this.feed(chunk),
      complete: () => this.complete(),
      cancel: () => this.cancel(),
      isActive: () => this.running,
      getTotalChars: () => this.totalChars,
      getCommittedChars: () => this.committedChars,
    };
  }

  /** Start the RAF loop */
  start(): void {
    if (this.running) return;
    this.running = true;
    this.lastFrameTime = performance.now();
    this.rafId = requestAnimationFrame(this.tick);
  }

  /** Stop the loop (does not finalize) */
  stop(): void {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  // ── Stream input ──

  feed(chunk: string): void {
    if (this.completed) return;
    this.buffer += chunk;
    this.totalChars += chunk.length;
    // Start the loop if not already running
    if (!this.running) {
      this.start();
    }
  }

  complete(): void {
    if (this.completed) return;
    this.completed = true;
    // Let the loop finish consuming the buffer, then it will stop
  }

  cancel(): void {
    this.completed = true;
    this.running = false;
    this.buffer = '';
    this.stop();
  }

  // ── RAF tick ──

  private tick = (timestamp: number): void => {
    if (!this.running) return;

    // Performance tracking
    const delta = timestamp - this.lastFrameTime;
    this.lastFrameTime = timestamp;

    this.frameTimes.push(delta);
    if (this.frameTimes.length > this.config.perfWindow) {
      this.frameTimes.shift();
    }

    // Enforce minimum frame interval for low-end devices
    if (delta < this.config.minFrameInterval) {
      this.rafId = requestAnimationFrame(this.tick);
      return;
    }

    // Adaptive pacing
    this.adaptPacing();

    // Nothing to consume
    if (this.buffer.length === 0) {
      if (this.completed) {
        // Stream is done
        this.running = false;
        this.rafId = null;
        this.onComplete?.();
        return;
      }
      // Buffer empty but stream still active — wait for more data
      this.rafId = requestAnimationFrame(this.tick);
      return;
    }

    // Take N characters from the buffer
    const take = this.computeCharsThisFrame();
    const raw = this.buffer.substring(0, take);
    this.buffer = this.buffer.substring(take);

    // Parse the delta
    const result = parseDelta(raw, this.parserState);
    this.parserState = result.state;
    this.committedChars += take;

    // Fire callback with tokens
    if (result.tokens.length > 0) {
      this.onTokens?.(result.tokens, raw);
    }

    // Progress
    this.onProgress?.(this.committedChars, this.totalChars);

    // Schedule next frame
    this.rafId = requestAnimationFrame(this.tick);
  };

  // ── Adaptive pacing ──

  private adaptPacing(): void {
    if (this.frameTimes.length === 0) return;
    const avg =
      this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length;

    if (avg > this.config.slowFrameThreshold) {
      this.config.charsPerFrame = Math.max(
        this.config.minCharsPerFrame,
        this.config.charsPerFrame - 1,
      );
    } else if (avg < this.config.fastFrameThreshold) {
      this.config.charsPerFrame = Math.min(
        this.config.maxCharsPerFrame,
        this.config.charsPerFrame + 1,
      );
    }
  }

  private computeCharsThisFrame(): number {
    return Math.min(this.config.charsPerFrame, this.buffer.length);
  }

  // ── Getters ──

  getParserState(): ParserState {
    return this.parserState;
  }

  getBufferLength(): number {
    return this.buffer.length;
  }

  isCompleted(): boolean {
    return this.completed;
  }
}
