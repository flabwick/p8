'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import Button from '@/ui/tier1/Button';
import Input from '@/ui/tier1/Input';
import type { InputOption } from '@/ui/tier1/Input';
import Select from '@/ui/tier1/Select';
import Icon from '@/ui/tier1/Icon';

const ArrowLeftIcon = (
  <svg className="h-full w-full" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
  </svg>
);

const SearchIcon = (
  <svg className="h-full w-full" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
  </svg>
);

const fileOptions: InputOption[] = [
  { value: 'readme', label: 'README.md' },
  { value: 'package', label: 'package.json' },
  { value: 'tsconfig', label: 'tsconfig.json' },
  { value: 'layout', label: 'app/layout.tsx' },
  { value: 'page', label: 'app/page.tsx' },
  { value: 'button', label: 'ui/atoms/Button.tsx' },
  { value: 'input', label: 'ui/atoms/Input.tsx' },
  { value: 'icon', label: 'ui/atoms/Icon.tsx' },
  { value: 'select', label: 'ui/atoms/Select.tsx' },
];

const commandOptions: InputOption[] = [
  { value: 'build', label: 'Build project' },
  { value: 'dev', label: 'Start dev server' },
  { value: 'lint', label: 'Run linter' },
  { value: 'test', label: 'Run tests' },
  { value: 'deploy', label: 'Deploy to production' },
  { value: 'clean', label: 'Clean build cache' },
];

const statusOptions = [
  { value: 'all', label: 'All statuses' },
  { value: 'active', label: 'Active' },
  { value: 'draft', label: 'Draft' },
  { value: 'archived', label: 'Archived' },
];

const scopeOptions = [
  { value: 'workspace', label: 'This workspace' },
  { value: 'project', label: 'Current project' },
  { value: 'global', label: 'All workspaces' },
];

export default function InputsPlayground() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [commandQuery, setCommandQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');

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
          <h1 className="text-4xl font-bold text-ink">Inputs Playground</h1>
        </div>
      </div>

      {/* ── Basic Text ── */}
      <section>
        <h2 className="text-2xl font-bold mb-4 text-ink">Basic Text</h2>
        <div className="playground-gallery">
          <div className="card-surface p-6 flex flex-col gap-6">
            <Input type="text" placeholder="Plain text input" />
            <Input type="text" placeholder="With left icon" iconLeft={<Icon name="search" />} />
            <Input type="text" placeholder="Disabled" disabled />
          </div>
        </div>
      </section>

      {/* ── Search with Options ── */}
      <section>
        <h2 className="text-2xl font-bold mb-4 text-ink">Search with Options</h2>
        <div className="playground-gallery">
          <div className="card-surface p-6 flex flex-col gap-6">
            <div>
              <h3 className="text-xs font-mono text-ink-muted mb-3">File finder — type to filter</h3>
              <Input
                type="search"
                placeholder="Search files…"
                iconLeft={SearchIcon}
                options={fileOptions}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onOptionSelect={(opt) => setSearchQuery(opt.label)}
              />
            </div>
            <div>
              <h3 className="text-xs font-mono text-ink-muted mb-3">Command palette — arrow keys + enter</h3>
              <Input
                type="search"
                placeholder="Type a command…"
                iconLeft={<Icon name="settings" />}
                options={commandOptions}
                value={commandQuery}
                onChange={(e) => setCommandQuery(e.target.value)}
                onOptionSelect={(opt) => setCommandQuery(opt.label)}
              />
            </div>
          </div>
        </div>
      </section>

      {/* ── Custom Select / Dropdown ── */}
      <section>
        <h2 className="text-2xl font-bold mb-4 text-ink">Custom Select / Dropdown</h2>
        <div className="playground-gallery">
          <div className="card-surface p-6 flex flex-col gap-6">
            <div>
              <h3 className="text-xs font-mono text-ink-muted mb-3">With placeholder</h3>
              <Select options={statusOptions} placeholder="Filter by status…" />
            </div>
            <div>
              <h3 className="text-xs font-mono text-ink-muted mb-3">Controlled value</h3>
              <Select
                options={statusOptions}
                placeholder="Filter by status…"
                value={selectedStatus}
                onChange={(v) => setSelectedStatus(v)}
              />
              {selectedStatus && (
                <p className="text-xs font-mono text-ink-muted mt-3">Selected: {selectedStatus}</p>
              )}
            </div>
            <div>
              <h3 className="text-xs font-mono text-ink-muted mb-3">With default value</h3>
              <Select options={scopeOptions} defaultValue="workspace" />
            </div>
            <div>
              <h3 className="text-xs font-mono text-ink-muted mb-3">Disabled</h3>
              <Select options={statusOptions} placeholder="Disabled" disabled />
            </div>
          </div>
        </div>
      </section>

      {/* ── Mixed Gallery ── */}
      <section>
        <h2 className="text-2xl font-bold mb-4 text-ink">Mixed Gallery</h2>
        <div className="playground-gallery">
          <div className="card-surface p-6 flex flex-col gap-6">
            <Input type="text" placeholder="Simple text" />
            <Input type="search" placeholder="Search files…" iconLeft={SearchIcon} options={fileOptions} />
            <Select options={statusOptions} placeholder="Choose status…" />
            <Select options={scopeOptions} defaultValue="workspace" />
            <Input type="text" placeholder="Disabled" disabled />
            <Select options={statusOptions} placeholder="Disabled" disabled />
          </div>
        </div>
      </section>
    </div>
  );
}
