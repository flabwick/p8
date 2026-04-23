import React from 'react';
import IconButton from '@/ui/tier1/IconButton';
import type { HeaderActionsProps, ElementState } from '@/ui/types';
import {
  MOVING_BADGE_CLASSES,
} from '@/ui/types';

/* ── Icon SVGs (reused everywhere, never duplicated) ─────────── */

const LockClosedIcon = (
  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
  </svg>
);

const LockOpenIcon = (
  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 10.5V6.75a4.5 4.5 0 119 0v3.75M3.75 21.75h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H3.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
  </svg>
);

const EyeOpenIcon = (
  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
);

const EyeClosedIcon = (
  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-2.863 5.103M3 3l18 18" />
  </svg>
);

const ReorderIcon = (
  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <g>
      {/* Three horizontal lines */}
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3 6h18M3 12h18M3 18h18"
      />
      {/* Up arrow above first line */}
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 3l1.5 1.5M12 3l-1.5 1.5M12 3v3"
      />
      {/* Down arrow below last line */}
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 21l1.5-1.5M12 21l-1.5-1.5M12 21v-3"
      />
    </g>
  </svg>
);

const ChevronDownIcon = ({ folded }: { folded: boolean }) => (
  <svg
    className={[
      'h-3.5 w-3.5 transition-transform duration-100',
      folded ? 'rotate-180' : '',
    ].join(' ')}
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
  >
    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
  </svg>
);

const PlusIcon = (
  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
  </svg>
);

const TickIcon = (
  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
  </svg>
);

const XIcon = (
  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const CancelXIcon = (
  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);

/* ── Helpers ─────────────────────────────────────────────────── */

function nextLockState(current: ElementState): ElementState {
  if (current.locked) {
    return { ...current, locked: false, hidden: false };
  }
  return { ...current, locked: true };
}

function nextHiddenState(current: ElementState): ElementState {
  if (!current.locked) return { ...current, hidden: false };
  return { ...current, hidden: !current.hidden };
}

function nextFoldState(current: ElementState): ElementState {
  return { ...current, folded: !current.folded };
}

/* ── Public Component ────────────────────────────────────────── */

/**
 * Renders the standard header action bar used by **every** block-like
 * container in the Papyrus UI:
 *
 *   [lock] [eye] [reorder] [fold]
 *
 * When `isReorderMoving` the entire bar is replaced by a "Moving" badge
 * and a cancel X button.
 *
 * Consumers pass `state` + `onStateChange` and optionally wire reorder.
 * The component itself owns no state — it is purely presentational.
 */
export default function HeaderActions({
  state,
  onStateChange,
  onFoldToggle,
  reorderTrigger,
  isReorderMoving = false,
  showFold = true,
  onClose,
  onSave,
  isSaved = false,
}: HeaderActionsProps) {
  const { locked, hidden, folded } = state;

  return (
    <>
      {isReorderMoving ? (
        /* ── Moving mode: badge only (reorderTrigger handled by parent if needed, but usually it's the cancel button) ── */
        <>
          <span className={MOVING_BADGE_CLASSES}>Moving</span>
          {reorderTrigger}
        </>
      ) : (
        /* ── Normal mode: lock, eye, reorder, fold ── */
        <div className="flex items-center gap-1 sm:gap-1.5 ml-auto">
          {/* Save */}
          {onSave && (
            <IconButton
              icon={isSaved ? TickIcon : PlusIcon}
              onClick={onSave}
              aria-label={isSaved ? "Move to Library" : "Save to Shelf"}
              title={isSaved ? "Move to Library" : "Save to Shelf"}
              isActive={isSaved}
            />
          )}

          {/* Lock */}
          <IconButton
            icon={locked ? LockClosedIcon : LockOpenIcon}
            onClick={() => onStateChange(nextLockState(state))}
            isActive={locked}
            aria-label={locked ? 'Unlock' : 'Lock'}
            title={locked ? 'Unlock' : 'Lock'}
          />

          {/* Eye — only visible when locked */}
          {locked && (
            <IconButton
              icon={hidden ? EyeClosedIcon : EyeOpenIcon}
              onClick={() => onStateChange(nextHiddenState(state))}
              isActive={hidden}
              aria-label={hidden ? 'Show' : 'Hide'}
              title={hidden ? 'Show' : 'Hide'}
            />
          )}

          {/* Reorder */}
          {reorderTrigger}

          {/* Fold */}
          {showFold && (
            <IconButton
              icon={<ChevronDownIcon folded={folded} />}
              onClick={() => onFoldToggle ? onFoldToggle() : onStateChange(nextFoldState(state))}
              isActive={folded}
              aria-label={folded ? 'Expand' : 'Fold'}
              title={folded ? 'Expand' : 'Fold'}
            />
          )}

          {/* Close */}
          {onClose && (
            <IconButton
              icon={XIcon}
              onClick={onClose}
              aria-label="Close"
              title="Close"
            />
          )}
        </div>
      )}
    </>
  );
}

/* ── Re-export icons for consumers that need them ────────────── */
export {
  LockClosedIcon,
  LockOpenIcon,
  EyeOpenIcon,
  EyeClosedIcon,
  ReorderIcon,
  ChevronDownIcon,
  CancelXIcon,
  PlusIcon,
  TickIcon,
  XIcon as CloseIcon,
};
