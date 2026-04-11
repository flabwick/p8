'use client';

import React from 'react';
import Button from '@/ui/tier1/Button';
import type { ButtonVariant } from '@/ui/tier1/Button';

export interface IconButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'className'> {
  icon: React.ReactNode;
  variant?: ButtonVariant;
  isActive?: boolean;
  className?: string;
}

/**
 * A compact icon-only button derived from the base Button component.
 * Used in headers and footers across cards and blocks for consistent
 * icon-button behavior (lock, eye, reorder, fold, cancel, etc.).
 */
export default function IconButton({
  icon,
  variant = 'ghost',
  isActive = false,
  className = '',
  disabled,
  ...rest
}: IconButtonProps) {
  return (
    <Button
      size="icon-sm"
      variant={variant}
      disabled={disabled}
      className={[
        variant === 'ghost' && [
          'p-1.5',
          isActive ? 'text-ink' : 'text-ink-light',
        ],
        className,
      ].filter(Boolean).flat().join(' ')}
      {...rest}
    >
      {icon}
    </Button>
  );
}
