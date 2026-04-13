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
  onReorderClick?: () => void;
  isReorderMoving?: boolean;
  onReorderCancel?: () => void;

  /* Title editing */
  onTitleChange?: (title: string) => void;

  /* Actions */
  onClose?: () => void;
  onSave?: () => void;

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
  onReorderClick,
  isReorderMoving = false,
  onReorderCancel,
  onTitleChange,
  onClose,
  onSave,
  headerSlot,
}: BlockFrameProps) {
  const { folded = false, locked = false, hidden = false, height } = state;
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(title || '');
  const inputRef = useRef<HTMLInputElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  const isLocked = !!locked;
  const isHidden = !!hidden;
  const isFolded = !!folded;

  // No-op handler for when onStateChange is not provided
  const noopStateChange = () => {};
  const handleStateChange = onStateChange || noopStateChange;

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
      if (!onStateChange || !contentRef.current) return;
      const currentHeight = height ?? contentRef.current.offsetHeight;
      const scrollHeight = contentRef.current.scrollHeight;

      let nextHeight = currentHeight + deltaY;

      // Minimum height to keep block usable
      nextHeight = Math.max(60, nextHeight);

      // Max height: don't exceed scrollHeight to avoid blank space
      // If we are already at or above scrollHeight, don't allow increasing further
      if (deltaY > 0 && currentHeight >= scrollHeight) {
        return;
      }

      // Cap at scrollHeight when stretching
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

    // If we've resized back to (or beyond) the natural height, reset to auto (undefined)
    if (currentHeight && currentHeight >= scrollHeight) {
      onStateChange({ ...state, height: undefined });
    }
  }, [state, height, onStateChange]);

  // ── Built-in header (new API) ──
  const hasBuiltInHeader = !headerSlot && (type || title || onStateChange || onReorderClick);

  return (
    <div
      className={[
        'relative',
        'flex flex-col',
        'w-full',
        'min-w-0',
        isReorderMoving ? 'bg-pastel-peach shadow-md shadow-ink/15' : 'bg-surface-raised',
        'border-2 border-solid',
        isFolded ? 'border-b-0' : '',
        isReorderMoving ? 'border-ink' : (isLocked
          ? 'border-ink outline-2 outline-ink outline-offset-2'
          : 'border-ink-light'),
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
            state={{ locked: isLocked, hidden: isHidden, folded: isFolded, height }}
            onStateChange={(next) => handleStateChange(next as BlockFrameState)}
            showReorder={!!onReorderClick}
            onReorderClick={onReorderClick}
            isReorderMoving={isReorderMoving}
            onReorderCancel={onReorderCancel}
            showFold={true}
            onClose={onClose}
            onSave={onSave}
          />
        </div>
      )}

      {/* ── Legacy header slot ── */}
      {headerSlot && (
        <div className="border-b-[length:var(--border-width-thin)] border-b-solid border-b-ink-light">
          {headerSlot}
        </div>
      )}

      {/* ── Content (hidden when folded) ── */}
      {!isFolded && (
        <>
          <div
            ref={contentRef}
            className={[
              'p-4 sm:p-6 w-full min-w-0',
              height ? 'overflow-y-auto' : '',
            ].filter(Boolean).join(' ')}
            style={height ? { height: `${height}px` } : undefined}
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
