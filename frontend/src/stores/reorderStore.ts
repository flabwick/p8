import { create } from 'zustand';

// Single, unified reorder state - no context mixing
export type ReorderScope = 'canvas' | 'card' | null;

export interface ReorderItem {
  id: string;           // cardId or blockId
  containerId?: string; // canvasId (for cards) or cardId (for blocks)
  type: 'card' | 'block';
}

export interface ReorderState {
  active: boolean;              // Is reorder mode active?
  scope: ReorderScope;          // Current operation level
  source: ReorderItem | null;   // Item being moved
  cancelToken: string | null;   // For aborting in-flight operations
}

interface ReorderActions {
  startReorder: (item: ReorderItem, scope: ReorderScope) => void;
  cancelReorder: () => void;
  completeReorder: () => void;
  setCancelToken: (token: string | null) => void;
}

export const useReorderStore = create<ReorderState & ReorderActions>()(
  (set) => ({
    active: false,
    scope: null,
    source: null,
    cancelToken: null,
    
    startReorder: (item, scope) => set({
      active: true,
      scope,
      source: item,
      cancelToken: crypto.randomUUID()
    }),
    
    cancelReorder: () => set({
      active: false,
      scope: null,
      source: null,
      cancelToken: null
    }),
    
    completeReorder: () => set({
      active: false,
      scope: null,
      source: null
      // Keep cancelToken for cleanup if needed
    }),
    
    setCancelToken: (token) => set({ cancelToken: token })
  })
);
