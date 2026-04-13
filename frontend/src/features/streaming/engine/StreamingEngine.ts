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
  /** Enable chunk-rate adaptive pacing */
  enableChunkRateAdaptation?: boolean;
  /** Window size for measuring chunk arrival rate (in ms) */
  chunkRateWindow?: number;
}

export const DEFAULT_CONFIG: StreamingConfig = {
  charsPerFrame: 6,
  minCharsPerFrame: 1,
  maxCharsPerFrame: 20,
  perfWindow: 16,
  slowFrameThreshold: 20,
  fastFrameThreshold: 14,
  minFrameInterval: 0,
  enableChunkRateAdaptation: true,
  chunkRateWindow: 500,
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
  /** Get current chars per frame */
  getCharsPerFrame: () => number;
  /** Set chars per frame */
  setCharsPerFrame: (value: number) => void;
  /** Get adaptive state for display */
  getAdaptiveState: () => { charsPerFrame: number; bufferLength: number; chunkRate: number };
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

  // Chunk arrival rate tracking
  private chunkArrivalTimes: Array<{ time: number; chars: number }> = [];
  private baseCharsPerFrame: number;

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
    this.baseCharsPerFrame = this.config.charsPerFrame;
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
      getCharsPerFrame: () => this.getCharsPerFrame(),
      setCharsPerFrame: (value: number) => this.setCharsPerFrame(value),
      getAdaptiveState: () => this.getAdaptiveState(),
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

    // Track chunk arrival for adaptive pacing
    if (this.config.enableChunkRateAdaptation) {
      const now = performance.now();
      this.chunkArrivalTimes.push({ time: now, chars: chunk.length });

      // Remove old entries outside the window
      const windowSize = this.config.chunkRateWindow || 500;
      const cutoff = now - windowSize;
      this.chunkArrivalTimes = this.chunkArrivalTimes.filter(entry => entry.time >= cutoff);
    }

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

    // Frame performance-based adaptation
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

    // Chunk arrival rate-based adaptation
    if (this.config.enableChunkRateAdaptation) {
      this.adaptToChunkRate();
    }
  }

  /**
   * Adapt chars per frame based on chunk arrival rate.
   * If chunks are arriving fast, increase chars/frame to keep up.
   * If chunks are arriving slowly, decrease chars/frame to avoid buffer bloat.
   */
  private adaptToChunkRate(): void {
    if (this.chunkArrivalTimes.length < 2) return;

    const now = performance.now();
    const windowSize = this.config.chunkRateWindow || 500;
    const cutoff = now - windowSize;

    // Filter to recent chunks
    const recentChunks = this.chunkArrivalTimes.filter(e => e.time >= cutoff);
    if (recentChunks.length < 2) return;

    // Calculate chunk arrival rate (chars per second)
    const timeSpan = recentChunks[recentChunks.length - 1].time - recentChunks[0].time;
    if (timeSpan < 50) return; // Need at least 50ms of data

    const totalCharsInWindow = recentChunks.reduce((sum, e) => sum + e.chars, 0);
    const charsPerSecond = (totalCharsInWindow / timeSpan) * 1000;

    // Target: consume chars at roughly the same rate they arrive
    // At 60fps, we get ~60 frames per second
    // So chars/frame should be charsPerSecond / 60
    const targetCharsPerFrame = Math.max(
      this.config.minCharsPerFrame,
      Math.min(
        this.config.maxCharsPerFrame,
        Math.round(charsPerSecond / 60)
      )
    );

    // Smoothly adjust toward target (avoid abrupt changes)
    const currentCharsPerFrame = this.config.charsPerFrame;
    const diff = targetCharsPerFrame - currentCharsPerFrame;

    if (Math.abs(diff) > 0) {
      // Move 20% of the way toward target per frame for smoothness
      const adjustment = Math.sign(diff) * Math.max(1, Math.round(Math.abs(diff) * 0.2));
      this.config.charsPerFrame = Math.max(
        this.config.minCharsPerFrame,
        Math.min(
          this.config.maxCharsPerFrame,
          currentCharsPerFrame + adjustment
        )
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

  /** Get current chars per frame setting */
  getCharsPerFrame(): number {
    return this.config.charsPerFrame;
  }

  /** Manually set chars per frame (for demo controls) */
  setCharsPerFrame(value: number): void {
    this.config.charsPerFrame = Math.max(
      this.config.minCharsPerFrame,
      Math.min(this.config.maxCharsPerFrame, value)
    );
    this.baseCharsPerFrame = this.config.charsPerFrame;
  }

  /** Get adaptive pacing state for display */
  getAdaptiveState(): { charsPerFrame: number; bufferLength: number; chunkRate: number } {
    const recentChunks = this.chunkArrivalTimes.filter(e => {
      const windowSize = this.config.chunkRateWindow || 500;
      return e.time >= performance.now() - windowSize;
    });

    let chunkRate = 0;
    if (recentChunks.length >= 2) {
      const timeSpan = recentChunks[recentChunks.length - 1].time - recentChunks[0].time;
      if (timeSpan > 0) {
        const totalChars = recentChunks.reduce((sum, e) => sum + e.chars, 0);
        chunkRate = (totalChars / timeSpan) * 1000; // chars per second
      }
    }

    return {
      charsPerFrame: this.config.charsPerFrame,
      bufferLength: this.buffer.length,
      chunkRate,
    };
  }
}
