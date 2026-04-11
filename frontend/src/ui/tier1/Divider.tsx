import React from 'react';

export type DividerOrientation = 'horizontal' | 'vertical';

export interface DividerProps {
  orientation?: DividerOrientation;
  className?: string;
}

export default function Divider({
  orientation = 'horizontal',
  className = '',
}: DividerProps) {
  if (orientation === 'vertical') {
    return (
      <span
        className={[
          'inline-block h-full',
          'border-r-[length:var(--border-width-thin)] border-r-solid border-r-ink-light',
          'mx-3',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        aria-hidden="true"
      />
    );
  }

  return (
    <hr
      className={[
        'w-full border-0',
        'border-t-[length:var(--border-width-thin)] border-t-solid border-t-ink-light',
        'my-4',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      aria-hidden="true"
    />
  );
}
