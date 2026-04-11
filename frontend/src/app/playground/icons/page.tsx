'use client';

import { useRouter } from 'next/navigation';
import Button from '@/ui/tier1/Button';
import Icon from '@/ui/tier1/Icon';

const ArrowLeftIcon = (
  <svg className="h-full w-full" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
  </svg>
);

type TabId = 'sizes' | 'names' | 'custom';

interface Tab {
  id: TabId;
  label: string;
}

const tabs: Tab[] = [
  { id: 'sizes', label: 'Sizes' },
  { id: 'names', label: 'Names' },
  { id: 'custom', label: 'Custom SVG' },
];

const iconNames = [
  'check',
  'x',
  'chevronDown',
  'chevronUp',
  'chevronLeft',
  'chevronRight',
  'plus',
  'minus',
  'search',
  'menu',
  'settings',
  'user',
];

const sizes: Array<{ label: string; value: 'xs' | 'sm' | 'md' | 'lg' | 'xl' }> = [
  { label: 'xs', value: 'xs' },
  { label: 'sm', value: 'sm' },
  { label: 'md', value: 'md' },
  { label: 'lg', value: 'lg' },
  { label: 'xl', value: 'xl' },
];

// Neo-brutalist palette matching tokens.css
const inkSwatches: Array<{ label: string; className: string }> = [
  { label: 'Ink (default)', className: 'text-black' },
  { label: 'Ink Muted', className: 'text-ink-muted' },
  { label: 'Surface', className: 'text-white' },
];

export default function IconsPlayground() {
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
          <h1 className="text-4xl font-bold text-ink">Icons Playground</h1>
        </div>

        {/* Tabs */}
        <div className="flex gap-3 border-b-[length:var(--border-width)] border-ink pb-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className="px-5 py-3 font-bold text-sm border-b-[length:var(--border-width)] -mb-[3px] transition-colors border-transparent text-ink-muted hover:text-ink"
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Sizes ── */}
      <section>
        <h2 className="text-2xl font-bold mb-4 text-ink">Sizes</h2>
        <div className="playground-gallery">
          <div className="card-surface p-8 flex items-end gap-8 flex-wrap">
            {sizes.map((s) => (
              <div key={s.value} className="text-center">
                <Icon name="check" size={s.value} />
                <p className="text-xs font-mono text-ink-muted mt-3">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── All Icon Names ── */}
      <section>
        <h2 className="text-2xl font-bold mb-4 text-ink">All Icon Names</h2>
        <div className="playground-gallery">
          <div className="card-surface p-8 grid grid-cols-4 sm:grid-cols-6 gap-8">
            {iconNames.map((name) => (
              <div key={name} className="flex flex-col items-center gap-3">
                <Icon name={name} size="lg" />
                <span className="text-xs font-mono text-ink-muted text-center break-all">
                  {name}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Color Inheritance ── */}
      <section>
        <h2 className="text-2xl font-bold mb-4 text-ink">Color Inheritance (currentColor)</h2>
        <div className="playground-gallery">
          <div className="card-surface p-8 flex items-center gap-8 flex-wrap">
            {inkSwatches.map((swatch) => (
              <div key={swatch.label} className="text-center">
                <div className={swatch.label === 'Surface' ? 'bg-ink p-3 inline-flex' : ''}>
                  <Icon name="settings" size="lg" className={swatch.className} />
                </div>
                <p className="text-xs font-mono text-ink-muted mt-3">{swatch.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Custom SVG ── */}
      <section>
        <h2 className="text-2xl font-bold mb-4 text-ink">Custom SVG</h2>
        <div className="playground-gallery">
          <div className="card-surface p-8 flex items-center gap-8 flex-wrap">
            <Icon size="lg">
              <svg fill="currentColor" viewBox="0 0 24 24">
                <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
              </svg>
            </Icon>
            <Icon size="lg">
              <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
              </svg>
            </Icon>
            <Icon size="lg">
              <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M3 3h18" />
              </svg>
            </Icon>
            <Icon size="lg">
              <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <circle cx="12" cy="12" r="3" />
                <path strokeLinecap="round" d="M12 2v2m0 16v2m10-10h-2M4 12H2m15.07-7.07l-1.41 1.41M8.34 15.66l-1.41 1.41m12.14 0l-1.41-1.41M8.34 8.34L6.93 6.93" />
              </svg>
            </Icon>
          </div>
        </div>
      </section>

      {/* ── Inline SVG string ── */}
      <section>
        <h2 className="text-2xl font-bold mb-4 text-ink">Inline SVG String</h2>
        <div className="playground-gallery">
          <div className="card-surface p-8 flex items-center gap-8 flex-wrap">
            <Icon size="md">
              {`<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15"/></svg>`}
            </Icon>
            <Icon size="lg">
              {`<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15"/></svg>`}
            </Icon>
            <Icon size="xl">
              {`<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15"/></svg>`}
            </Icon>
          </div>
        </div>
      </section>

      {/* ── Mixed Gallery ── */}
      <section>
        <h2 className="text-2xl font-bold mb-4 text-ink">Mixed Gallery</h2>
        <div className="playground-gallery">
          <div className="card-surface p-8 flex items-center gap-8 flex-wrap">
            <Icon name="plus" size="xs" />
            <Icon name="check" size="sm" />
            <Icon name="search" size="md" />
            <Icon name="user" size="lg" />
            <Icon name="settings" size="xl" />
            <Icon size="md">
              <svg fill="currentColor" viewBox="0 0 24 24">
                <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
              </svg>
            </Icon>
            <Icon name="x" size="md" className="text-ink-muted" />
            <Icon name="chevronRight" size="sm" />
          </div>
        </div>
      </section>
    </div>
  );
}
