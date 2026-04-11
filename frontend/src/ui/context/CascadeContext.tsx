'use client';

import React, { createContext, useContext, useMemo, useCallback, useState } from 'react';
import type { ElementState } from '@/ui/types';
import { defaultElementState } from '@/ui/types';

/* ── Context ─────────────────────────────────────────────────── */

interface CascadeState {
  /** Parent-enforced state overrides. When set, these values are
   *  merged into every child block's own state, taking precedence. */
  inherited: Partial<ElementState> | null;
}

interface CascadeContextValue {
  inherited: Partial<ElementState> | null;
  setInherited: (inherited: Partial<ElementState> | null) => void;
  /** Merge inherited overrides into a child's own state. */
  resolveState: (childState: ElementState) => ElementState;
}

const CascadeContext = createContext<CascadeContextValue | null>(null);

export interface CascadeProviderProps {
  parentState: ElementState;
  children: React.ReactNode;
}

export function CascadeProvider({ parentState, children }: CascadeProviderProps) {
  const [inherited, setInherited] = useState<Partial<ElementState> | null>(null);

  const resolveState = useCallback(
    (childState: ElementState): ElementState => {
      if (!inherited) return childState;
      return { ...childState, ...inherited };
    },
    [inherited],
  );

  const value = useMemo<CascadeContextValue>(
    () => ({ inherited, setInherited, resolveState }),
    [inherited, resolveState],
  );

  return (
    <CascadeContext.Provider value={value}>
      {children}
    </CascadeContext.Provider>
  );
}

export function useCascade(): CascadeContextValue {
  const ctx = useContext(CascadeContext);
  if (!ctx) {
    // Return a no-op fallback so components work outside a provider
    return {
      inherited: null,
      setInherited: () => {},
      resolveState: (s: ElementState) => s,
    };
  }
  return ctx;
}

/**
 * Hook that watches a parent state object and automatically computes
 * the inherited overrides whenever the parent's lock/hidden/fold changes.
 * Consumers call this inside a container that owns children (e.g. Card).
 */
export function useCascadeSync(parentState: ElementState) {
  const { setInherited } = useCascade();

  return useMemo(() => {
    const overrides: Partial<ElementState> = {};
    if (parentState.locked !== undefined) overrides.locked = parentState.locked;
    if (parentState.hidden !== undefined) overrides.hidden = parentState.hidden;
    if (parentState.folded !== undefined) overrides.folded = parentState.folded;

    // Push the overrides into context so all children pick them up
    setInherited(Object.keys(overrides).length > 0 ? overrides : null);

    return overrides;
  }, [parentState.locked, parentState.hidden, parentState.folded, setInherited]);
}
