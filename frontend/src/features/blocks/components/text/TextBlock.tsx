'use client';

import { useCallback, useState, useEffect, useRef } from 'react';
import { TextBlock } from '@/contracts/blocks/text';
import { BlockState } from '@/contracts/block';
import { TextBlockPreview } from './TextBlockPreview';
import { TextBlockEdit } from './TextBlockEdit';
import { TextBlockStream } from './TextBlockStream';
import { useStreamingCoordinator, type LockableMode } from '@/features/streaming/coordinator';

// ═══════════════════════════════════════════
// Main Orchestrator Component
// ═══════════════════════════════════════════

interface TextBlockProps {
  block: TextBlock;
  onUpdate: (payload: Partial<TextBlock['payload']>) => void;
  onStateToggle?: (state: BlockState) => void;
  /** External trigger: when true, block enters streaming mode. Auto-resets to false on complete. */
  streaming?: boolean;
  /** Called when streaming completes with the final HTML content. */
  onStreamingComplete?: () => void;
  /** Reorder functionality */
  onReorderClick?: () => void;
}

type InternalMode = 'preview' | 'edit' | 'streaming';

/**
 * TextBlock orchestrator — two user-facing states plus one external lifecycle:
 *
 *   preview ←→ edit     (user toggles via Edit/Done buttons)
 *   streaming → preview  (externally triggered, auto-transitions on complete)
 *
 * Global invariant: at most ONE block page-wide can be in
 * edit or streaming. All others are forced to preview.
 */
export function TextBlockComponent({
  block,
  onUpdate,
  streaming = false,
  onStreamingComplete,
  onReorderClick,
}: TextBlockProps) {
  const blockId = block.id;
  const content = block.payload.content || '';

  const [mode, setMode] = useState<InternalMode>('preview');
  const modeRef = useRef(mode);
  modeRef.current = mode;

  const coordinator = useStreamingCoordinator();

  // ── External streaming trigger ──
  useEffect(() => {
    if (streaming && modeRef.current === 'preview') {
      const granted = coordinator.acquire(blockId, 'stream');
      if (granted) {
        setMode('streaming');
      }
      // If denied (another block holds lock), silently ignore
    }
  }, [streaming, blockId, coordinator]);

  // ── Coordinator lock management ──
  useEffect(() => {
    const currentMode = modeRef.current;
    if (currentMode === 'edit') {
      coordinator.acquire(blockId, 'edit');
    } else if (currentMode === 'streaming') {
      coordinator.acquire(blockId, 'stream');
    } else {
      coordinator.release(blockId);
    }
  }, [mode, blockId, coordinator]);

  // Listen for revocations
  useEffect(() => {
    const unsub = coordinator.subscribe((state) => {
      const m = modeRef.current;
      if (state.activeBlockId !== blockId && (m === 'edit' || m === 'streaming')) {
        setMode('preview');
      }
    });
    return unsub;
  }, [blockId, coordinator]);

  // ── Mode transitions ──

  const requestEdit = useCallback(() => {
    setMode('edit');
  }, []);

  const handleDoubleClick = useCallback(() => {
    if (modeRef.current === 'preview') {
      setMode('edit');
    }
  }, []);

  const requestPreview = useCallback(() => {
    setMode('preview');
  }, []);

  const handleContentChange = useCallback(
    (html: string) => {
      onUpdate({ content: html });
    },
    [onUpdate],
  );

  const handleBlockReorderClick = useCallback(() => {
    onReorderClick?.();
  }, [onReorderClick]);

  const handleStreamComplete = useCallback(
    (html: string) => {
      // Stream already parsed to HTML — just save and transition
      onUpdate({ content: html });
      setMode('preview');
      onStreamingComplete?.();
    },
    [onUpdate, onStreamingComplete],
  );

  // ── Render ──

  return (
    <div className="text-block-root">
      {mode === 'preview' && (
        <div className="relative group">
          <TextBlockPreview content={content} onReorderClick={onReorderClick} onDoubleClick={handleDoubleClick} />
          {/* Hover: only Edit button */}
          <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity z-10">
            <button
              type="button"
              onClick={requestEdit}
              className="px-2 py-1 text-xs font-medium rounded-sm bg-surface-raised border-2 border-ink hover:bg-state-hover transition-colors shadow-sm"
              title="Edit"
            >
              Edit
            </button>
          </div>
        </div>
      )}

      {mode === 'edit' && (
        <div className="relative">
          <div className="flex items-center justify-between mb-2 px-1">
            <div className="flex items-center gap-2 px-2 py-1 rounded-sm bg-primary/10 border border-primary/30">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              <span className="text-xs text-primary">Editing</span>
            </div>
            <button
              type="button"
              onClick={requestPreview}
              className="px-2 py-1 text-xs font-medium rounded-sm bg-surface-raised border-2 border-ink hover:bg-state-hover transition-colors"
            >
              Done
            </button>
          </div>
          <TextBlockEdit content={content} onChange={handleContentChange} onReorderClick={onReorderClick} />
        </div>
      )}

      {mode === 'streaming' && (
        <div className="relative">
          <div className="flex items-center justify-between mb-2 px-1">
            <div className="flex items-center gap-2 px-2 py-1 rounded-sm bg-amber-500/10 border border-amber-500/30">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
              <span className="text-xs text-amber-600">Streaming</span>
            </div>
          </div>
          <TextBlockStream
            onComplete={handleStreamComplete}
            onReorderClick={onReorderClick}
          />
        </div>
      )}
    </div>
  );
}
