'use client';

import { useRouter } from 'next/navigation';
import Button from '@/ui/tier1/Button';

const ArrowLeftIcon = (
  <svg className="h-full w-full" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
  </svg>
);

export default function TypographyPage() {
  const router = useRouter();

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
          <h1 className="text-4xl font-bold text-ink">Typography</h1>
        </div>
        <p className="text-base text-ink-muted">
          Literata (body), Inconsolata (code), Inter (tiny notes only)
        </p>
      </div>

      {/* Font specimen - Literata */}
      <div className="card-surface p-8 mb-6">
        <h2 className="text-xl font-bold mb-4 text-ink">Literata — Primary Font</h2>
        <p className="text-5xl font-normal mb-2 text-ink">
          The quick brown fox jumps over the lazy dog
        </p>
        <p className="text-2xl font-normal text-ink-muted">
          0123456789 !@#$%^&*()
        </p>
      </div>

      {/* Inconsolata specimen */}
      <div className="card-surface p-8 mb-6">
        <h2 className="text-xl font-bold mb-4 text-ink">Inconsolata — Code</h2>
        <p className="font-mono text-2xl text-ink">
          const literata = Literata({'{'} subsets: ['latin'] {'}'})
        </p>
      </div>

      {/* Inter specimen — shown as rarely used */}
      <div className="card-surface p-8 mb-6">
        <h2 className="text-xl font-bold mb-4 text-ink">Inter — Tiny Notes Only</h2>
        <p className="text-note text-xs text-ink-light">
          Inter is reserved for the smallest, least important text — footnotes, disclaimers, legal
          fine print. You should barely notice it.
        </p>
      </div>

      {/* Text sizes */}
      <div className="card-surface p-8 mb-6">
        <h2 className="text-xl font-bold mb-4 text-ink">Sizes</h2>
        <div className="space-y-4">
          <div className="flex items-baseline gap-4">
            <span className="text-xs text-ink-light w-20 shrink-0">text-xs</span>
            <span className="text-xs text-ink">
              Literata at 0.75rem — fine print and captions
            </span>
          </div>
          <div className="flex items-baseline gap-4">
            <span className="text-sm text-ink-light w-20 shrink-0">text-sm</span>
            <span className="text-sm text-ink">
              Literata at 0.875rem — small body text
            </span>
          </div>
          <div className="flex items-baseline gap-4">
            <span className="text-base text-ink-light w-20 shrink-0">text-base</span>
            <span className="text-base text-ink">
              Literata at 1rem — body copy and paragraphs
            </span>
          </div>
          <div className="flex items-baseline gap-4">
            <span className="text-lg text-ink-light w-20 shrink-0">text-lg</span>
            <span className="text-lg text-ink">
              Literata at 1.25rem — lead paragraphs and subtitles
            </span>
          </div>
          <div className="flex items-baseline gap-4">
            <span className="text-xl text-ink-light w-20 shrink-0">text-xl</span>
            <span className="text-xl text-ink">
              Literata at 1.5rem — section headings
            </span>
          </div>
          <div className="flex items-baseline gap-4">
            <span className="text-2xl text-ink-light w-20 shrink-0">text-2xl</span>
            <span className="text-2xl text-ink">
              Literata at 1.875rem — page headings
            </span>
          </div>
          <div className="flex items-baseline gap-4">
            <span className="text-4xl text-ink-light w-20 shrink-0">text-4xl</span>
            <span className="text-4xl text-ink">
              Literata at 2.25rem — hero headings
            </span>
          </div>
          <div className="flex items-baseline gap-4">
            <span className="text-5xl text-ink-light w-20 shrink-0">text-5xl</span>
            <span className="text-5xl text-ink">
              Literata at 3rem — display text
            </span>
          </div>
        </div>
      </div>

      {/* Font weights */}
      <div className="card-surface p-8 mb-6">
        <h2 className="text-xl font-bold mb-4 text-ink">Weights</h2>
        <div className="space-y-4">
          <div className="flex items-baseline gap-4">
            <span className="text-sm text-ink-light w-24 shrink-0">font-normal</span>
            <span className="text-2xl font-normal text-ink">
              Literata Regular (400)
            </span>
          </div>
          <div className="flex items-baseline gap-4">
            <span className="text-sm text-ink-light w-24 shrink-0">font-medium</span>
            <span className="text-2xl font-medium text-ink">
              Literata Medium (500)
            </span>
          </div>
          <div className="flex items-baseline gap-4">
            <span className="text-sm text-ink-light w-24 shrink-0">font-semibold</span>
            <span className="text-2xl font-semibold text-ink">
              Literata SemiBold (600)
            </span>
          </div>
          <div className="flex items-baseline gap-4">
            <span className="text-sm text-ink-light w-24 shrink-0">font-bold</span>
            <span className="text-2xl font-bold text-ink">
              Literata Bold (700)
            </span>
          </div>
          <div className="flex items-baseline gap-4">
            <span className="text-sm text-ink-light w-24 shrink-0">font-extrabold</span>
            <span className="text-2xl font-extrabold text-ink">
              Literata ExtraBold (800)
            </span>
          </div>
          <div className="flex items-baseline gap-4">
            <span className="text-sm text-ink-light w-24 shrink-0">font-black</span>
            <span className="text-2xl font-black text-ink">
              Literata Black (900)
            </span>
          </div>
        </div>
      </div>

      {/* Text styles in context */}
      <div className="card-surface p-8 mb-6">
        <h2 className="text-xl font-bold mb-4 text-ink">Styles in Context</h2>

        <div className="mb-6 pb-6 border-b-[length:var(--border-width-thin)] border-solid border-ink">
          <h3 className="text-2xl font-bold mb-2 text-ink">Article Heading Example</h3>
          <p className="text-base text-ink-muted mb-2">
            <span className="text-sm text-ink-light">Published April 6, 2026</span>
          </p>
          <p className="text-base text-ink leading-relaxed">
            This is how body text looks in Literata. The serif design is optimized for readability
            in digital environments, with strong vertical stems and open counters that maintain
            clarity even at smaller sizes.
          </p>
        </div>

        <div className="mb-6 pb-6 border-b-[length:var(--border-width-thin)] border-solid border-ink">
          <h3 className="text-lg font-bold mb-2 text-ink">Section Subheading</h3>
          <p className="text-sm text-ink-muted">
            Subheadings and descriptive text stay in Literata to maintain typographic harmony.
          </p>
        </div>

        <div>
          <p className="text-note text-[10px] text-ink-light uppercase tracking-wide">
            This tiny caption uses Inter — reserved for the smallest, least important text
          </p>
        </div>
      </div>

      {/* Code block */}
      <div className="card-surface p-8 mb-6">
        <h2 className="text-xl font-bold mb-4 text-ink">Code (Inconsolata)</h2>
        <pre className="font-mono text-sm text-ink bg-state-hover p-4 border-[length:var(--border-width-thin)] border-solid border-ink">
{`import { Literata } from 'next/font/google';

const literata = Literata({
  subsets: ['latin'],
  variable: '--font-literata',
  display: 'swap',
});`}
        </pre>
        <p className="font-mono text-xs text-ink-muted mt-2">
          // Inline code also uses Inconsolata
        </p>
      </div>
    </div>
  );
}
