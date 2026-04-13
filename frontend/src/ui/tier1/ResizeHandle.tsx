'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';

export interface ResizeHandleProps {
  onResize: (deltaY: number) => void;
  onResizeEnd?: () => void;
  className?: string;
  disabled?: boolean;
}

export default function ResizeHandle({
  onResize,
  onResizeEnd,
  className = '',
  disabled = false,
}: ResizeHandleProps) {
  const [isDragging, setIsDragging] = useState(false);
  const lastY = useRef<number>(0);

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (disabled) return;
      e.preventDefault();
      setIsDragging(true);
      lastY.current = e.clientY;
    },
    [disabled]
  );

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!isDragging) return;
      const deltaY = e.clientY - lastY.current;
      lastY.current = e.clientY;
      onResize(deltaY);
    },
    [isDragging, onResize]
  );

  const handleMouseUp = useCallback(() => {
    if (isDragging) {
      setIsDragging(false);
      onResizeEnd?.();
    }
  }, [isDragging, onResizeEnd]);

  useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    } else {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, handleMouseMove, handleMouseUp]);

  return (
    <div
      onMouseDown={handleMouseDown}
      className={[
        'h-2 w-full cursor-ns-resize group relative flex items-center justify-center',
        isDragging ? 'bg-primary/20' : 'hover:bg-ink-light/10',
        disabled ? 'cursor-default pointer-events-none' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      aria-hidden="true"
    >
      {/* Visual handle: a few dots or a line */}
      <div
        className={[
          'w-8 h-1 rounded-full transition-colors',
          isDragging ? 'bg-primary' : 'bg-ink-light group-hover:bg-ink',
        ].join(' ')}
      />
    </div>
  );
}
