import React, { useRef, useCallback } from 'react';
import HeaderActions from '@/ui/tier2/HeaderActions';
import ResizeHandle from '@/ui/tier1/ResizeHandle';
import type { ElementState } from '@/ui/types';
import { defaultElementState, HEADER_CLASSES, TITLE_CLASSES } from '@/ui/types';
import {
  HIDDEN_OVERLAY_CLASSES,
  REORDER_OVERLAY_CLASSES,
} from '@/ui/types';

export interface CanvasState extends ElementState {}

export interface CanvasProps {
  /** Unique identifier for reorder tracking */
  id?: string;
  title?: string;
  state?: CanvasState;
  onStateChange?: (state: CanvasState) => void;
  className?: string;
  children?: React.ReactNode;

  /* Reorder */
  onReorderClick?: () => void;
  isReorderMoving?: boolean;
  onReorderCancel?: () => void;
}

export default function Canvas({
  id,
  title,
  state = defaultElementState,
  onStateChange,
  className = '',
  children,
  onReorderClick,
  isReorderMoving = false,
  onReorderCancel,
}: CanvasProps) {
  const { folded = false, locked = false, hidden = false, height } = state;
  const contentRef = useRef<HTMLDivElement>(null);

  const isLocked = !!locked;
  const isHidden = !!hidden;
  const isFolded = !!folded;

  const noopStateChange = () => {};
  const handleStateChange = onStateChange || noopStateChange;

  const handleResize = useCallback(
    (deltaY: number) => {
      if (!onStateChange || !contentRef.current) return;
      const currentHeight = height ?? contentRef.current.offsetHeight;
      const scrollHeight = contentRef.current.scrollHeight;

      let nextHeight = currentHeight + deltaY;
      nextHeight = Math.max(120, nextHeight);

      if (deltaY > 0 && currentHeight >= scrollHeight) {
        return;
      }

      nextHeight = Math.min(nextHeight, scrollHeight);

      if (nextHeight !== height) {
        onStateChange({ ...state, height: nextHeight });
      }
    },
    [state, height, onStateChange]
  );

  const handleResizeEnd = useCallback(() => {
    if (!onStateChange || !contentRef.current) return;
    const currentHeight = height;
    const scrollHeight = contentRef.current.scrollHeight;

    if (currentHeight && currentHeight >= scrollHeight) {
      onStateChange({ ...state, height: undefined });
    }
  }, [state, height, onStateChange]);

  return (
    <div
      className={[
        'relative',
        'flex flex-col',
        'w-full',
        'min-w-0',
        'bg-surface-deep',
        'border-2 border-solid border-ink',
        'min-h-[320px]',
        isFolded ? 'border-b-0' : '',
        isLocked ? 'border-ink outline-2 outline-ink outline-offset-2' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {/* ── Header (always present when title is provided) ── */}
      {title && (
        <div className={HEADER_CLASSES}>
          <span className={TITLE_CLASSES} title={title}>
            {title}
          </span>

          {/* Actions: lock, eye, reorder, fold */}
          <HeaderActions
            state={{ locked: isLocked, hidden: isHidden, folded: isFolded, height }}
            onStateChange={(next) => handleStateChange(next as CanvasState)}
            showReorder={!!onReorderClick}
            onReorderClick={onReorderClick}
            isReorderMoving={isReorderMoving}
            onReorderCancel={onReorderCancel}
            showFold={true}
          />
        </div>
      )}

      {/* ── Body ── */}
      {!isFolded && (
        <>
          <div
            ref={contentRef}
            className={[
              'relative flex-1 p-3 sm:p-4 flex flex-col gap-3 sm:gap-4 min-w-0',
              height ? 'overflow-y-auto' : '',
            ].filter(Boolean).join(' ')}
            style={height ? { height: `${height}px` } : undefined}
          >
            {children}
          </div>
          {!isHidden && !isLocked && (
            <ResizeHandle onResize={handleResize} onResizeEnd={handleResizeEnd} />
          )}
        </>
      )}

      {/* ── Hidden overlay ── */}
      {isHidden && (
        <div className={HIDDEN_OVERLAY_CLASSES} />
      )}

      {/* ── Reorder moving overlay ── */}
      {isReorderMoving && (
        <div className={REORDER_OVERLAY_CLASSES} />
      )}
    </div>
  );
}
