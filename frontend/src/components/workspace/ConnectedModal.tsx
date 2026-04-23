'use client';

import React from 'react';
import ModalBackdrop from '@/ui/tier1/ModalBackdrop';
import { useUIStore } from '@/stores/uiStore';

export default function ConnectedModal() {
  const modal = useUIStore((state) => state.modal);
  const closeModal = useUIStore((state) => state.closeModal);

  if (!modal) return null;

  const { title, message, onConfirm, confirmLabel = 'Confirm' } = modal;

  const handleConfirm = () => {
    onConfirm();
    closeModal();
  };

  return (
    <ModalBackdrop
      isOpen={!!modal}
      onClose={closeModal}
      role="alertdialog"
      className="flex items-center justify-center p-4 z-[400]"
    >
      <div className="p-6">
        <h3 className="text-xl font-bold text-ink mb-3">{title}</h3>
        <p className="text-ink-muted mb-6">{message}</p>
        
        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={closeModal}
            className="px-4 py-2 border-2 border-solid border-ink font-bold hover:bg-state-hover/20 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="px-4 py-2 bg-primary text-surface-raised border-2 border-solid border-ink font-bold shadow-hard-sm hover:translate-x-[1px] hover:translate-y-[1px] transition-transform active:translate-x-[2px] active:translate-y-[2px]"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </ModalBackdrop>
  );
}
