'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import Button from '@/ui/tier1/Button';

export type AddType = 'open' | 'prompt' | 'default';

export interface AddDropdownProps {
  onAdd?: (type: AddType) => void;
  className?: string;
}

export default function AddDropdown({
  onAdd,
  className = '',
}: AddDropdownProps) {
  const [open, setOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(-1);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const options = [
    { value: 'open' as AddType, label: 'Open' },
    { value: 'prompt' as AddType, label: 'Prompt' },
  ];

  // Click outside to close
  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
        setHighlighted(-1);
      }
    }
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  // Scroll highlighted into view
  useEffect(() => {
    if (highlighted >= 0 && listRef.current) {
      const item = listRef.current.children[highlighted] as HTMLElement | null;
      item?.scrollIntoView({ block: 'nearest' });
    }
  }, [highlighted]);

  function handleSelect(option: { value: AddType }) {
    onAdd?.(option.value);
    setOpen(false);
    setHighlighted(-1);
  }

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (!open) {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
          e.preventDefault();
          setOpen(true);
          setHighlighted(0);
        }
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setHighlighted((h) => Math.min(h + 1, options.length - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setHighlighted((h) => Math.max(h - 1, 0));
      } else if (e.key === 'Enter' && highlighted >= 0) {
        e.preventDefault();
        handleSelect(options[highlighted]);
      } else if (e.key === 'Escape') {
        setOpen(false);
        setHighlighted(-1);
      }
    },
    [open, highlighted, options]
  );

  return (
    <div ref={wrapperRef} className={`relative flex items-center ${className}`}>
      {/* Primary Add button - proper clicky button, level 3 (tertiary) */}
      <Button
        variant="tertiary"
        size="icon-xs"
        onClick={() => onAdd?.('default')}
        aria-label="Add"
        className="rounded-none border-r-0"
      >
        <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
        </svg>
      </Button>

      {/* Dropdown toggle - level 5 (minimal), tiny arrow */}
      <Button
        variant="minimal"
        size="icon-xs"
        onClick={() => setOpen((o) => !o)}
        onKeyDown={handleKeyDown}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Add options"
        className="rounded-none w-[12px] h-[20px] px-0 hover:bg-transparent"
      >
        <svg
          className={[
            'h-2 w-2 transition-transform duration-100',
            open ? 'rotate-180' : '',
          ].join(' ')}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2.5}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
        </svg>
      </Button>

      {/* Dropdown list */}
      {open && (
        <ul
          ref={listRef}
          role="listbox"
          className={[
            'absolute bottom-full left-0 z-[200] mb-1',
            'border border-[length:var(--border-width-thin)] border-solid border-ink',
            'bg-surface-raised',
            'min-w-[110px]',
          ].join(' ')}
        >
          {options.map((opt, i) => (
            <li
              key={opt.value}
              id={`add-opt-${i}`}
              role="option"
              aria-selected={false}
              className={[
                'flex items-center gap-2 cursor-pointer select-none',
                'border-t border-t-[length:var(--border-width-thin)] border-t-solid border-t-ink-light',
                'px-2.5 py-1.5 text-xs',
                i === highlighted
                  ? 'bg-ink text-surface-raised'
                  : 'text-ink hover:bg-state-hover',
              ].join(' ')}
              onMouseDown={(e) => {
                e.preventDefault();
                handleSelect(opt);
              }}
              onMouseEnter={() => setHighlighted(i)}
            >
              <span className="truncate">{opt.label}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
