'use client';

import {
  createContext,
  useContext,
  useCallback,
  useRef,
  type ReactNode,
} from 'react';

export type BlockMode = 'preview' | 'edit' | 'stream';
export type LockableMode = 'edit' | 'stream';

interface LockState {
  activeBlockId: string | null;
  activeMode: LockableMode | null;
}

interface CoordinatorApi {
  /** Current lock state (reactive) */
  activeBlockId: string | null;
  activeMode: LockableMode | null;
  /** Try to acquire the lock for a block. Returns true if granted. */
  acquire: (blockId: string, mode: LockableMode) => boolean;
  /** Release the lock (caller must own it). */
  release: (blockId: string) => void;
  /** Force a specific block back to preview (revokes its lock). */
  revoke: (blockId: string) => void;
  /** Check if a block currently holds the lock. */
  isLocked: (blockId: string) => boolean;
  /** Subscribe to lock changes — returns unsubscribe fn. */
  subscribe: (cb: (state: LockState) => void) => () => void;
}

const CoordinatorContext = createContext<CoordinatorApi | null>(null);

let _state: LockState = { activeBlockId: null, activeMode: null };
const _listeners = new Set<(state: LockState) => void>();

function broadcast() {
  for (const cb of _listeners) cb(_state);
}

export function StreamingCoordinatorProvider({ children }: { children: ReactNode }) {
  const stateRef = useRef(_state);

  const acquire = useCallback((blockId: string, mode: LockableMode): boolean => {
    if (_state.activeBlockId === blockId) {
      // Already owns — just update mode
      _state = { activeBlockId: blockId, activeMode: mode };
      broadcast();
      return true;
    }
    if (_state.activeBlockId !== null) {
      // Another block holds the lock — can't acquire
      return false;
    }
    _state = { activeBlockId: blockId, activeMode: mode };
    stateRef.current = _state;
    broadcast();
    return true;
  }, []);

  const release = useCallback((blockId: string) => {
    if (_state.activeBlockId !== blockId) return;
    _state = { activeBlockId: null, activeMode: null };
    stateRef.current = _state;
    broadcast();
  }, []);

  const revoke = useCallback((blockId: string) => {
    if (_state.activeBlockId !== blockId) return;
    _state = { activeBlockId: null, activeMode: null };
    stateRef.current = _state;
    broadcast();
  }, []);

  const isLocked = useCallback((blockId: string) => _state.activeBlockId === blockId, []);

  const subscribe = useCallback((cb: (state: LockState) => void) => {
    _listeners.add(cb);
    return () => { _listeners.delete(cb); };
  }, []);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const api: CoordinatorApi = {
    get activeBlockId() { return stateRef.current.activeBlockId; },
    get activeMode() { return stateRef.current.activeMode; },
    acquire,
    release,
    revoke,
    isLocked,
    subscribe,
  };

  return (
    <CoordinatorContext.Provider value={api}>
      {children}
    </CoordinatorContext.Provider>
  );
}

export function useStreamingCoordinator(): CoordinatorApi {
  const ctx = useContext(CoordinatorContext);
  if (!ctx) {
    throw new Error('useStreamingCoordinator must be used inside StreamingCoordinatorProvider');
  }
  return ctx;
}
