'use client';

import React from 'react';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'tertiary'
  | 'subtle'
  | 'minimal'
  | 'ghost'
  | 'danger';

export type ButtonSize =
  | 'sm'
  | 'md'
  | 'lg'
  | 'icon-xs'
  | 'icon-sm'
  | 'icon-md'
  | 'icon-lg'
  | 'wide'
  | 'tall';

export interface ButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'className'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  icon?: React.ReactNode;
  iconLeft?: React.ReactNode;
  iconRight?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
}

interface VariantPalette {
  face: string;
  faceHover: string;
  text: string;
  border?: string;
  boxShadow?: string;
  activeBoxShadow?: string;
  pressTravel?: string;
}

const palettes: Record<ButtonVariant, VariantPalette> = {
  /* ── Level 1: Full neo-brutalist, bold border + shadow ── */
  primary: {
    face: 'bg-surface-raised',
    faceHover: 'hover:bg-state-hover',
    text: 'text-ink',
    border: 'border-2 border-solid border-ink',
    boxShadow: '2px 2px 0 0 var(--color-ink)',
    activeBoxShadow: '1px 1px 0 0 var(--color-ink)',
    pressTravel: '1px',
  },
  /* ── Level 2: Softer edge, muted shadow ── */
  secondary: {
    face: 'bg-surface',
    faceHover: 'hover:bg-state-hover',
    text: 'text-ink',
    border: 'border-2 border-solid border-ink-light',
    boxShadow: '2px 2px 0 0 var(--color-ink-muted)',
    activeBoxShadow: '1px 1px 0 0 var(--color-ink-muted)',
    pressTravel: '1px',
  },
  /* ── Level 3: Thin border, subtle shadow ── */
  tertiary: {
    face: 'bg-surface',
    faceHover: 'hover:bg-state-hover',
    text: 'text-ink',
    border: 'border border-solid border-ink-light',
    boxShadow: '1px 1px 0 0 var(--color-ink-light)',
    activeBoxShadow: '0px 0px 0 0 var(--color-ink-light)',
    pressTravel: '1px',
  },
  /* ── Level 4: Border only, no shadow, hover fill ── */
  subtle: {
    face: 'bg-transparent',
    faceHover: 'hover:bg-state-hover',
    text: 'text-ink',
    border: 'border border-solid border-ink-light',
  },
  /* ── Level 5: No border, no shadow, hover background only ── */
  minimal: {
    face: 'bg-transparent',
    faceHover: 'hover:bg-state-hover',
    text: 'text-ink-muted hover:text-ink',
  },
  /* ── Ghost: transparent, hover highlight only ── */
  ghost: {
    face: 'bg-transparent',
    faceHover: 'hover:bg-state-hover',
    text: 'text-ink-muted hover:text-ink',
  },
  /* ── Danger: bold red, full press shadow ── */
  danger: {
    face: 'bg-primary',
    faceHover: 'hover:bg-primary-hover',
    text: 'text-surface-raised',
    border: 'border-2 border-solid border-ink',
    boxShadow: '2px 2px 0 0 var(--color-ink)',
    activeBoxShadow: '1px 1px 0 0 var(--color-ink)',
    pressTravel: '1px',
  },
};

interface SizePreset {
  face: string;
  text: string;
  iconWrap: string;
}

const sizes: Record<ButtonSize, SizePreset> = {
  sm: {
    face: 'px-3 py-1.5 min-h-[28px]',
    text: 'text-xs',
    iconWrap: 'h-3.5 w-3.5',
  },
  md: {
    face: 'px-4 py-2 min-h-[36px]',
    text: 'text-sm',
    iconWrap: 'h-4 w-4',
  },
  lg: {
    face: 'px-6 py-3 min-h-[48px]',
    text: 'text-base',
    iconWrap: 'h-5 w-5',
  },
  wide: {
    face: 'px-8 py-2.5 min-w-[200px] min-h-[40px]',
    text: 'text-sm',
    iconWrap: 'h-4 w-4',
  },
  tall: {
    face: 'px-3 py-4 min-h-[80px] flex-col',
    text: 'text-xs',
    iconWrap: 'h-5 w-5',
  },
  'icon-xs': {
    face: 'h-[20px] w-[20px]',
    text: '',
    iconWrap: 'h-3 w-3',
  },
  'icon-sm': {
    face: 'h-[28px] w-[28px]',
    text: '',
    iconWrap: 'h-3.5 w-3.5',
  },
  'icon-md': {
    face: 'h-[36px] w-[36px]',
    text: '',
    iconWrap: 'h-4 w-4',
  },
  'icon-lg': {
    face: 'h-[48px] w-[48px]',
    text: '',
    iconWrap: 'h-5 w-5',
  },
};

export default function Button({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  icon,
  iconLeft,
  iconRight,
  className = '',
  children,
  disabled,
  ...rest
}: ButtonProps) {
  const isDisabled = disabled || isLoading;
  const palette = palettes[variant];
  const sz = sizes[size];

  const hasPress = !!(palette.boxShadow && palette.activeBoxShadow && palette.pressTravel);

  return (
    <button
      className={[
        hasPress ? 'btn-clicky' : '',
        'relative inline-flex items-center justify-center font-sans font-medium',
        palette.border ?? 'border-2 border-transparent rounded-none',
        'cursor-pointer select-none',
        palette.face,
        palette.faceHover,
        palette.text,
        sz.face,
        isDisabled && 'opacity-60 cursor-not-allowed pointer-events-none',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      style={
        hasPress
          ? {
              boxShadow: palette.boxShadow,
              '--btn-shadow-active': palette.activeBoxShadow,
              '--btn-travel': palette.pressTravel,
            } as React.CSSProperties
          : undefined
      }
      disabled={isDisabled}
      {...rest}
    >
      {renderContent({ isLoading, icon, iconLeft, iconRight, children, iconWrap: sz.iconWrap })}
    </button>
  );
}

function renderContent({
  isLoading,
  icon,
  iconLeft,
  iconRight,
  children,
  iconWrap,
}: {
  isLoading: boolean;
  icon?: React.ReactNode;
  iconLeft?: React.ReactNode;
  iconRight?: React.ReactNode;
  children?: React.ReactNode;
  iconWrap: string;
}) {
  const resolvedIcon = icon || iconLeft || iconRight;
  const showIcon = !isLoading && resolvedIcon;

  return (
    <>
      {isLoading && (
        <svg
          className="animate-spin h-4 w-4"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
          />
        </svg>
      )}
      {showIcon && <span className={`inline-flex shrink-0 ${iconWrap}`}>{resolvedIcon}</span>}
      {children && <span>{children}</span>}
    </>
  );
}
