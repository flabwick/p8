'use client';

/* ── Version navigator primitives ────────────────────────────────────────
 *
 * Provides a modular, reusable version-tracking system that can be used
 * independently of any specific UI component.
 *
 * Core model:
 *   - versions: an ordered list (1-based for display, 0-based internally)
 *   - currentVersion: the index the user is currently viewing (1-based)
 *   - totalVersions: the total number of versions that exist
 *   - isOffLatest: true when currentVersion < totalVersions
 */

export interface VersionState {
  /** Total number of versions that have been created (≥ 1) */
  totalVersions: number;
  /** The version currently being viewed (1-based, 1 ≤ currentVersion ≤ totalVersions) */
  currentVersion: number;
}

/** Result of a version navigation action */
export interface VersionActionPayload {
  totalVersions: number;
  currentVersion: number;
  isOffLatest: boolean;
  canGoBack: boolean;
  canGoForward: boolean;
}

export function toVersionPayload(state: VersionState): VersionActionPayload {
  return {
    totalVersions: state.totalVersions,
    currentVersion: state.currentVersion,
    isOffLatest: state.currentVersion < state.totalVersions,
    canGoBack: state.currentVersion > 1,
    canGoForward: state.currentVersion < state.totalVersions,
  };
}

export const defaultVersionState: VersionState = {
  totalVersions: 1,
  currentVersion: 1,
};

/* ── Pure reducers (no side effects) ───────────────────────────────────── */

/** Add a new version and jump to it */
export function versionAdd(state: VersionState): VersionState {
  const next = state.totalVersions + 1;
  return { totalVersions: next, currentVersion: next };
}

/** Navigate to the previous version (if possible) */
export function versionBack(state: VersionState): VersionState {
  if (state.currentVersion <= 1) return state;
  return { ...state, currentVersion: state.currentVersion - 1 };
}

/** Navigate to the next version (if possible) */
export function versionForward(state: VersionState): VersionState {
  if (state.currentVersion >= state.totalVersions) return state;
  return { ...state, currentVersion: state.currentVersion + 1 };
}

/** Jump to a specific version (clamped to valid range) */
export function versionJump(state: VersionState, target: number): VersionState {
  const clamped = Math.max(1, Math.min(target, state.totalVersions));
  return { ...state, currentVersion: clamped };
}

/** Reset to a specific total (e.g. after a destructive action) */
export function versionReset(state: VersionState, newTotal: number): VersionState {
  const total = Math.max(1, newTotal);
  const current = Math.min(state.currentVersion, total);
  return { totalVersions: total, currentVersion: current };
}
