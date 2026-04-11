'use client';

import React, { useId, useState, useRef, useEffect } from 'react';

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps
  extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'onChange'> {
  options: SelectOption[];
  placeholder?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  className?: string;
}

export default function Select({
  options,
  placeholder,
  value: controlledValue,
  defaultValue = '',
  onChange,
  className = '',
  disabled,
  ...rest
}: SelectProps) {
  const selectId = useId();
  const [open, setOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(-1);
  const [internalValue, setInternalValue] = useState(defaultValue);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const isControlled = controlledValue !== undefined;
  const currentValue = isControlled ? controlledValue : internalValue;
  const selectedOption = options.find((o) => o.value === currentValue);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  function handleSelect(option: SelectOption) {
    if (!isControlled) setInternalValue(option.value);
    onChange?.(option.value);
    setOpen(false);
    setHighlighted(-1);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLButtonElement>) {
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
    }
  }

  useEffect(() => {
    if (open && highlighted >= 0 && wrapperRef.current) {
      const list = wrapperRef.current.querySelector('[role="listbox"]');
      const item = list?.children[highlighted] as HTMLElement | null;
      item?.scrollIntoView({ block: 'nearest' });
    }
  }, [highlighted, open]);

  return (
    <div className={`relative ${className}`} ref={wrapperRef}>
      {/* Trigger button — same recessed look as Input */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((o) => !o)}
        onKeyDown={handleKeyDown}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={[
          'relative flex w-full items-center justify-between',
          'border-[length:var(--border-width)] border-solid border-ink',
          'bg-surface-raised',
          'transition-colors duration-100',
          open && 'border-ink border-b-0',
          disabled && 'opacity-60 cursor-not-allowed bg-state-disabled',
          'min-h-[36px] py-2 pl-3 pr-8',
          'text-sm text-left',
          !selectedOption && 'text-ink-light',
          selectedOption && 'text-ink',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <span className="truncate">
          {selectedOption?.label ?? placeholder ?? options[0]?.label}
        </span>
        {/* Chevron */}
        <span className="pointer-events-none absolute right-2.5 flex shrink-0 items-center justify-center text-neutral-500">
          <svg
            className={`h-4 w-4 transition-transform duration-100 ${open ? 'rotate-180' : ''}`}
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
          role="listbox"
          className="absolute top-full left-0 right-0 z-10 border-[length:var(--border-width)] border-solid border-ink border-t-0 bg-surface-raised"
        >
          {options.map((opt, i) => (
            <li
              key={opt.value}
              id={`${selectId}-opt-${i}`}
              role="option"
              aria-selected={opt.value === currentValue}
              className={[
                'px-3 py-2 text-sm cursor-pointer select-none',
                'border-t border-solid border-state-hover',
                opt.value === currentValue
                  ? 'bg-ink text-surface-raised'
                  : i === highlighted
                    ? 'bg-state-hover text-ink'
                    : 'text-ink hover:bg-state-hover',
              ].join(' ')}
              onMouseDown={(e) => {
                e.preventDefault();
                handleSelect(opt);
              }}
              onMouseEnter={() => setHighlighted(i)}
            >
              {opt.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
