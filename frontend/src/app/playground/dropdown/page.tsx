'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import Button from '@/ui/tier1/Button';
import Dropdown from '@/ui/tier1/Dropdown';
import type { DropdownOption } from '@/ui/tier1/Dropdown';

const ArrowLeftIcon = (
  <svg className="h-full w-full" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
  </svg>
);

const roleItems: DropdownOption[] = [
  { value: 'system', label: 'System' },
  { value: 'user', label: 'User' },
  { value: 'assistant', label: 'Assistant' },
];

const modelItems: DropdownOption[] = [
  { value: 'fast', label: 'Fast model' },
  { value: 'smart', label: 'Smart model' },
  { value: 'balanced', label: 'Balanced' },
];

const itemsWithDisabled: DropdownOption[] = [
  { value: 'a', label: 'Option A' },
  { value: 'b', label: 'Option B', disabled: true },
  { value: 'c', label: 'Option C' },
];

export default function DropdownPlayground() {
  const router = useRouter();
  const [selectedRole, setSelectedRole] = useState('');
  const [selectedModel, setSelectedModel] = useState('');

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
          <h1 className="text-4xl font-bold text-ink">Dropdown Playground</h1>
        </div>
      </div>

      {/* ── Sizes ── */}
      <section>
        <h2 className="text-2xl font-bold mb-4 text-ink">Sizes</h2>
        <div className="playground-gallery">
          <div className="card-surface p-6 flex items-end gap-4 flex-wrap">
            <div>
              <p className="text-xs text-ink-light mb-2">Small</p>
              <Dropdown options={roleItems} placeholder="Role…" size="sm" />
            </div>
            <div>
              <p className="text-xs text-ink-light mb-2">Medium</p>
              <Dropdown options={roleItems} placeholder="Role…" size="md" />
            </div>
            <div>
              <p className="text-xs text-ink-light mb-2">Large</p>
              <Dropdown options={roleItems} placeholder="Role…" size="lg" />
            </div>
          </div>
        </div>
      </section>

      {/* ── With Selection ── */}
      <section>
        <h2 className="text-2xl font-bold mb-4 text-ink">With Selection</h2>
        <div className="playground-gallery">
          <div className="card-surface p-6 flex flex-col gap-4">
            <Dropdown
              options={modelItems}
              placeholder="Choose model…"
              value={selectedModel}
              onChange={setSelectedModel}
            />
            {selectedModel && (
              <p className="text-xs text-ink-light">
                Selected: {modelItems.find((m) => m.value === selectedModel)?.label}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* ── With Disabled Items ── */}
      <section>
        <h2 className="text-2xl font-bold mb-4 text-ink">With Disabled Items</h2>
        <div className="playground-gallery">
          <div className="card-surface p-6">
            <Dropdown options={itemsWithDisabled} placeholder="Options…" />
          </div>
        </div>
      </section>

      {/* ── In Context ── */}
      <section>
        <h2 className="text-2xl font-bold mb-4 text-ink">In Context</h2>
        <div className="playground-gallery">
          <div className="card-surface p-6 flex items-center gap-3 flex-wrap">
            <span className="text-sm text-ink">Role:</span>
            <Dropdown
              options={roleItems}
              value={selectedRole}
              onChange={setSelectedRole}
              size="sm"
              className="w-[130px]"
            />
            <span className="text-sm text-ink">Model:</span>
            <Dropdown
              options={modelItems}
              value={selectedModel}
              onChange={setSelectedModel}
              size="sm"
              className="w-[140px]"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
