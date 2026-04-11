'use client';

import { useRouter } from 'next/navigation';
import Button from '@/ui/tier1/Button';
import Badge from '@/ui/tier1/Badge';
import type { BadgeVariant } from '@/ui/tier1/Badge';

const ArrowLeftIcon = (
  <svg className="h-full w-full" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
  </svg>
);

const variants: BadgeVariant[] = ['neutral', 'success', 'warning', 'error', 'marker'];

export default function BadgesPlayground() {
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
          <h1 className="text-4xl font-bold text-ink">Badges Playground</h1>
        </div>
      </div>

      {/* ── Variants ── */}
      <section>
        <h2 className="text-2xl font-bold mb-4 text-ink">Variants</h2>
        <div className="playground-gallery">
          <div className="card-surface p-6 flex items-center gap-4 flex-wrap">
            {variants.map((v) => (
              <Badge key={v} variant={v}>{v}</Badge>
            ))}
          </div>
        </div>
      </section>

      {/* ── Marker ── */}
      <section>
        <h2 className="text-2xl font-bold mb-4 text-ink">Marker — Subtle, No Background</h2>
        <div className="playground-gallery">
          <div className="card-surface p-6 flex flex-col gap-6">
            <div className="flex items-center gap-3">
              <span className="text-sm text-ink">Version:</span>
              <Badge variant="marker">v2.4.1</Badge>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm text-ink">Comments:</span>
              <Badge variant="marker">12</Badge>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm text-ink">Notifications:</span>
              <Badge variant="marker">3</Badge>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm text-ink">Build:</span>
              <Badge variant="marker">#482</Badge>
            </div>
          </div>
        </div>
      </section>

      {/* ── In Context ── */}
      <section>
        <h2 className="text-2xl font-bold mb-4 text-ink">In Context</h2>
        <div className="playground-gallery">
          <div className="card-surface p-6 flex flex-col gap-6">
            <div className="flex items-center gap-3">
              <span className="text-sm text-ink">Build status:</span>
              <Badge variant="success">Passing</Badge>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm text-ink">Deploy status:</span>
              <Badge variant="warning">In progress</Badge>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm text-ink">Test result:</span>
              <Badge variant="error">Failed</Badge>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm text-ink">Environment:</span>
              <Badge variant="neutral">Staging</Badge>
            </div>
          </div>
        </div>
      </section>

      {/* ── With Other Elements ── */}
      <section>
        <h2 className="text-2xl font-bold mb-4 text-ink">With Headings &amp; Buttons</h2>
        <div className="playground-gallery">
          <div className="card-surface p-6 flex flex-col gap-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <h3 className="text-lg font-bold text-ink">v2.4.1</h3>
                <Badge variant="success">Latest</Badge>
              </div>
              <Button variant="primary" size="sm">Update</Button>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <h3 className="text-lg font-bold text-ink">v2.3.0</h3>
                <Badge variant="neutral">Stable</Badge>
              </div>
              <Button variant="secondary" size="sm">View</Button>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <h3 className="text-lg font-bold text-ink">v2.5.0-beta</h3>
                <Badge variant="warning">Beta</Badge>
              </div>
              <Button variant="secondary" size="sm">Try it</Button>
            </div>
          </div>
        </div>
      </section>

      {/* ── Mixed Row ── */}
      <section>
        <h2 className="text-2xl font-bold mb-4 text-ink">Mixed Row</h2>
        <div className="playground-gallery">
          <div className="card-surface p-6 flex items-center gap-2 flex-wrap">
            <Badge variant="neutral">Draft</Badge>
            <Badge variant="success">Published</Badge>
            <Badge variant="warning">Review</Badge>
            <Badge variant="error">Rejected</Badge>
            <Badge variant="marker">v1.0</Badge>
            <Badge variant="marker">42</Badge>
          </div>
        </div>
      </section>
    </div>
  );
}
