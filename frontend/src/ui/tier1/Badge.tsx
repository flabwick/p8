import React from 'react';

export type BadgeVariant = 'neutral' | 'success' | 'warning' | 'error' | 'marker';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  className?: string;
  children?: React.ReactNode;
}

const variantStyles: Record<BadgeVariant, string> = {
  neutral: 'bg-surface-deep text-ink-muted border-ink-light',
  success: 'bg-pastel-green text-ink border-ink-muted',
  warning: 'bg-pastel-yellow text-ink border-ink-muted',
  error: 'bg-pastel-pink text-ink border-ink-muted',
  marker: 'bg-transparent text-ink-light border-ink-light',
};

export default function Badge({
  variant = 'neutral',
  className = '',
  children,
  ...rest
}: BadgeProps) {
  return (
    <span
      className={[
        'inline-flex items-center justify-center',
        'px-2 py-0.5',
        'border border-[length:var(--border-width-thin)] border-solid',
        'text-[10px] font-bold uppercase tracking-wider',
        'leading-none',
        variantStyles[variant],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {children}
    </span>
  );
}
