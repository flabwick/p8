import React, { useRef, useCallback } from 'react';
import ResizeHandle from '@/ui/tier1/ResizeHandle';
import type { ElementState } from '@/ui/types';
import { defaultElementState } from '@/ui/types';
import { REORDER_OVERLAY_CLASSES } from '@/ui/types';

export interface CanvasProps {
  state?: ElementState;
  onStateChange?: (state: ElementState) => void;
  className?: string;
  children?: React.ReactNode;
  isReorderMoving?: boolean;
}

export default function Canvas({
  state = defaultElementState,
  onStateChange,
  className = '',
  children,
  isReorderMoving = false,
}: CanvasProps) {
  const { height } = state;
  const contentRef = useRef<HTMLDivElement>(null);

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
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {/* ── Body ── */}
      <div
        ref={contentRef}
        className={[
          'relative flex-1 p-3 sm:p-4 flex flex-col gap-3 sm:gap-4 min-w-0',
          // Remove overflow-y-auto to let main panel handle scrolling
        ].filter(Boolean).join(' ')}
        style={{
          height: height ? `${height}px` : undefined,
          // Remove maxHeight constraint to allow full height usage
        }}
      >
        {children}
      </div>
      
      {onStateChange && (
        <ResizeHandle onResize={handleResize} onResizeEnd={handleResizeEnd} />
      )}

      {/* ── Reorder moving overlay ── */}
      {isReorderMoving && (
        <div className={REORDER_OVERLAY_CLASSES} />
      )}
    </div>
  );
}
