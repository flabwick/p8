import React, { useRef, useCallback } from 'react';
import IconButton from '@/ui/tier1/IconButton';
import ActionButton from '@/ui/tier1/ActionButton';
import VersionIndicator from '@/ui/tier1/VersionIndicator';
import Dropdown from '@/ui/tier1/Dropdown';
import AddDropdown from '@/ui/tier1/AddDropdown';
import ResizeHandle from '@/ui/tier1/ResizeHandle';
import type { AddType } from '@/ui/tier1/AddDropdown';
import type { ActionButtonState } from '@/ui/tier1/ActionButton';
import type { VersionActionPayload } from '@/ui/tier1/versionNavigator';
import { CascadeProvider } from '@/ui/context/CascadeContext';
import type { DropdownOption } from '@/ui/tier1/Dropdown';
import type { ElementState } from '@/ui/types';
import { defaultElementState } from '@/ui/types';
import {
  HIDDEN_OVERLAY_CLASSES,
  REORDER_OVERLAY_CLASSES,
} from '@/ui/types';

/* ── Footer Icon SVGs ────────────────────────────────────────── */

const UndoIcon = (
  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h10a5 5 0 015 5v2M3 10l6 6M3 10l6-6" />
  </svg>
);

const RedoIcon = (
  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M21 10H11a5 5 0 00-5 5v2M21 10l-6 6M21 10l-6-6" />
  </svg>
);

const BackIcon = (
  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
  </svg>
);

const ForwardIcon = (
  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
  </svg>
);

export interface CardState extends ElementState {}

export interface CardFooterProps {
  /* ── Action (refresh) button events ── */
  /** Called when the user presses the action button in idle (refresh) state */
  onActionTrigger?: () => void;
  /** Called when the user presses the action button in active (stop) state */
  onActionAbort?: () => void;
  /** Lifecycle state changes for the action button. Parent can listen and react. */
  onActionStateChange?: (state: ActionButtonState) => void;
  /** External control of the action button's active/idle phase.
   *  Set true to transition idle → loading → active (stop).
   *  Set false to transition active → stopping → idle (refresh). */
  isActionActive?: boolean;
  /** External loading override for the action button */
  isActionLoading?: boolean;

  /* ── Version navigation ── */
  /** Current version state (totalVersions + currentVersion) */
  versionState?: VersionActionPayload;
  /** Called when the user navigates back (previous version) */
  onVersionBack?: () => void;
  /** Called when the user navigates forward (next version) */
  onVersionForward?: () => void;
  /** Called when a new version is created (via refresh action) */
  onVersionAdd?: () => void;

  onUndo?: () => void;
  onRedo?: () => void;
  onBack?: () => void;
  onForward?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
  roleValue?: string;
  onRoleChange?: (value: string) => void;
  modelValue?: string;
  onModelChange?: (value: string) => void;
  onAdd?: (type: AddType) => void;
}

export interface CardProps {
  id?: string;
  state?: CardState;
  onStateChange?: (state: CardState) => void;
  footer?: CardFooterProps;
  roleOptions?: DropdownOption[];
  modelOptions?: DropdownOption[];
  className?: string;
  children?: React.ReactNode;

  /* Reorder */
  onReorderClick?: () => void;
  isReorderMoving?: boolean;
  onReorderCancel?: () => void;
}

const defaultRoleOptions: DropdownOption[] = [
  { value: 'system', label: 'System' },
  { value: 'user', label: 'User' },
  { value: 'assistant', label: 'Assistant' },
];

const defaultModelOptions: DropdownOption[] = [
  { value: 'fast', label: 'Fast model' },
  { value: 'smart', label: 'Smart model' },
];

