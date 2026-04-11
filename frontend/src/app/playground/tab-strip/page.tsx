'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import Button from '@/ui/tier1/Button';
import TabStrip from '@/ui/tier2/TabStrip';
import type { TabItem } from '@/ui/tier2/TabStrip';

const ArrowLeftIcon = (
  <svg className="h-full w-full" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
  </svg>
);

const tabs: TabItem[] = [
  { id: 'content', label: 'Content' },
  { id: 'settings', label: 'Settings' },
  { id: 'preview', label: 'Preview' },
];

const tabsWithCounts: TabItem[] = [
  { id: 'all', label: 'All', count: 42 },
  { id: 'active', label: 'Active', count: 12 },
  { id: 'archived', label: 'Archived', count: 30 },
];

export default function TabStripPlayground() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('content');
  const [activeTab2, setActiveTab2] = useState('all');

  return (
    <div className="canvas-workspace">
      <div className="mb-8">
        <div className="flex items-center gap-4 mb-6">
          <Button
            size="icon-md"
            variant="secondary"
            icon={ArrowLeftIcon}
            onClick={() => router.push('/playground')}
            aria-label="Back to playground menu"
          />
          <h1 className="text-4xl font-bold text-ink">TabStrip Playground</h1>
        </div>
      </div>

      {/* ── Basic Tabs ── */}
      <section>
        <h2 className="text-2xl font-bold mb-4 text-ink">Basic Tabs</h2>
        <div className="playground-gallery">
          <div className="card-surface">
            <TabStrip tabs={tabs} activeId={activeTab} onSelect={setActiveTab} />
            <div className="p-6 bg-surface-raised border-t border-t-[length:var(--border-width-thin)] border-t-solid border-t-ink-light">
              {activeTab === 'content' && (
                <p className="text-sm text-ink">Content panel — edit your text, code, or data here.</p>
              )}
              {activeTab === 'settings' && (
                <p className="text-sm text-ink">Settings panel — configure block behavior and appearance.</p>
              )}
              {activeTab === 'preview' && (
                <p className="text-sm text-ink">Preview panel — see how your block renders in context.</p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ── Tabs With Counts ── */}
      <section>
        <h2 className="text-2xl font-bold mb-4 text-ink">Tabs With Counts</h2>
        <div className="playground-gallery">
          <div className="card-surface">
            <TabStrip tabs={tabsWithCounts} activeId={activeTab2} onSelect={setActiveTab2} />
            <div className="p-6 bg-surface-raised border-t border-t-[length:var(--border-width-thin)] border-t-solid border-t-ink-light">
              {activeTab2 === 'all' && (
                <p className="text-sm text-ink">All items — {tabsWithCounts.reduce((sum, t) => sum + (t.count || 0), 0)} total.</p>
              )}
              {activeTab2 === 'active' && (
                <p className="text-sm text-ink">Active items — currently in use or being edited.</p>
              )}
              {activeTab2 === 'archived' && (
                <p className="text-sm text-ink">Archived items — stored but not actively used.</p>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
