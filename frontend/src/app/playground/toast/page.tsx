'use client';

import { useRouter } from 'next/navigation';
import { useState, useCallback } from 'react';
import Button from '@/ui/tier1/Button';
import { ToastManager, useToast } from '@/ui/tier1/Toast';

const ArrowLeftIcon = (
  <svg className="h-full w-full" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
  </svg>
);

function ToastDemoInner() {
  const { toast, dismissAll } = useToast();
  const [duration, setDuration] = useState(4000);

  const fireSuccess = useCallback(() => {
    toast('Workspace saved successfully.', { type: 'success', duration });
  }, [toast, duration]);

  const fireWarn = useCallback(() => {
    toast('You are approaching the 3-hop limit.', { type: 'warn', duration });
  }, [toast, duration]);

  const fireError = useCallback(() => {
    toast('Failed to sync: connection timed out.', { type: 'error', duration });
  }, [toast, duration]);

  const fireInfo = useCallback(() => {
    toast('A new version is available.', { type: 'info', duration });
  }, [toast, duration]);

  const fireStack = useCallback(() => {
    toast('First toast', { type: 'info', duration });
    setTimeout(() => toast('Second toast', { type: 'success', duration }), 300);
    setTimeout(() => toast('Third toast', { type: 'warn', duration }), 600);
  }, [toast, duration]);

  const router = useRouter();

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
          <h1 className="text-4xl font-bold text-ink">Toast Playground</h1>
        </div>
      </div>

      {/* ── Types ── */}
      <section>
        <h2 className="text-2xl font-bold mb-4 text-ink">Types</h2>
        <div className="playground-gallery">
          <div className="card-surface p-6 flex flex-col gap-4">
            <p className="text-sm text-ink-muted">
              Each type uses a colored left accent bar, icon, and matching shadow.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button variant="primary" onClick={fireSuccess}>Success</Button>
              <Button variant="secondary" onClick={fireWarn}>Warning</Button>
              <Button variant="danger" onClick={fireError}>Error</Button>
              <Button variant="secondary" onClick={fireInfo}>Info</Button>
            </div>
          </div>
        </div>
      </section>

      {/* ── Stacking ── */}
      <section>
        <h2 className="text-2xl font-bold mb-4 text-ink">Stacking</h2>
        <div className="playground-gallery">
          <div className="card-surface p-6 flex flex-col gap-4">
            <p className="text-sm text-ink-muted">
              Multiple toasts stack at the bottom-right with a small offset between each.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button variant="primary" onClick={fireStack}>Fire 3 Toasts</Button>
              <Button variant="ghost" onClick={dismissAll}>Dismiss All</Button>
            </div>
          </div>
        </div>
      </section>

      {/* ── Duration ── */}
      <section>
        <h2 className="text-2xl font-bold mb-4 text-ink">Auto-Dismiss Duration</h2>
        <div className="playground-gallery">
          <div className="card-surface p-6 flex flex-col gap-4">
            <p className="text-sm text-ink-muted">
              Hover pauses the timer. Set to <code className="font-mono text-xs bg-surface-deep px-1.5 py-0.5">0</code> for no auto-dismiss.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <label className="text-sm text-ink-muted">Duration (ms):</label>
              <input
                type="number"
                value={duration}
                min={0}
                step={500}
                onChange={(e) => setDuration(Math.max(0, Number(e.target.value)))}
                className="w-24 px-3 py-2 text-sm border-2 border-solid border-ink bg-surface-raised font-sans"
              />
              <Button variant="primary" onClick={fireInfo}>Test Duration</Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default function ToastPlayground() {
  return (
    <ToastManager>
      <ToastDemoInner />
    </ToastManager>
  );
}
