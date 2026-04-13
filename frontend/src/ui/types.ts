/**
 * Shared types for the Papyrus UI component system.
 * All containers (Canvas, Card, BlockFrame) share a common state shape
 * and reorder interface for maximum composability.
 */

/* ── Element State ───────────────────────────────────────────── */

export interface ElementState {
  locked: boolean;
  hidden: boolean;
  folded: boolean;
  height?: number;
}

export const defaultElementState: ElementState = {
  locked: false,
  hidden: false,
  folded: false,
};

/* ── Header Actions ──────────────────────────────────────────── */

export interface HeaderActionsProps {
  state: ElementState;
  onStateChange: (state: ElementState) => void;
  showReorder?: boolean;
  onReorderClick?: () => void;
  isReorderMoving?: boolean;
  onReorderCancel?: () => void;
  showFold?: boolean;
  onClose?: () => void;
  onSave?: () => void;
}

/* ── Reorder System ──────────────────────────────────────────── */

export type ReorderScope = 'canvas' | 'card' | null;

export interface ReorderItem {
  id: string;
  containerId?: string; // parent card id when reordering blocks across cards
}

export interface ReorderState {
  mode: ReorderScope;
  source: ReorderItem | null;
}

export interface ReorderContextValue {
  state: ReorderState;
  startReorder: (item: ReorderItem, scope: ReorderScope) => void;
  cancelReorder: () => void;
  isMoving: (id: string) => boolean;
}

/* ── Drop Zone ───────────────────────────────────────────────── */

export interface DropZone {
  id: string;          // unique drop zone id
  containerId: string; // parent container id
  index: number;       // insertion index
  scope: ReorderScope;
}

/* ── Cascade helpers ─────────────────────────────────────────── */

/**
 * Apply an ElementState change to a parent and cascade it to all children.
 * Returns the updated parent state (caller is responsible for applying
 * the same values to every child).
 */
export function cascadeLock(parent: ElementState, locked: boolean): ElementState {
  return { ...parent, locked, hidden: locked ? parent.hidden : false };
}

export function cascadeHidden(parent: ElementState, hidden: boolean): ElementState {
  if (!parent.locked) return { ...parent, hidden: false }; // can only hide when locked
  return { ...parent, hidden };
}

export function cascadeFold(parent: ElementState, folded: boolean): ElementState {
  return { ...parent, folded };
}

/* ── Shared header CSS classes (uses CSS layer components) ───── */

/** Use these class names for consistent header layout across all containers. */
export const HEADER_CLASSES = 'container-header';

export const TITLE_CLASSES = 'container-title';

export const MOVING_BADGE_CLASSES = 'moving-badge';

/* ── Overlay CSS classes (uses CSS layer components) ─────────── */

export const HIDDEN_OVERLAY_CLASSES = 'overlay-hidden';
export const REORDER_OVERLAY_CLASSES = 'overlay-reorder';
