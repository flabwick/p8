import React, { useState, useRef, useEffect, useCallback } from 'react';
import HeaderActions from '@/ui/tier2/HeaderActions';
import ResizeHandle from '@/ui/tier1/ResizeHandle';
import type { ElementState } from '@/ui/types';
import { defaultElementState, HEADER_CLASSES, TITLE_CLASSES } from '@/ui/types';
import {
  HIDDEN_OVERLAY_CLASSES,
  REORDER_OVERLAY_CLASSES,
} from '@/ui/types';

export interface BlockFrameState extends ElementState {}

export interface BlockFrameProps {
  /** Unique identifier for reorder tracking */
  id?: string;
  /** Display title shown in the header */
  title?: string;
  /** Type label badge (e.g. "Text", "Code", "Image") */
  type?: string;
  children: React.ReactNode;
  className?: string;
  state?: BlockFrameState;
  onStateChange?: (state: BlockFrameState) => void;

  /* Reorder */
  reorderTrigger?: React.ReactNode;
  isReorderMoving?: boolean;
  isMoving?: boolean;

  /* Title editing */
  onTitleChange?: (title: string) => void;

  /* Actions */
  onClose?: () => void;
  onSave?: () => void;
  /** Whether this block is saved to shelf */
  isSaved?: boolean;
  /** Callback when save state changes */
  onSavedChange?: (saved: boolean) => void;

  /* ── Legacy: pass a custom header node (e.g. BlockHeader) ── */
  headerSlot?: React.ReactNode;
}

export default function BlockFrame({
  id,
  title,
  type,
  children,
  className = '',
  state = defaultElementState,
  onStateChange,
  reorderTrigger,
  isReorderMoving = false,
  isMoving = false,
  onTitleChange,
  onClose,
  onSave,
  isSaved = false,
  onSavedChange,
  headerSlot,
}: BlockFrameProps) {
  const { locked = false, hidden = false } = state;
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(title || '');
  const [localHeight, setLocalHeight] = useState<number | undefined>(undefined);
  const [localFolded, setLocalFolded] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  const isLocked = !!locked;
  const isHidden = !!hidden;
  const isFolded = localFolded;

  // No-op handler for when onStateChange is not provided
  const noopStateChange = () => {};
  const handleStateChange = onStateChange || noopStateChange;

  // Initialize local folded state from props
  useEffect(() => {
    if (state?.folded !== undefined && state.folded !== localFolded) {
      setLocalFolded(state.folded);
    }
  }, [state?.folded, localFolded]);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  useEffect(() => {
    setEditTitle(title || '');
  }, [title]);

  const handleTitleClick = useCallback(() => {
    if (onTitleChange) {
      setIsEditing(true);
    }
  }, [onTitleChange]);

  const commitTitle = useCallback(() => {
    setIsEditing(false);
    if (onTitleChange && editTitle.trim()) {
      onTitleChange(editTitle.trim());
    }
  }, [onTitleChange, editTitle]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        commitTitle();
      } else if (e.key === 'Escape') {
        setIsEditing(false);
        setEditTitle(title || '');
      }
    },
    [commitTitle, title],
  );

  const handleResize = useCallback(
    (deltaY: number) => {
      if (!contentRef.current) return;
      const currentHeight = localHeight ?? contentRef.current.offsetHeight;

      let nextHeight = currentHeight + deltaY;

      // Minimum height of about two lines of text (~80px)
      nextHeight = Math.max(80, nextHeight);

      // No maximum height limit - allow unlimited expansion
      // Users should always be able to expand blocks

      if (nextHeight !== localHeight) {
        setLocalHeight(nextHeight);
      }
    },
    [localHeight]
  );

  const handleResizeEnd = useCallback(() => {
    if (!contentRef.current) return;
    const currentHeight = localHeight;
    const scrollHeight = contentRef.current.scrollHeight;

    // If we've resized back to approximately the natural content height, reset to auto (undefined)
    // Allow some tolerance (within 10px) to account for padding/borders
    if (currentHeight && currentHeight >= scrollHeight - 10 && currentHeight <= scrollHeight + 10) {
      setLocalHeight(undefined);
    }
  }, [localHeight]);

  const handleFoldToggle = useCallback(() => {
    const newFolded = !localFolded;
    setLocalFolded(newFolded);
    
    // Persist folding state to parent if onStateChange is provided
    if (onStateChange) {
      handleStateChange({ ...state, folded: newFolded });
    }
  }, [localFolded, state, onStateChange, handleStateChange]);

  // ── Built-in header (new API) ──
  const hasBuiltInHeader = !headerSlot && (type || title || onStateChange || reorderTrigger);

  return (
    <div
      className={[
        'relative',
        'flex flex-col',
        'w-full',
        'min-w-0',
        isReorderMoving ? 'bg-red-50 shadow-md shadow-red-900/10' : 'bg-surface-raised',
        'border-2 border-solid',
        isFolded ? 'border-b-0' : '',
        isReorderMoving ? 'border-red-400' : (isMoving ? 'border-ink' : (isLocked
          ? 'border-ink outline-2 outline-ink outline-offset-2'
          : 'border-ink-light')),
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {/* ── Header ── */}
      {hasBuiltInHeader && (
        <div className={HEADER_CLASSES}>
          {/* Type badge */}
          {type && (
            <span className={[
              'shrink-0',
              'px-1.5', 'py-0.5',
              'text-[10px]', 'font-bold', 'uppercase', 'tracking-wider',
              'text-ink-muted',
              'bg-surface-deep',
              'border', 'border-solid', 'border-ink-light',
            ].join(' ')}>
              {type}
            </span>
          )}

          {/* Title */}
          {title && (
            isEditing ? (
              <input
                ref={inputRef}
                type="text"
                className={TITLE_CLASSES}
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                onBlur={commitTitle}
                onKeyDown={handleKeyDown}
              />
            ) : (
              <span
                className={TITLE_CLASSES}
                title={title}
                onClick={handleTitleClick}
                style={{ cursor: onTitleChange ? 'pointer' : 'default' }}
              >
                {title}
              </span>
            )
          )}

          {/* Actions: lock, eye, reorder, fold — or moving badge + cancel */}
          <HeaderActions
            state={{ locked: isLocked, hidden: isHidden, folded: isFolded }}
            onStateChange={(next) => {
              // HeaderActions returns complete state object, we just need to preserve our local fold state
              handleStateChange(next as BlockFrameState);
            }}
            onFoldToggle={handleFoldToggle}
            reorderTrigger={reorderTrigger}
            isReorderMoving={isReorderMoving}
            showFold={true}
            onClose={onClose}
            onSave={onSave}
            isSaved={isSaved}
          />
        </div>
      )}

      {/* ── Legacy header slot ── */}
      {headerSlot && (
        <div className="border-b-[length:var(--border-width-thin)] border-b-solid border-b-ink-light">
          {headerSlot}
        </div>
      )}

      {/* Content (hidden when folded) */}
      {!isFolded && (
        <>
          <div
            ref={contentRef}
            className={[
              'p-4 sm:p-6 w-full min-w-0',
              localHeight ? 'overflow-y-auto' : '',
            ].filter(Boolean).join(' ')}
            style={localHeight ? { height: `${localHeight}px` } : undefined}
          >
            {children}
          </div>
          {!isHidden && !isLocked && !isReorderMoving && (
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
  );
}
