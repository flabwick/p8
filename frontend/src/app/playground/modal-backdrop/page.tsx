'use client';

import { useRouter } from 'next/navigation';
import { useState, useCallback } from 'react';
import Button from '@/ui/tier1/Button';
import ModalBackdrop from '@/ui/tier1/ModalBackdrop';

const ArrowLeftIcon = (
  <svg className="h-full w-full" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
  </svg>
);

const AlertTriangleIcon = (
  <svg className="h-full w-full" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
  </svg>
);

const TrashIcon = (
  <svg className="h-full w-full" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M3 3h18" />
  </svg>
);

export default function ModalBackdropPlayground() {
  const router = useRouter();
  const [basicOpen, setBasicOpen] = useState(true);
  const [alertOpen, setAlertOpen] = useState(false);

  const handleBasicClose = useCallback(() => setBasicOpen(false), []);
  const handleAlertClose = useCallback(() => setAlertOpen(false), []);

  return (
    <div className="canvas-workspace">
      {/* Header with back button */}
      <div className="mb-8">
        <div className="flex items-center gap-4 mb-6">
          <Button
            size="icon-md"
            variant="secondary"
            icon={ArrowLeftIcon}
            onClick={() => router.push('/playground')}
            aria-label="Back to playground menu"
          />
          <h1 className="text-4xl font-bold text-ink">ModalBackdrop Playground</h1>
        </div>
      </div>

      {/* Background content — visible behind the dim overlay */}
      <section>
        <h2 className="text-2xl font-bold mb-4 text-ink">Background Content</h2>
        <div className="playground-gallery">
          <div className="card-surface p-6 flex flex-col gap-4">
            <p className="text-sm text-ink-muted">
              This content sits behind the modal backdrop. A dim overlay is already covering the screen
              with a <code className="font-mono text-xs bg-surface-deep px-1.5 py-0.5">role=&quot;dialog&quot;</code> modal open by default.
            </p>
            <p className="text-sm text-ink-muted">
              Click outside the modal or press <kbd className="font-mono text-xs bg-surface-deep px-1.5 py-0.5">ESC</kbd> to dismiss it.
            </p>
            {!basicOpen && (
              <Button variant="primary" onClick={() => setBasicOpen(true)}>
                Re-open Dialog
              </Button>
            )}
          </div>
          <div className="card-surface p-6 flex flex-col gap-3">
            <h3 className="text-sm font-bold text-ink">Scroll Lock Test</h3>
            <p className="text-sm text-ink-muted">
              While the modal is open, the body scroll is locked. Close it to verify.
            </p>
            <div className="flex gap-3">
              <Button variant="secondary" size="sm" onClick={() => setAlertOpen(true)}>
                Open Alert Dialog
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* ── Basic Dialog (open by default) ── */}
      <ModalBackdrop isOpen={basicOpen} onClose={handleBasicClose} role="dialog">
        <div className="flex flex-col gap-4">
          <h2 className="text-xl font-bold text-ink">Confirm Action</h2>
          <p className="text-sm text-ink-muted">
            Are you sure you want to proceed? This action will update your workspace.
          </p>
          <div className="flex gap-3 justify-end">
            <Button variant="ghost" onClick={handleBasicClose}>Cancel</Button>
            <Button variant="primary" onClick={handleBasicClose}>Confirm</Button>
          </div>
        </div>
      </ModalBackdrop>

      {/* ── Alert Dialog ── */}
      <ModalBackdrop isOpen={alertOpen} onClose={handleAlertClose} role="alertdialog">
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <span className="h-6 w-6 text-primary">{AlertTriangleIcon}</span>
            <h2 className="text-xl font-bold text-ink">Delete Branch</h2>
          </div>
          <p className="text-sm text-ink-muted">
            This will permanently overwrite the <code className="font-mono text-xs bg-surface-deep px-1.5 py-0.5">main</code> branch.
            This action cannot be undone. You have reached the 3-hop limit.
          </p>
          <div className="flex gap-3 justify-end">
            <Button variant="ghost" onClick={handleAlertClose}>Cancel</Button>
            <Button variant="danger" iconLeft={TrashIcon} onClick={handleAlertClose}>Delete Branch</Button>
          </div>
        </div>
      </ModalBackdrop>
    </div>
  );
}
