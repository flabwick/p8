'use client';

import React, { useEffect, useRef, useCallback } from 'react';

export type ModalRole = 'dialog' | 'alertdialog';

export interface ModalBackdropProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  role?: ModalRole;
  className?: string;
}

const REST_SHADOW = 3;
const ACTIVE_SHADOW = 0;

export default function ModalBackdrop({
  isOpen,
  onClose,
  children,
  role = 'dialog',
  className = '',
}: ModalBackdropProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const handleClose = useCallback(() => {
    onClose();
  }, [onClose]);

  // Save previous focus and trap focus inside modal
  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;

    // Scroll lock
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Focus the modal container
    const focusableElements = modalRef.current?.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    const firstFocusable = focusableElements?.[0];
    firstFocusable?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      previousFocusRef.current?.focus();
    };
  }, [isOpen]);

  // ESC key dismiss
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleClose();
        return;
      }

      // Focus trap: Tab cycling
      if (e.key === 'Tab') {
        const modal = modalRef.current;
        if (!modal) return;

        const focusableElements = Array.from(
          modal.querySelectorAll<HTMLElement>(
            'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
          )
        );

        if (focusableElements.length === 0) return;

        const firstEl = focusableElements[0];
        const lastEl = focusableElements[focusableElements.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === firstEl) {
            e.preventDefault();
            lastEl.focus();
          }
        } else {
          if (document.activeElement === lastEl) {
            e.preventDefault();
            firstEl.focus();
          }
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, handleClose]);

  // Click outside to dismiss
  const handleOverlayClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === overlayRef.current) {
      handleClose();
    }
  };

  if (!isOpen) return null;

  const palette = {
    face: 'bg-surface-raised',
    edgeColor: 'var(--color-ink)',
    border: 'border-ink',
  };

  const restShadow = `${REST_SHADOW}px ${REST_SHADOW}px 0 0 ${palette.edgeColor}`;
  const activeShadow = `${ACTIVE_SHADOW}px ${ACTIVE_SHADOW}px 0 0 ${palette.edgeColor}`;
  const pressTravel = REST_SHADOW - ACTIVE_SHADOW;

  return (
    <div
      ref={overlayRef}
      className={['modal-backdrop', className].filter(Boolean).join(' ')}
      onClick={handleOverlayClick}
      role="presentation"
    >
      <div
        ref={modalRef}
        role={role}
        aria-modal="true"
        className={[
          'modal-panel',
          'relative w-full max-w-lg',
          'border-2 border-solid',
          palette.face,
          palette.border,
        ]
          .filter(Boolean)
          .join(' ')}
        style={
          {
            boxShadow: restShadow,
            '--btn-shadow-active': activeShadow,
            '--btn-travel': `${pressTravel}px`,
          } as React.CSSProperties
        }
      >
        {children}
      </div>
    </div>
  );
}
