'use client';

import React, { useState } from 'react';
import { useReorderStore } from '@/stores/reorderStore';
import { DropZonePosition } from '@/lib/reorderLogic';

interface DropZonePlaceholderProps {
  position: DropZonePosition;
  scope: 'canvas' | 'card';
  onDrop: (targetIndex: number) => Promise<void>;
  onCancel?: () => void;
}

export const DropZonePlaceholder: React.FC<DropZonePlaceholderProps> = ({
  position, scope, onDrop, onCancel
}) => {
  const { source, cancelReorder } = useReorderStore();
  const [isHovering, setIsHovering] = useState(false);
  
  const handleClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (position.disabled) return;
    
    try {
      await onDrop(position.index);
    } catch (error) {
      console.error('Drop failed:', error);
      onCancel?.();
    }
  };
  
  if (position.disabled) return null;
  
  return (
    <button
      onClick={handleClick}
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
      className={`
        w-full py-2 px-4 my-1 border-2 border-dashed rounded
        transition-all duration-150 ease-in-out
        ${isHovering 
          ? 'border-primary bg-primary/5 scale-[1.01]' 
          : 'border-ink-muted/30 bg-ink-muted/5 hover:border-ink-muted/60'
        }
      `}
      aria-label={position.label}
    >
      <div className="flex items-center justify-center gap-2 text-sm">
        <span className="font-mono font-bold text-ink-muted">[DROP]</span>
        <span className="text-ink-muted/70 truncate max-w-[200px]">
          {position.label}
        </span>
        {isHovering && (
          <span className="ml-auto text-xs text-primary font-medium">
            Click to place
          </span>
        )}
      </div>
    </button>
  );
};

export default DropZonePlaceholder;
