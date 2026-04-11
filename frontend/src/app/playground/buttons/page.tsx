'use client';

import { useRouter } from 'next/navigation';
import Button from '@/ui/tier1/Button';

const PlusIcon = (
  <svg className="h-full w-full" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
  </svg>
);

const TrashIcon = (
  <svg className="h-full w-full" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M3 3h18" />
  </svg>
);

const ChevronRight = (
  <svg className="h-full w-full" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
  </svg>
);

const HeartIcon = (
  <svg className="h-full w-full" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
  </svg>
);

const BoltIcon = (
  <svg className="h-full w-full" fill="currentColor" viewBox="0 0 24 24">
    <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
  </svg>
);

const ArrowLeftIcon = (
  <svg className="h-full w-full" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
  </svg>
);

type TabId = 'buttons';

interface Tab {
  id: TabId;
  label: string;
}

const tabs: Tab[] = [
  { id: 'buttons', label: 'Buttons' },
];

export default function ButtonsPlayground() {
  const router = useRouter();

  return (
    <div className="canvas-workspace">
      {/* Header with back button and tabs */}
      <div className="mb-8">
        <div className="flex items-center gap-4 mb-6">
          <Button
            size="icon-md"
            variant="secondary"
            icon={ArrowLeftIcon}
            onClick={() => router.push('/playground')}
            aria-label="Back to playground menu"
          />
          <h1 className="text-4xl font-bold text-ink">Buttons Playground</h1>
        </div>

        {/* Tabs */}
        <div className="flex gap-3 border-b-[length:var(--border-width)] border-ink pb-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`px-5 py-3 font-bold text-sm border-b-[length:var(--border-width)] -mb-[3px] transition-colors ${
                tab.id === 'buttons'
                  ? 'border-ink text-ink bg-surface-raised'
                  : 'border-transparent text-ink-muted hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Variants ── */}
      <section>
        <h2 className="text-2xl font-bold mb-4 text-ink">Variants</h2>
        <div className="playground-gallery">
          <div className="card-surface p-6">
            <h3 className="text-sm font-mono text-ink-muted mb-4">variant=&quot;primary&quot;</h3>
            <Button variant="primary">Primary</Button>
          </div>
          <div className="card-surface p-6">
            <h3 className="text-sm font-mono text-ink-muted mb-4">variant=&quot;secondary&quot;</h3>
            <Button variant="secondary">Secondary</Button>
          </div>
          <div className="card-surface p-6">
            <h3 className="text-sm font-mono text-ink-muted mb-4">variant=&quot;ghost&quot;</h3>
            <Button variant="ghost">Ghost</Button>
          </div>
          <div className="card-surface p-6">
            <h3 className="text-sm font-mono text-ink-muted mb-4">variant=&quot;danger&quot;</h3>
            <Button variant="danger">Danger</Button>
          </div>
        </div>
      </section>

      {/* ── Text Button Sizes ── */}
      <section>
        <h2 className="text-2xl font-bold mb-4 text-ink">Text Button Sizes</h2>
        <div className="playground-gallery">
          <div className="card-surface p-6 flex items-end gap-6 flex-wrap">
            <div>
              <h3 className="text-xs font-mono text-ink-muted mb-3">size=&quot;sm&quot;</h3>
              <Button size="sm" variant="primary">Small</Button>
            </div>
            <div>
              <h3 className="text-xs font-mono text-ink-muted mb-3">size=&quot;md&quot;</h3>
              <Button size="md" variant="primary">Medium</Button>
            </div>
            <div>
              <h3 className="text-xs font-mono text-ink-muted mb-3">size=&quot;lg&quot;</h3>
              <Button size="lg" variant="primary">Large</Button>
            </div>
          </div>
        </div>
      </section>

      {/* ── Aspect Ratio Variants ── */}
      <section>
        <h2 className="text-2xl font-bold mb-4 text-ink">Aspect Ratios</h2>
        <div className="playground-gallery">
          <div className="card-surface p-6 flex items-center gap-6 flex-wrap">
            <div>
              <h3 className="text-xs font-mono text-ink-muted mb-3">size=&quot;wide&quot; — pill bar</h3>
              <Button size="wide" variant="secondary" iconRight={ChevronRight}>
                Continue to checkout
              </Button>
            </div>
            <div>
              <h3 className="text-xs font-mono text-ink-muted mb-3">size=&quot;tall&quot; — vertical action</h3>
              <Button size="tall" variant="primary" icon={HeartIcon}>
                Favorite
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* ── Icon-Only Buttons (Square) ── */}
      <section>
        <h2 className="text-2xl font-bold mb-4 text-ink">Icon-Only (Square)</h2>
        <div className="playground-gallery">
          <div className="card-surface p-6 flex items-center gap-6">
            <div className="text-center">
              <h3 className="text-xs font-mono text-ink-muted mb-3">icon-sm</h3>
              <div className="flex gap-3">
                <Button size="icon-sm" variant="primary" icon={PlusIcon} aria-label="Add" />
                <Button size="icon-sm" variant="secondary" icon={TrashIcon} aria-label="Delete" />
                <Button size="icon-sm" variant="danger" icon={TrashIcon} aria-label="Delete" />
              </div>
            </div>
            <div className="text-center">
              <h3 className="text-xs font-mono text-ink-muted mb-3">icon-md</h3>
              <div className="flex gap-3">
                <Button size="icon-md" variant="primary" icon={PlusIcon} aria-label="Add" />
                <Button size="icon-md" variant="secondary" icon={HeartIcon} aria-label="Favorite" />
                <Button size="icon-md" variant="danger" icon={TrashIcon} aria-label="Delete" />
              </div>
            </div>
            <div className="text-center">
              <h3 className="text-xs font-mono text-ink-muted mb-3">icon-lg</h3>
              <div className="flex gap-3">
                <Button size="icon-lg" variant="primary" icon={BoltIcon} aria-label="Quick action" />
                <Button size="icon-lg" variant="secondary" icon={HeartIcon} aria-label="Favorite" />
                <Button size="icon-lg" variant="danger" icon={TrashIcon} aria-label="Delete" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Loading State ── */}
      <section>
        <h2 className="text-2xl font-bold mb-4 text-ink">Loading State</h2>
        <div className="playground-gallery">
          <div className="card-surface p-6 flex items-center gap-4 flex-wrap">
            <Button variant="primary" isLoading>
              Saving…
            </Button>
            <Button variant="secondary" isLoading>
              Loading…
            </Button>
            <Button size="icon-md" variant="primary" isLoading aria-label="Loading" />
            <Button size="icon-lg" variant="danger" isLoading aria-label="Loading" />
          </div>
        </div>
      </section>

      {/* ── With Icons ── */}
      <section>
        <h2 className="text-2xl font-bold mb-4 text-ink">With Icons</h2>
        <div className="playground-gallery">
          <div className="card-surface p-6 flex items-center gap-4 flex-wrap">
            <Button
              variant="primary"
              iconLeft={PlusIcon}
            >
              Add Item
            </Button>
            <Button
              variant="secondary"
              iconRight={ChevronRight}
            >
              Next
            </Button>
            <Button
              variant="danger"
              iconLeft={TrashIcon}
            >
              Delete
            </Button>
            <Button
              size="wide"
              variant="primary"
              iconRight={BoltIcon}
            >
              Quick Action
            </Button>
          </div>
        </div>
      </section>

      {/* ── Disabled State ── */}
      <section>
        <h2 className="text-2xl font-bold mb-4 text-ink">Disabled State</h2>
        <div className="playground-gallery">
          <div className="card-surface p-6 flex items-center gap-4 flex-wrap">
            <Button variant="primary" disabled>
              Primary
            </Button>
            <Button variant="secondary" disabled>
              Secondary
            </Button>
            <Button variant="ghost" disabled>
              Ghost
            </Button>
            <Button variant="danger" disabled>
              Danger
            </Button>
            <Button size="icon-md" variant="primary" icon={PlusIcon} disabled aria-label="Add" />
            <Button size="icon-md" variant="danger" icon={TrashIcon} disabled aria-label="Delete" />
          </div>
        </div>
      </section>

      {/* ── Mixed Gallery ── */}
      <section>
        <h2 className="text-2xl font-bold mb-4 text-ink">Mixed Gallery</h2>
        <div className="playground-gallery">
          <div className="card-surface p-6 flex items-center gap-4 flex-wrap">
            <Button size="icon-sm" variant="primary" icon={PlusIcon} aria-label="Add" />
            <Button size="icon-md" variant="secondary" icon={HeartIcon} aria-label="Like" />
            <Button size="sm" variant="primary">Save</Button>
            <Button size="md" variant="secondary" iconRight={ChevronRight}>Next</Button>
            <Button size="lg" variant="danger" iconLeft={TrashIcon}>Delete</Button>
            <Button size="icon-lg" variant="primary" icon={BoltIcon} aria-label="Quick action" />
            <Button size="wide" variant="primary" iconRight={BoltIcon}>Activate Now</Button>
            <Button size="tall" variant="secondary" icon={HeartIcon}>Love</Button>
          </div>
        </div>
      </section>
    </div>
  );
}
