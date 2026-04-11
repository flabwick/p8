'use client';

import React, { useId, useState, useRef, useEffect } from 'react';

export type InputType = 'text' | 'search';

export interface InputOption {
  value: string;
  label: string;
}

export interface InputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  type?: InputType;
  placeholder?: string;
  iconLeft?: React.ReactNode;
  options?: InputOption[];
  onOptionSelect?: (option: InputOption) => void;
  className?: string;
}

const iconWrapSize = 'h-5 w-5';

export default function Input({
  type = 'text',
  placeholder,
  iconLeft,
  options,
  onOptionSelect,
  className = '',
  disabled,
  id,
  value,
  onChange,
  ...rest
}: InputProps) {
  const fallbackId = useId();
  const inputId = id || fallbackId;
  const [open, setOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(-1);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const displayValue = typeof value === 'string' ? value : '';
  const filtered = options?.filter((o) =>
    o.label.toLowerCase().includes(displayValue.toLowerCase())
  ) ?? [];
  const showDropdown = open && filtered.length > 0 && !!options;

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    onChange?.(e);
    setOpen(true);
    setHighlighted(-1);
  }

  function handleSelect(option: InputOption) {
    onOptionSelect?.(option);
    setOpen(false);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!showDropdown) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlighted((h) => Math.min(h + 1, filtered.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlighted((h) => Math.max(h - 1, 0));
    } else if (e.key === 'Enter' && highlighted >= 0) {
      e.preventDefault();
      handleSelect(filtered[highlighted]);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  }

  useEffect(() => {
    if (highlighted >= 0 && listRef.current) {
      const item = listRef.current.children[highlighted] as HTMLElement | null;
      item?.scrollIntoView({ block: 'nearest' });
    }
  }, [highlighted]);

  return (
    <div className={`relative flex items-center ${className}`} ref={wrapperRef}>
      <div
        className={[
          'relative flex w-full items-center',
          'border-[length:var(--border-width)] border-solid border-ink',
          'bg-surface-raised',
          'transition-colors duration-100',
          'focus-within:border-ink',
          showDropdown && 'border-ink border-b-0',
          disabled && 'opacity-60 cursor-not-allowed bg-state-disabled',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {iconLeft && (
          <span className="pointer-events-none absolute left-2.5 flex shrink-0 items-center justify-center text-neutral-500">
            <span className={iconWrapSize}>{iconLeft}</span>
          </span>
        )}
        <input
          id={inputId}
          type={type === 'search' ? 'search' : 'text'}
          placeholder={placeholder}
          disabled={disabled}
          value={value}
          onChange={handleInputChange}
          onFocus={() => !!options && setOpen(true)}
          onKeyDown={handleKeyDown}
          role={type === 'search' && options ? 'combobox' : undefined}
          aria-expanded={showDropdown}
          aria-controls={options ? `${inputId}-listbox` : undefined}
          aria-activedescendant={
            highlighted >= 0 ? `${inputId}-opt-${highlighted}` : undefined
          }
          className={[
            'w-full bg-transparent text-sm text-ink placeholder:text-ink-light',
            'outline-none',
            'min-h-[36px] py-2',
            type === 'search' && '[&::-webkit-search-cancel-button]:appearance-none',
            iconLeft ? 'pl-9 pr-3' : 'px-3',
            disabled && 'cursor-not-allowed',
          ]
            .filter(Boolean)
            .join(' ')}
          {...rest}
        />
      </div>

      {/* Options dropdown */}
      {showDropdown && (
        <ul
          id={`${inputId}-listbox`}
          ref={listRef}
          role="listbox"
          className="absolute top-full left-0 right-0 z-10 border-[length:var(--border-width)] border-solid border-ink border-t-0 bg-surface-raised"
        >
          {filtered.map((opt, i) => (
            <li
              key={opt.value}
              id={`${inputId}-opt-${i}`}
              role="option"
              aria-selected={i === highlighted}
              className={[
                'px-3 py-2 text-sm cursor-pointer select-none',
                'border-t border-solid border-state-hover',
                i === highlighted ? 'bg-ink text-surface-raised' : 'text-ink hover:bg-state-hover',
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
