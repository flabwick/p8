/**
 * BlockHeader — backward-compatible wrapper around HeaderActions.
 *
 * New code should use BlockFrame directly (which has a built-in header).
 * This component exists for legacy code that passes `headerSlot` to BlockFrame.
 *
 * @deprecated Use <BlockFrame type="..." title="..." /> directly instead.
 */
import React, { useState, useRef, useEffect, useCallback } from 'react';
import Badge from '@/ui/tier1/Badge';
import HeaderActions from '@/ui/tier2/HeaderActions';
import type { BadgeVariant } from '@/ui/tier1/Badge';
import type { BlockFrameState } from '@/ui/tier2/BlockFrame';
import { HEADER_CLASSES, TITLE_CLASSES } from '@/ui/types';

export interface BlockHeaderProps {
  type: string;
  title?: string;
  stateIndicators?: Array<{ label: string; variant: BadgeVariant }>;
  state?: BlockFrameState;
  onStateChange?: (state: BlockFrameState) => void;
  className?: string;

  /* Reorder */
  onReorderClick?: () => void;
  isReorderMoving?: boolean;
  onReorderCancel?: () => void;

  /* Title editing */
  onTitleChange?: (title: string) => void;

  /* Actions */
  onClose?: () => void;
  onSave?: () => void;
}

export default function BlockHeader({
  type,
  title,
  stateIndicators = [],
  state = { locked: false, hidden: false, folded: false },
  onStateChange,
  className = '',
  onReorderClick,
  isReorderMoving = false,
  onReorderCancel,
  onTitleChange,
  onClose,
  onSave,
}: BlockHeaderProps) {
  const { locked = false, hidden = false, folded = false } = state;
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(title || '');
  const inputRef = useRef<HTMLInputElement>(null);

  const noop = () => {};
  const handleChange = onStateChange || noop;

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

  return (
    <div className={[HEADER_CLASSES, className].filter(Boolean).join(' ')}>
      {/* Type badge */}
      <Badge variant="neutral">{type}</Badge>

      {/* State indicator badges */}
      {stateIndicators.map((ind) => (
        <Badge key={ind.label} variant={ind.variant}>{ind.label}</Badge>
      ))}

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
            className={`${TITLE_CLASSES} editable-title`}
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
        state={state}
        onStateChange={(next) => handleChange(next as BlockFrameState)}
        showReorder={!!onReorderClick}
        onReorderClick={onReorderClick}
        isReorderMoving={isReorderMoving}
        onReorderCancel={onReorderCancel}
        showFold={true}
        onClose={onClose}
        onSave={onSave}
      />
    </div>
  );
}