export default function Card({
  id,
  state = defaultElementState,
  onStateChange,
  footer,
  roleOptions = defaultRoleOptions,
  modelOptions = defaultModelOptions,
  className = '',
  children,
  onReorderClick,
  isReorderMoving = false,
  onReorderCancel,
}: CardProps) {
  const { folded = false, hidden = false, height } = state;
  const contentRef = useRef<HTMLDivElement>(null);

  const isHidden = !!hidden;
  const isFolded = !!folded;

  const handleResize = useCallback(
    (deltaY: number) => {
      if (!onStateChange || !contentRef.current) return;
      const currentHeight = height ?? contentRef.current.offsetHeight;
      const scrollHeight = contentRef.current.scrollHeight;

      let nextHeight = currentHeight + deltaY;
      nextHeight = Math.max(80, nextHeight);

      if (deltaY > 0 && currentHeight >= scrollHeight) {
        return;
      }

      nextHeight = Math.min(nextHeight, scrollHeight);

      if (nextHeight !== height) {
        onStateChange({ ...state, height: nextHeight });
      }
    },
    [state, height, onStateChange]
  );

  const handleResizeEnd = useCallback(() => {
    if (!onStateChange || !contentRef.current) return;
    const currentHeight = height;
    const scrollHeight = contentRef.current.scrollHeight;

    if (currentHeight && currentHeight >= scrollHeight) {
      onStateChange({ ...state, height: undefined });
    }
  }, [state, height, onStateChange]);

  return (
    <CascadeProvider parentState={state}>
      <div
        className={[
          'relative',
          'flex flex-col',
          'w-full',
          'min-w-0',
          isReorderMoving
            ? 'bg-pastel-peach border-2 border-solid border-ink shadow-lg shadow-ink/20'
            : 'bg-surface border-2 border-solid border-ink-light',
          isFolded ? 'border-b-0' : '',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {/* ── Header (always present) ── */}
        <div className="flex items-center justify-end gap-0.5 px-3 sm:px-4 py-0 min-h-[24px]">
          {isReorderMoving ? (
            /* ── Moving mode: cancel ── */
            <IconButton
              icon={
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              }
              onClick={onReorderCancel}
              aria-label="Cancel reorder"
            />
          ) : (
            <>
              {/* Reorder */}
              {onReorderClick && (
                <IconButton
                  icon={
                    <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 7h6m-6 5h6m-6 5h6M15 7l3-3 3 3M15 17l3 3 3-3" />
                    </svg>
                  }
                  onClick={onReorderClick}
                  aria-label="Reorder"
                />
              )}

              {/* Fold */}
              <IconButton
                icon={
                  <svg
                    className={[
                      'h-3 w-3 transition-transform duration-100',
                      folded ? 'rotate-180' : '',
                    ].join(' ')}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                  </svg>
                }
                onClick={() => onStateChange?.({ ...state, folded: !folded })}
                isActive={folded}
                aria-label={folded ? 'Expand' : 'Fold'}
              />
            </>
          )}
        </div>

        {/* ── Content + Footer (hidden when folded or reorder moving) ── */}
        {!isFolded && !isReorderMoving && (
          <>
            <div
              ref={contentRef}
              className={[
                'relative px-3 sm:px-4 pt-0 pb-3 sm:pb-4 flex flex-col gap-3 sm:gap-4 w-full min-w-0',
                height ? 'overflow-y-auto' : '',
              ].filter(Boolean).join(' ')}
              style={height ? { height: `${height}px` } : undefined}
            >
              {children}
            </div>

            {/* Footer */}
            {footer && (
              <div className={[
                'flex', 'items-center', 'gap-1',
                'px-3', 'sm:px-4', 'py-1.5',
                'border-t-[length:var(--border-width-thin)]',
                'border-t-solid', 'border-t-ink-light',
                'min-h-[40px]',
                'flex-wrap',
                'w-full',
              ].join(' ')}>
                {/* Action (Refresh/Stop) Button */}
                <ActionButton
                  isActive={footer.isActionActive}
                  isLoading={footer.isActionLoading}
                  onStateChange={footer.onActionStateChange}
                  onTrigger={footer.onActionTrigger}
                  onAbort={footer.onActionAbort}
                  aria-label="Refresh"
                />

                {/* Add Button with Dropdown */}
                <AddDropdown
                  onAdd={footer.onAdd}
                />

                {/* Divider */}
                <span
                  className="inline-block h-4 w-px border-r border-r-solid border-r-ink-light self-center mx-1"
                  aria-hidden="true"
                />

                {/* Undo */}
                <IconButton
                  icon={UndoIcon}
                  onClick={footer.onUndo}
                  disabled={!footer.canUndo}
                  aria-label="Undo"
                />

                {/* Redo */}
                <IconButton
                  icon={RedoIcon}
                  onClick={footer.onRedo}
                  disabled={!footer.canRedo}
                  aria-label="Redo"
                />

                {/* Back */}
                <IconButton
                  icon={BackIcon}
                  onClick={footer.onVersionBack ?? footer.onBack}
                  disabled={!footer.versionState?.canGoBack}
                  aria-label="Back"
                />

                {/* Version indicator (interactive) */}
                {footer.versionState && (
                  <VersionIndicator
                    currentVersion={footer.versionState.currentVersion}
                    totalVersions={footer.versionState.totalVersions}
                    isOffLatest={footer.versionState.isOffLatest}
                  />
                )}

                {/* Forward */}
                <IconButton
                  icon={ForwardIcon}
                  onClick={footer.onVersionForward ?? footer.onForward}
                  disabled={!footer.versionState?.canGoForward}
                  aria-label="Forward"
                />

                {/* Spacer to push dropdowns to the right */}
                <div className="flex-1" />

                <Dropdown
                  options={roleOptions}
                  placeholder="Role…"
                  value={footer.roleValue}
                  onChange={footer.onRoleChange}
                  size="sm"
                  className="w-[110px]"
                />
                <Dropdown
                  options={modelOptions}
                  placeholder="Model…"
                  value={footer.modelValue}
                  onChange={footer.onModelChange}
                  size="sm"
                  className="-ml-[2px] z-[1]"
                />
              </div>
            )}
            {!isHidden && !isFolded && (
              <ResizeHandle onResize={handleResize} onResizeEnd={handleResizeEnd} />
            )}
          </>
        )}

        {/* ── Hidden overlay ── */}
        {isHidden && (
          <div className={HIDDEN_OVERLAY_CLASSES} />
        )}

        {/* ── Reorder moving overlay ── */}
        {isReorderMoving && (
          <div className={REORDER_OVERLAY_CLASSES} />
        )}
      </div>
    </CascadeProvider>
  );
}
