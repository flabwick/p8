'use client';

import { useRouter } from 'next/navigation';
import { useState, useCallback } from 'react';
import Button from '@/ui/tier1/Button';
import Card from '@/ui/tier3/Card';
import BlockFrame from '@/ui/tier2/BlockFrame';
import BlockHeader from '@/ui/tier2/BlockHeader';
import type { CardState } from '@/ui/tier3/Card';
import type { BlockFrameState } from '@/ui/tier2/BlockFrame';
import type { VersionState } from '@/ui/tier1/versionNavigator';
import { versionAdd, versionBack, versionForward, toVersionPayload, defaultVersionState } from '@/ui/tier1/versionNavigator';

const emptyBlockState: BlockFrameState = { locked: false, hidden: false, folded: false };

const ArrowLeftIcon = (
  <svg className="h-full w-full" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
  </svg>
);

export default function CardPlayground() {
  const router = useRouter();
  const [cardState, setCardState] = useState<CardState>({ locked: false, hidden: false, folded: false });
  const [multiState, setMultiState] = useState<CardState>({ locked: false, hidden: false, folded: false });
  const [blockStates, setBlockStates] = useState<Record<string, BlockFrameState>>({});
  const [cardRoles, setCardRoles] = useState<Record<string, string>>({});
  const [cardModels, setCardModels] = useState<Record<string, string>>({});
  const [versionState, setVersionState] = useState<VersionState>(defaultVersionState);
  const [blockTitles, setBlockTitles] = useState<Record<string, string>>({});

  function getBlockState(id: string): BlockFrameState {
    return blockStates[id] || emptyBlockState;
  }

  const setBlockState = useCallback((id: string, state: BlockFrameState) => {
    setBlockStates((prev) => {
      const prevBlock = prev[id] || emptyBlockState;
      if (prevBlock.locked === state.locked && prevBlock.hidden === state.hidden && prevBlock.folded === state.folded) {
        return prev;
      }
      return { ...prev, [id]: state };
    });
  }, []);

  const handleTitleChange = useCallback((id: string) => (title: string) => {
    setBlockTitles((prev) => ({ ...prev, [id]: title }));
  }, []);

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
          <h1 className="text-4xl font-bold text-ink">Card Playground</h1>
        </div>
      </div>

      {/* ── Empty Card ── */}
      <section>
        <h2 className="text-2xl font-bold mb-4 text-ink">Empty Card</h2>
        <div className="playground-gallery">
          <Card />
        </div>
      </section>

      {/* ── Interactive Card ── */}
      <section>
        <h2 className="text-2xl font-bold mb-4 text-ink">Interactive Card</h2>
        <p className="text-sm text-ink-muted mb-4">
          Card-level controls apply to the whole card. Each block also has its own state controls.
        </p>
        <div className="playground-gallery flex flex-col gap-4">
          <Card
            state={cardState}
            onStateChange={setCardState}
            footer={{
              versionState: toVersionPayload(versionState),
              onActionTrigger: () => setVersionState(versionAdd),
              onActionAbort: () => {},
              onVersionBack: () => setVersionState(versionBack),
              onVersionForward: () => setVersionState(versionForward),
              roleValue: cardRoles['api'],
              onRoleChange: (v) => setCardRoles((p) => ({ ...p, api: v })),
              modelValue: cardModels['api'],
              onModelChange: (v) => setCardModels((p) => ({ ...p, api: v })),
            }}
          >
            <BlockFrame
              state={getBlockState('api1')}
              headerSlot={
                <BlockHeader
                  type="Code"
                  title={blockTitles['api1'] ?? "GET /api/users"}
                  onTitleChange={handleTitleChange('api1')}
                  state={getBlockState('api1')}
                  onStateChange={(s) => setBlockState('api1', s)}
                  onClose={() => console.log('Close block: api1')}
                  onSave={() => console.log('Save block: api1')}
                />
              }
            >
              <p className="text-sm text-ink font-mono">{'return res.json(users);'}</p>
            </BlockFrame>
            <BlockFrame
              state={getBlockState('api2')}
              headerSlot={
                <BlockHeader
                  type="Code"
                  title={blockTitles['api2'] ?? "POST /api/users"}
                  onTitleChange={handleTitleChange('api2')}
                  state={getBlockState('api2')}
                  onStateChange={(s) => setBlockState('api2', s)}
                  onClose={() => console.log('Close block: api2')}
                  onSave={() => console.log('Save block: api2')}
                />
              }
            >
              <p className="text-sm text-ink font-mono">{'return res.json({ created: true });'}</p>
            </BlockFrame>
            <BlockFrame
              state={getBlockState('api3')}
              headerSlot={
                <BlockHeader
                  type="Code"
                  title={blockTitles['api3'] ?? "DELETE /api/users/:id"}
                  onTitleChange={handleTitleChange('api3')}
                  state={getBlockState('api3')}
                  onStateChange={(s) => setBlockState('api3', s)}
                  onClose={() => console.log('Close block: api3')}
                  onSave={() => console.log('Save block: api3')}
                />
              }
            >
              <p className="text-sm text-ink font-mono">{'return res.json({ deleted: id });'}</p>
            </BlockFrame>
          </Card>
        </div>
      </section>

      {/* ── Multiple Cards ── */}
      <section>
        <h2 className="text-2xl font-bold mb-4 text-ink">Multiple Cards</h2>
        <div className="playground-gallery flex flex-col gap-4">
          <Card
            state={multiState}
            onStateChange={setMultiState}
            footer={{
              versionState: toVersionPayload(versionState),
              onActionTrigger: () => setVersionState(versionAdd),
              onActionAbort: () => {},
              onVersionBack: () => setVersionState(versionBack),
              onVersionForward: () => setVersionState(versionForward),
              roleValue: cardRoles['fe'],
              onRoleChange: (v) => setCardRoles((p) => ({ ...p, fe: v })),
            }}
          >
            <BlockFrame
              state={getBlockState('fe1')}
              headerSlot={
                <BlockHeader
                  type="Code"
                  title={blockTitles['fe1'] ?? "Dev server"}
                  onTitleChange={handleTitleChange('fe1')}
                  state={getBlockState('fe1')}
                  onStateChange={(s) => setBlockState('fe1', s)}
                  onClose={() => console.log('Close block: fe1')}
                  onSave={() => console.log('Save block: fe1')}
                />
              }
            >
              <p className="text-sm text-ink font-mono">{'npm run dev'}</p>
            </BlockFrame>
            <BlockFrame
              state={getBlockState('fe2')}
              headerSlot={
                <BlockHeader
                  type="Code"
                  title={blockTitles['fe2'] ?? "Build"}
                  onTitleChange={handleTitleChange('fe2')}
                  state={getBlockState('fe2')}
                  onStateChange={(s) => setBlockState('fe2', s)}
                  onClose={() => console.log('Close block: fe2')}
                  onSave={() => console.log('Save block: fe2')}
                />
              }
            >
              <p className="text-sm text-ink font-mono">{'npm run build'}</p>
            </BlockFrame>
          </Card>

          <Card
            footer={{
              versionState: toVersionPayload(versionState),
              onActionTrigger: () => setVersionState(versionAdd),
              onActionAbort: () => {},
              onVersionBack: () => setVersionState(versionBack),
              onVersionForward: () => setVersionState(versionForward),
              modelValue: cardModels['be'],
              onModelChange: (v) => setCardModels((p) => ({ ...p, be: v })),
            }}
          >
            <BlockFrame
              headerSlot={
                <BlockHeader
                  type="Code"
                  title={blockTitles['be'] ?? "Server"}
                  onTitleChange={handleTitleChange('be')}
                  onClose={() => console.log('Close block: be')}
                  onSave={() => console.log('Save block: be')}
                />
              }
            >
              <p className="text-sm text-ink font-mono">{'python manage.py runserver'}</p>
            </BlockFrame>
          </Card>

          <Card />
        </div>
      </section>
    </div>
  );
}
