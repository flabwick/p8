'use client';

import React from 'react';
import ModalBackdrop from './ModalBackdrop';
import IconButton from './IconButton';

const CloseIcon = (
  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const TrashIcon = (
  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
  </svg>
);

export interface ConfirmDeleteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title?: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
  isLoading?: boolean;
}

export default function ConfirmDeleteModal({
  isOpen,
  onClose,
  onConfirm,
  title = "Delete Card",
  message = "Are you sure you want to delete this card? This action cannot be undone and will remove all block content within the card.",
  confirmText = "Delete",
  cancelText = "Cancel",
  isLoading = false,
}: ConfirmDeleteModalProps) {
  const handleConfirm = () => {
    if (!isLoading) {
      onConfirm();
    }
  };

  if (!isOpen) return null;

  return (
    <ModalBackdrop isOpen={isOpen} onClose={onClose} role="alertdialog">
      <div className="p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="flex-shrink-0 w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
              <div className="text-red-600">
                {TrashIcon}
              </div>
            </div>
            <h2 className="text-lg font-semibold text-ink">
              {title}
            </h2>
          </div>
          <IconButton
            icon={CloseIcon}
            onClick={onClose}
            aria-label="Close dialog"
            className="text-ink-light hover:text-ink"
          />
        </div>

        {/* Message */}
        <p className="text-sm text-ink-light mb-6 leading-relaxed">
          {message}
        </p>

        {/* Actions */}
        <div className="flex gap-3 justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className={[
              'px-4 py-2 text-sm font-medium',
              'bg-surface border-2 border-solid border-ink text-ink',
              'shadow-hard-sm hover:translate-x-[1px] hover:translate-y-[1px]',
              'disabled:opacity-50 disabled:cursor-not-allowed',
              'transition-transform'
            ].join(' ')}
          >
            {cancelText}
          </button>
          
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isLoading}
            className={[
              'px-4 py-2 text-sm font-medium',
              'bg-red-500 border-2 border-solid border-red-600 text-white',
              'shadow-hard-sm hover:translate-x-[1px] hover:translate-y-[1px]',
              'disabled:opacity-50 disabled:cursor-not-allowed',
              'transition-transform',
              'flex items-center gap-2'
            ].join(' ')}
          >
            {isLoading && (
              <svg 
                className="animate-spin h-4 w-4" 
                fill="none" 
                viewBox="0 0 24 24"
              >
                <circle 
                  className="opacity-25" 
                  cx="12" 
                  cy="12" 
                  r="10" 
                  stroke="currentColor" 
                  strokeWidth="4"
                />
                <path 
                  className="opacity-75" 
                  fill="currentColor" 
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
            )}
            {confirmText}
          </button>
        </div>
      </div>
    </ModalBackdrop>
  );
}
