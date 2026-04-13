'use client';

import React, { useEffect, useRef } from 'react';

export interface ContextMenuOption {
  label: string;
  onClick: () => void;
  icon?: React.ReactNode;
  danger?: boolean;
  disabled?: boolean;
}

export interface ContextMenuProps {
  x: number;
  y: number;
  options: ContextMenuOption[];
  onClose: () => void;
}

export default function ContextMenu({ x, y, options, onClose }: ContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  // Adjust position if menu goes off screen
  useEffect(() => {
    if (menuRef.current) {
      const rect = menuRef.current.getBoundingClientRect();
      const winW = window.innerWidth;
      const winH = window.innerHeight;

      if (x + rect.width > winW) {
        menuRef.current.style.left = `${winW - rect.width - 8}px`;
      } else {
        menuRef.current.style.left = `${x}px`;
      }

      if (y + rect.height > winH) {
        menuRef.current.style.top = `${winH - rect.height - 8}px`;
      } else {
        menuRef.current.style.top = `${y}px`;
      }
    }
  }, [x, y]);

  return (
    <div
      ref={menuRef}
      className="fixed z-[1000] min-w-[140px] bg-surface-raised border border-solid border-ink-light/30 shadow-lg rounded-sm py-1 animate-in fade-in zoom-in-95 duration-100"
      style={{ left: x, top: y }}
    >
      {options.map((option, i) => (
        <button
          key={i}
          type="button"
          disabled={option.disabled}
          onClick={(e) => {
            e.stopPropagation();
            if (!option.disabled) {
              option.onClick();
              onClose();
            }
          }}
          className={[
            'w-full flex items-center gap-2 px-3 py-1.5 text-[11px] text-left transition-colors',
            option.disabled
              ? 'opacity-40 cursor-not-allowed'
              : option.danger
              ? 'text-accent-red hover:bg-accent-red/10'
              : 'text-ink/90 hover:bg-state-hover/60 hover:text-ink',
          ].join(' ')}
        >
          {option.icon && <span className="shrink-0">{option.icon}</span>}
          <span className="flex-1 truncate">{option.label}</span>
        </button>
      ))}
    </div>
  );
}
