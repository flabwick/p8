'use client';

import { useRouter } from 'next/navigation';
import { tier1Playgrounds, tier2Playgrounds, tier3Playgrounds } from '@/playground/registry';
import Divider from '@/ui/tier1/Divider';

export default function PlaygroundMenu() {
  const router = useRouter();

  return (
    <div className="canvas-workspace">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-3 text-ink">Playground</h1>
        <p className="text-base text-ink-muted">Select a component to explore</p>
      </div>

      {/* Tier 1 */}
      <div className="mb-6">
        <h2 className="text-note text-xs text-ink-light uppercase tracking-wider mb-3">Tier 1 — Atoms</h2>
        <div className="card-surface p-4 flex flex-wrap items-center gap-2">
          {tier1Playgrounds.map((playground) => (
            <button
              key={playground.id}
              type="button"
              onClick={() => router.push(`/playground/${playground.id}`)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-bold text-ink border-2 border-solid border-ink bg-surface-raised cursor-pointer transition-transform hover:translate-x-[1px] hover:translate-y-[1px] active:translate-x-[3px] active:translate-y-[3px] shadow-[3px_3px_0_0_var(--color-ink)]"
            >
              <span className="text-base">{playground.icon}</span>
              {playground.name}
            </button>
          ))}
        </div>
      </div>

      <Divider />

      {/* Tier 2 */}
      <div className="mb-6">
        <h2 className="text-note text-xs text-ink-light uppercase tracking-wider mb-3">Tier 2 — Composites</h2>
        <div className="card-surface p-4 flex flex-wrap items-center gap-2">
          {tier2Playgrounds.map((playground) => (
            <button
              key={playground.id}
              type="button"
              onClick={() => router.push(`/playground/${playground.id}`)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-bold text-ink border-2 border-solid border-ink bg-surface-raised cursor-pointer transition-transform hover:translate-x-[1px] hover:translate-y-[1px] active:translate-x-[3px] active:translate-y-[3px] shadow-[3px_3px_0_0_var(--color-ink)]"
            >
              <span className="text-base">{playground.icon}</span>
              {playground.name}
            </button>
          ))}
        </div>
      </div>

      <Divider />

      {/* Tier 3 */}
      <div className="mb-6">
        <h2 className="text-note text-xs text-ink-light uppercase tracking-wider mb-3">Tier 3 — Containers</h2>
        <div className="card-surface p-4 flex flex-wrap items-center gap-2">
          {tier3Playgrounds.map((playground) => (
            <button
              key={playground.id}
              type="button"
              onClick={() => router.push(`/playground/${playground.id}`)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-bold text-ink border-2 border-solid border-ink bg-surface-raised cursor-pointer transition-transform hover:translate-x-[1px] hover:translate-y-[1px] active:translate-x-[3px] active:translate-y-[3px] shadow-[3px_3px_0_0_var(--color-ink)]"
            >
              <span className="text-base">{playground.icon}</span>
              {playground.name}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
