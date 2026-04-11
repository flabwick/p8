'use client';

import React from 'react';

const WarningIcon = (
  <svg className="h-3.5 w-3.5" fill="currentColor" viewBox="0 0 20 20">
    <path
      fillRule="evenodd"
      d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
      clipRule="evenodd"
    />
  </svg>
);

export interface VersionIndicatorProps {
  currentVersion: number;
  totalVersions: number;
  isOffLatest?: boolean;
  className?: string;
}

/**
 * Compact version indicator rendered as `v[current/total]` between
 * the back and forward navigation buttons in the card footer.
 * Shows a warning icon when not on the latest version.
 */
export default function VersionIndicator({
  currentVersion,
  totalVersions,
  isOffLatest = false,
  className = '',
}: VersionIndicatorProps) {
  return (
    <div
      className={[
        'flex items-center gap-0.5',
        'px-1.5 py-0.5',
        'rounded',
        'transition-all duration-200 ease-in-out',
        isOffLatest
          ? 'bg-amber-500/10 text-amber-500'
          : 'text-ink-muted',
        className,
      ].join(' ')}
      aria-label={`Version ${currentVersion} of ${totalVersions}`}
    >
      {isOffLatest && (
        <span
          className="inline-flex items-center justify-center shrink-0 animate-pulse"
          aria-label="Warning: not on latest version"
          title="Not on latest version"
        >
          {WarningIcon}
        </span>
      )}
      <span className="text-[11px] font-mono tracking-tight select-none whitespace-nowrap tabular-nums">
        [{currentVersion}/{totalVersions}]
      </span>
    </div>
  );
}
