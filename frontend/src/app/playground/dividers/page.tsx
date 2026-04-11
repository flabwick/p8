'use client';

import { useRouter } from 'next/navigation';
import Button from '@/ui/tier1/Button';
import Divider from '@/ui/tier1/Divider';

const ArrowLeftIcon = (
  <svg className="h-full w-full" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
  </svg>
);

export default function DividersPlayground() {
  const router = useRouter();

  return (
    <div className="canvas-workspace">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-4 mb-6">
          <Button
            size="icon-md"
            variant="secondary"
            icon={ArrowLeftIcon}
            onClick={() => router.push('/playground')}
            aria-label="Back to playground menu"
          />
          <h1 className="text-4xl font-bold text-ink">Dividers Playground</h1>
        </div>
      </div>

      {/* ── Horizontal ── */}
      <section>
        <h2 className="text-2xl font-bold mb-4 text-ink">Horizontal</h2>
        <div className="playground-gallery">
          <div className="card-surface p-6 flex flex-col gap-6">
            <div>
              <p className="text-sm text-ink-muted mb-4">Default horizontal divider</p>
              <Divider />
            </div>
            <div>
              <p className="text-sm text-ink-muted mb-4">With custom margin</p>
              <Divider className="my-8" />
            </div>
          </div>
        </div>
      </section>

      {/* ── Vertical ── */}
      <section>
        <h2 className="text-2xl font-bold mb-4 text-ink">Vertical</h2>
        <div className="playground-gallery">
          <div className="card-surface p-6 flex items-center gap-4">
            <span className="text-sm text-ink">Item A</span>
            <Divider orientation="vertical" />
            <span className="text-sm text-ink">Item B</span>
            <Divider orientation="vertical" />
            <span className="text-sm text-ink">Item C</span>
          </div>
        </div>
      </section>

      {/* ── Section Separation ── */}
      <section>
        <h2 className="text-2xl font-bold mb-4 text-ink">Section Separation</h2>
        <div className="playground-gallery">
          <div className="card-surface p-6 flex flex-col gap-4">
            <div>
              <h3 className="text-sm font-bold text-ink mb-2">Account Settings</h3>
              <p className="text-sm text-ink-muted">Manage your profile and preferences.</p>
            </div>
            <Divider />
            <div>
              <h3 className="text-sm font-bold text-ink mb-2">Notifications</h3>
              <p className="text-sm text-ink-muted">Choose what updates you receive.</p>
            </div>
            <Divider />
            <div>
              <h3 className="text-sm font-bold text-ink mb-2">Privacy</h3>
              <p className="text-sm text-ink-muted">Control who can see your information.</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Toolbar ── */}
      <section>
        <h2 className="text-2xl font-bold mb-4 text-ink">Toolbar Layout</h2>
        <div className="playground-gallery">
          <div className="card-surface p-4 flex items-center gap-2">
            <Button variant="primary" size="sm">Save</Button>
            <Button variant="secondary" size="sm">Cancel</Button>
            <Divider orientation="vertical" />
            <Button variant="ghost" size="sm">Reset</Button>
            <Divider orientation="vertical" />
            <Button variant="ghost" size="icon-sm" aria-label="Settings">
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
