'use client';

import React, { useId, useState, useRef, useEffect, useCallback } from 'react';

export interface DropdownOption {
  value: string;
  label: string;
  icon?: React.ReactNode;
  disabled?: boolean;
}

export type DropdownSize = 'sm' | 'md' | 'lg';
export type DropdownBorderPosition = 'full' | 'first' | 'last';

export interface DropdownOption {
  value: string;
  label: string;
  icon?: React.ReactNode;
  disabled?: boolean;
}

export interface DropdownProps {
  options: DropdownOption[];
  placeholder?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  size?: DropdownSize;
  borderPosition?: DropdownBorderPosition;
  disabled?: boolean;
  className?: string;
}

const sizeStyles: Record<DropdownSize, { trigger: string; item: string; chevron: string }> = {
  sm: {
    trigger: 'min-h-[28px] py-1 px-2.5 text-xs pl-2 pr-7',
    item: 'px-2.5 py-1.5 text-xs',
    chevron: 'h-3 w-3',
  },
  md: {
    trigger: 'min-h-[36px] py-2 px-3 text-sm pl-3 pr-8',
    item: 'px-3 py-2 text-sm',
    chevron: 'h-4 w-4',
  },
  lg: {
    trigger: 'min-h-[44px] py-2.5 px-4 text-base pl-4 pr-9',
    item: 'px-4 py-2.5 text-base',
    chevron: 'h-5 w-5',
  },
};

export default function Dropdown({
  options,
  placeholder,
  value: controlledValue,
  defaultValue = '',
  onChange,
  size = 'md',
  borderPosition = 'full',
  disabled = false,
  className = '',
}: DropdownProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(-1);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const isControlled = controlledValue !== undefined;
  const [internalValue, setInternalValue] = useState(defaultValue);
  const currentValue = isControlled ? controlledValue : internalValue;
  const selectedOption = options.find((o) => o.value === currentValue);
  const sz = sizeStyles[size];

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

  function handleSelect(option: DropdownOption) {
    if (!isControlled) setInternalValue(option.value);
    onChange?.(option.value);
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
        const opt = options[highlighted];
        if (!opt.disabled) {
          if (!isControlled) setInternalValue(opt.value);
          onChange?.(opt.value);
          setOpen(false);
          setHighlighted(-1);
        }
      } else if (e.key === 'Escape') {
        setOpen(false);
        setHighlighted(-1);
      }
    },
    [open, highlighted, options, isControlled, onChange]
  );

  const displayLabel = selectedOption?.label ?? placeholder ?? options[0]?.label;

  return (
    <div ref={wrapperRef} className={`relative ${className}`}>
      {/* Trigger */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((o) => !o)}
        onKeyDown={handleKeyDown}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={[
          'relative flex items-center justify-between',
          'border border-[length:var(--border-width-thin)] border-solid',
          borderPosition === 'first' && 'border-r-0',
          borderPosition === 'last' && 'border-l-0',
          borderPosition === 'full' && '',
          open ? 'border-ink' : 'border-ink-light',
          'bg-surface-raised',
          'transition-colors duration-100',
          'text-left truncate',
          disabled && 'opacity-60 cursor-not-allowed bg-state-disabled',
          !selectedOption && !placeholder && 'text-ink-light',
          selectedOption && 'text-ink',
          sz.trigger,
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <span className="truncate">{displayLabel}</span>
        <span className="pointer-events-none absolute right-2 flex shrink-0 items-center justify-center text-ink-light">
          <svg
            className={[
              sz.chevron,
              'transition-transform duration-100',
              open ? 'rotate-180' : '',
            ].join(' ')}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
          </svg>
        </span>
      </button>

      {/* Dropdown list */}
      {open && (
        <ul
          ref={listRef}
          role="listbox"
          className={[
            'absolute top-full left-0 right-0 z-[200] mt-0.5',
            'border border-[length:var(--border-width-thin)] border-solid border-ink',
            'bg-surface-raised',
          ].join(' ')}
        >
          {options.map((opt, i) => (
            <li
              key={opt.value}
              id={`${id}-opt-${i}`}
              role="option"
              aria-selected={opt.value === currentValue}
              aria-disabled={opt.disabled}
              className={[
                'flex items-center gap-2 cursor-pointer select-none',
                'border-t border-t-[length:var(--border-width-thin)] border-t-solid border-t-ink-light',
                opt.disabled
                  ? 'opacity-50 cursor-not-allowed text-ink-light'
                  : i === highlighted
                    ? 'bg-ink text-surface-raised'
                    : 'text-ink hover:bg-state-hover',
                opt.value === currentValue && !opt.disabled && i !== highlighted
                  ? 'bg-state-hover'
                  : '',
                sz.item,
              ].join(' ')}
              onMouseDown={(e) => {
                e.preventDefault();
                if (!opt.disabled) handleSelect(opt);
              }}
              onMouseEnter={() => !opt.disabled && setHighlighted(i)}
            >
              {opt.icon && <span className="h-4 w-4 shrink-0">{opt.icon}</span>}
              <span className="truncate">{opt.label}</span>
              {opt.value === currentValue && (
                <svg className="h-3.5 w-3.5 ml-auto shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
