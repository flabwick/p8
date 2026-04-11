'use client';

import React, { createContext, useContext, useMemo, useCallback, useState } from 'react';
import type { ReorderContextValue, ReorderItem, ReorderScope, ReorderState } from '@/ui/types';
import { defaultElementState } from '@/ui/types';

const ReorderContext = createContext<ReorderContextValue | null>(null);

/* ── Provider ────────────────────────────────────────────────── */

export interface ReorderProviderProps {
  children: React.ReactNode;
  onDrop?: (source: ReorderItem, target: { containerId: string; index: number; scope: ReorderScope }) => void;
}

export function ReorderProvider({ children, onDrop }: ReorderProviderProps) {
  const [state, setState] = useState<ReorderState>({ mode: null, source: null });

  const startReorder = useCallback((item: ReorderItem, scope: ReorderScope) => {
    setState({ mode: scope, source: item });
  }, []);

  const cancelReorder = useCallback(() => {
    setState({ mode: null, source: null });
  }, []);

  const isMoving = useCallback(
    (id: string) => state.source?.id === id,
    [state.source],
  );

  const value = useMemo<ReorderContextValue>(
    () => ({ state, startReorder, cancelReorder, isMoving }),
    [state, startReorder, cancelReorder, isMoving],
  );

  return (
    <ReorderContext.Provider value={value}>
      {children}
    </ReorderContext.Provider>
  );
}

/* ── Hook ────────────────────────────────────────────────────── */

export function useReorder(): ReorderContextValue {
  const ctx = useContext(ReorderContext);
  if (!ctx) {
    throw new Error('useReorder must be used within a ReorderProvider');
  }
  return ctx;
}

/* ── Drop Zone Component ─────────────────────────────────────── */

export interface ReorderDropZoneProps {
  containerId: string;
  index: number;
  scope: ReorderScope;
  className?: string;
}

export function ReorderDropZone({
  containerId,
  index,
  scope,
  className = '',
}: ReorderDropZoneProps) {
  const { state, isMoving } = useReorder();

  // Only render when actively reordering in the matching scope
  if (!state.mode || state.mode !== scope) return null;
  if (!state.source) return null;

  // Hide the drop zone at the source's current position
  if (state.source.containerId === containerId) {
    const srcIdx = parseDropZoneIndex(state.source.containerId, state.source.id);
    if (index === srcIdx || index === srcIdx + 1) return null;
  }

  return (
    <div
      className={[
        'w-full',
        'h-10', 'sm:h-12',
        'border-[3px]', 'border-dashed', 'border-ink',
        'bg-state-hover/50',
        'flex', 'items-center', 'justify-center', 'gap-2',
        'hover:bg-state-hover', 'hover:border-primary',
        'transition-colors',
        'cursor-pointer',
        'group',
        'my-1',
        className,
      ].join(' ')}
    >
      <svg className="h-4 w-4 sm:h-5 sm:w-5 text-ink-muted group-hover:text-ink" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
      </svg>
      <span className="text-[10px] sm:text-xs font-bold text-ink-muted group-hover:text-ink uppercase tracking-wider">
        Drop
      </span>
    </div>
  );
}

/**
 * Parse the index of a block within its card from the state.
 * This is a simple helper — consumers may use their own logic.
 */
function parseDropZoneIndex(_containerId: string, _itemId: string): number {
  // The actual index calculation is done by the consumer who owns the data.
  // This function is a placeholder for the visibility check above.
  return -1;
}

/* ── Status Bar Component ────────────────────────────────────── */

export function ReorderStatusBar() {
  const { state, cancelReorder } = useReorder();

  if (!state.mode || !state.source) return null;

  const label = state.mode === 'canvas' ? 'card' : 'block';

  return (
    <div className="card-surface p-3 sm:p-4 flex items-center justify-between bg-pastel-peach border-2 border-solid border-ink">
      <div className="flex items-center gap-2 sm:gap-3">
        <span className="text-xl sm:text-2xl">↕️</span>
        <p className="text-xs sm:text-sm text-ink font-bold">
          Moving {label} — click a placeholder to drop it
        </p>
      </div>
      <button
        type="button"
        onClick={cancelReorder}
        className="px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-surface bg-primary border-2 border-solid border-ink hover:bg-primary-hover transition-colors"
      >
        Cancel
      </button>
    </div>
  );
}

/* ── Reorder-aware container wrapper ─────────────────────────── */

/**
 * Wraps any container (Card, BlockFrame) with reorder overlay logic.
 * Applies the correct CSS classes based on whether this item is
 * currently being dragged.
 */
export interface WithReorderOverlayProps {
  itemId: string;
  children: React.ReactNode;
  className?: string;
}

export function withReorderOverlay<P extends WithReorderOverlayProps>(
  Component: React.ComponentType<P>,
) {
  return function WithReorderOverlay(props: P) {
    const { isMoving } = useReorder();
    const moving = isMoving(props.itemId);

    const extraClasses = moving
      ? 'bg-pastel-peach shadow-md shadow-ink/15 border-ink'
      : '';

    return <Component {...props} className={`${props.className || ''} ${extraClasses}`.trim()} />;
  };
}
