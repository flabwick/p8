'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useState, useCallback, useMemo } from 'react';
import Button from '@/ui/tier1/Button';
import Canvas from '@/ui/tier3/Canvas';
import Card from '@/ui/tier3/Card';
import BlockFrame from '@/ui/tier2/BlockFrame';
import { ReorderProvider, ReorderDropZone, ReorderStatusBar, useReorder } from '@/ui/context/ReorderContext';
import type { CardState } from '@/ui/tier3/Card';
import type { BlockFrameState } from '@/ui/tier2/BlockFrame';
import type { ReorderItem, ReorderScope } from '@/ui/types';
import type { VersionState } from '@/ui/tier1/versionNavigator';
import { versionAdd, versionBack, versionForward, toVersionPayload, defaultVersionState } from '@/ui/tier1/versionNavigator';

const ArrowLeftIcon = (
  <svg className="h-full w-full" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
  </svg>
);

/* ── Types ───────────────────────────────────────────────────── */

interface BlockData {
  id: string;
  type: string;
  title: string;
  content: string;
}

interface CardData {
  id: string;
  title: string;
  blocks: BlockData[];
}

/* ── Inner Canvas Content (has access to ReorderContext) ─────── */

function CanvasContent() {
  const router = useRouter();
  const { state: reorderState, startReorder, cancelReorder, isMoving } = useReorder();

  const [cards, setCards] = useState<CardData[]>([
    { id: 'draft', title: 'Draft article', blocks: [
      { id: 'b1', type: 'Text', title: 'Opening paragraph', content: 'The quick brown fox jumps over the lazy dog.' },
      { id: 'b2', type: 'Code', title: 'Helper function', content: 'function slugify(text) { return text.toLowerCase(); }' },
      { id: 'b3', type: 'Image', title: 'Thumbnail', content: 'Placeholder — 400×300' },
      { id: 'b4', type: 'Text', title: 'Conclusion', content: 'In summary, this is the end.' },
    ]},
    { id: 'review', title: 'Review notes', blocks: [
      { id: 'b5', type: 'Text', title: 'Reviewer comment', content: 'Needs revision before publishing.' },
      { id: 'b6', type: 'Code', title: 'Code snippet', content: 'const x = 42;' },
      { id: 'b7', type: 'Text', title: 'Follow-up', content: 'Please address all comments.' },
    ]},
    { id: 'published', title: 'Published', blocks: [
      { id: 'b8', type: 'Text', title: 'Status', content: 'This article is live and publicly accessible.' },
    ]},
    { id: 'archived', title: 'Archived content', blocks: [
      { id: 'b9', type: 'Image', title: 'Hero image', content: 'Placeholder — 1200×630' },
      { id: 'b10', type: 'Code', title: 'Metadata', content: '{"tags": ["news", "tech"]}' },
      { id: 'b11', type: 'Text', title: 'Archive note', content: 'Archived on 2025-01-15.' },
      { id: 'b12', type: 'Text', title: 'Reason', content: 'No longer maintained.' },
    ]},
    { id: 'template', title: 'Template', blocks: [
      { id: 'b13', type: 'Text', title: 'Instructions', content: 'Duplicate this card to start a new article.' },
      { id: 'b14', type: 'Code', title: 'Boilerplate', content: 'export default function Page() { return null; }' },
    ]},
  ]);

  const [cardStates, setCardStates] = useState<Record<string, CardState>>({});
  const [blockStates, setBlockStates] = useState<Record<string, BlockFrameState>>({});
  const [cardRoles, setCardRoles] = useState<Record<string, string>>({});
  const [cardModels, setCardModels] = useState<Record<string, string>>({});
  const [versionStates, setVersionStates] = useState<Record<string, VersionState>>({});
  const [blockTitles, setBlockTitles] = useState<Record<string, string>>({});

  // ── Reorder source positions ──
  const sourceCardIndex = useMemo(
    () => reorderState.source?.id
      ? cards.findIndex(c => c.id === reorderState.source!.id)
      : -1,
    [reorderState.source, cards],
  );

  const sourceBlockInCardIndex = useMemo(() => {
    if (!reorderState.source?.id || !reorderState.source?.containerId) return -1;
    const card = cards.find(c => c.id === reorderState.source!.containerId);
    return card?.blocks.findIndex(b => b.id === reorderState.source!.id) ?? -1;
  }, [reorderState.source, cards]);

  // ── Card drop ──
  function dropCard(targetIndex: number) {
    if (sourceCardIndex < 0) return;
    const newCards = [...cards];
    const [moved] = newCards.splice(sourceCardIndex, 1);
    const adjusted = targetIndex > sourceCardIndex ? targetIndex - 1 : targetIndex;
    newCards.splice(Math.max(0, Math.min(adjusted, newCards.length)), 0, moved);
    setCards(newCards);
    cancelReorder();
  }

  // ── Block drop: target is (targetCardId, targetBlockIndex) ──
  function dropBlock(targetCardId: string, targetBlockIndex: number) {
    if (!reorderState.source?.id || !reorderState.source?.containerId) return;
    const srcCardIdx = cards.findIndex(c => c.id === reorderState.source!.containerId);
    const srcBlockIdx = srcCardIdx >= 0
      ? cards[srcCardIdx].blocks.findIndex(b => b.id === reorderState.source!.id)
      : -1;
    if (srcCardIdx < 0 || srcBlockIdx < 0) return;

    const newCards = cards.map(c => ({ ...c, blocks: [...c.blocks] }));
    const [moved] = newCards[srcCardIdx].blocks.splice(srcBlockIdx, 1);

    let tci = newCards.findIndex(c => c.id === targetCardId);
    if (tci < 0) tci = newCards.length - 1;

    let tbi = targetBlockIndex;
    if (tci === srcCardIdx && targetBlockIndex > srcBlockIdx) {
      tbi--;
    }
    tbi = Math.max(0, Math.min(tbi, newCards[tci].blocks.length));

    newCards[tci].blocks.splice(tbi, 0, moved);
    setCards(newCards);
    cancelReorder();
  }

  // ── Card slot visibility ──
  const isCardSlotVisible = useCallback((targetIndex: number) => {
    if (reorderState.mode !== 'canvas' || sourceCardIndex < 0) return false;
    return targetIndex !== sourceCardIndex && targetIndex !== sourceCardIndex + 1;
  }, [reorderState.mode, sourceCardIndex]);

  // ── Block slot visibility ──
  const isBlockSlotVisible = useCallback((targetCardId: string, targetBlockIndex: number) => {
    if (reorderState.mode !== 'canvas' || !reorderState.source?.containerId || !reorderState.source?.id) return false;
    const srcCardIdx = cards.findIndex(c => c.id === reorderState.source!.containerId);
    const srcBlockIdx = srcCardIdx >= 0
      ? cards[srcCardIdx].blocks.findIndex(b => b.id === reorderState.source!.id)
      : -1;
    if (srcCardIdx < 0 || srcBlockIdx < 0) return false;

    if (targetCardId === reorderState.source.containerId && targetBlockIndex === srcBlockIdx) return false;
    if (targetCardId === reorderState.source.containerId && targetBlockIndex === srcBlockIdx + 1) return false;
    return true;
  }, [reorderState.mode, reorderState.source, cards]);

  function startCardReorder(cardId: string) {
    startReorder({ id: cardId }, 'canvas');
  }

  function startBlockReorder(cardId: string, blockId: string) {
    startReorder({ id: blockId, containerId: cardId }, 'canvas');
  }

  const handleReorderBlock = useCallback((cardId: string, blockId: string) => {
    startBlockReorder(cardId, blockId);
  }, [startReorder]);

  const handleTitleChange = useCallback((blockId: string) => (title: string) => {
    setBlockTitles((prev) => ({ ...prev, [blockId]: title }));
  }, []);

  function getBlockState(id: string): BlockFrameState {
    const own = blockStates[id] || { locked: false, hidden: false, folded: false };
    // Check if parent card is forcing cascade
    const parentCard = cards.find(c => c.blocks.some(b => b.id === id));
    if (parentCard) {
      const parentState = cardStates[parentCard.id];
      if (parentState) {
        if (parentState.locked) own.locked = true;
        if (parentState.hidden) own.hidden = true;
        if (parentState.folded) own.folded = true;
      }
    }
    return own;
  }

  function setBlockState(id: string, state: BlockFrameState) {
    setBlockStates((prev) => ({ ...prev, [id]: state }));
  }

  const isReorderActive = reorderState.mode !== null;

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
          <h1 className="text-4xl font-bold text-ink">Canvas Playground</h1>
        </div>
      </div>

      {/* Reorder status bar */}
      <ReorderStatusBar />

      {/* ── Canvas With Interactive Cards ── */}
      <section>
        <h2 className="text-2xl font-bold mb-4 text-ink">Interactive Canvas</h2>
        <p className="text-sm text-ink-muted mb-4">
          Click the reorder button on any card or block to enter reorder mode.
          Card state (lock/hidden/fold) cascades to all blocks within.
        </p>
        <div className="playground-gallery">
          <Canvas title="Content Pipeline">
            {cards.map((card, cardIndex) => {
              const cardState = cardStates[card.id] || { locked: false, hidden: false, folded: false };
              const isMovingCard = isMoving(card.id);

              return (
                <React.Fragment key={card.id}>
                  {/* Card drop zone */}
                  <ReorderDropZone
                    containerId="__canvas__"
                    index={cardIndex}
                    scope="canvas"
                  />

                  <Card
                    id={card.id}
                    state={cardState}
                    onStateChange={(s) => setCardStates((p) => ({ ...p, [card.id]: s }))}
                    onReorderClick={() => startCardReorder(card.id)}
                    isReorderMoving={isMovingCard}
                    onReorderCancel={cancelReorder}
                    footer={{
                      versionState: toVersionPayload(versionStates[card.id] ?? defaultVersionState),
                      onActionTrigger: () => setVersionStates((p) => {
                        const prev = p[card.id] ?? defaultVersionState;
                        return { ...p, [card.id]: { totalVersions: prev.totalVersions + 1, currentVersion: prev.totalVersions + 1 } };
                      }),
                      onActionAbort: () => {},
                      onVersionBack: () => setVersionStates((p) => {
                        const prev = p[card.id] ?? defaultVersionState;
                        if (prev.currentVersion <= 1) return p;
                        return { ...p, [card.id]: { ...prev, currentVersion: prev.currentVersion - 1 } };
                      }),
                      onVersionForward: () => setVersionStates((p) => {
                        const prev = p[card.id] ?? defaultVersionState;
                        if (prev.currentVersion >= prev.totalVersions) return p;
                        return { ...p, [card.id]: { ...prev, currentVersion: prev.currentVersion + 1 } };
                      }),
                      roleValue: cardRoles[card.id],
                      onRoleChange: (v) => setCardRoles((p) => ({ ...p, [card.id]: v })),
                      modelValue: cardModels[card.id],
                      onModelChange: (v) => setCardModels((p) => ({ ...p, [card.id]: v })),
                    }}
                  >
                    {card.blocks.map((block, blockIndex) => {
                      const blockState = getBlockState(block.id);
                      const isMovingBlock = isMoving(block.id);

                      return (
                        <React.Fragment key={block.id}>
                          {/* Block drop zone */}
                          <ReorderDropZone
                            containerId={card.id}
                            index={blockIndex}
                            scope="canvas"
                          />

                          <BlockFrame
                            id={block.id}
                            type={block.type}
                            title={blockTitles[block.id] ?? block.title}
                            onTitleChange={handleTitleChange(block.id)}
                            state={blockState}
                            onStateChange={(s) => setBlockState(block.id, s)}
                            onReorderClick={() => handleReorderBlock(card.id, block.id)}
                            isReorderMoving={isMovingBlock}
                            onReorderCancel={cancelReorder}
                            onClose={() => console.log(`Close block: ${block.id}`)}
                            onSave={() => console.log(`Save block: ${block.id}`)}
                          >
                            <p className="text-sm text-ink font-mono">{block.content}</p>
                          </BlockFrame>
                        </React.Fragment>
                      );
                    })}

                    {/* Block drop zone after last block */}
                    <ReorderDropZone
                      containerId={card.id}
                      index={card.blocks.length}
                      scope="canvas"
                    />
                  </Card>
                </React.Fragment>
              );
            })}

            {/* Final card drop zone */}
            <ReorderDropZone
              containerId="__canvas__"
              index={cards.length}
              scope="canvas"
            />
          </Canvas>
        </div>
      </section>

      {/* ── Canvas With Empty Cards ── */}
      <section>
        <h2 className="text-2xl font-bold mb-4 text-ink">Canvas With Empty Cards</h2>
        <div className="playground-gallery">
          <Canvas title="Empty Workspace">
            {['Card 1', 'Card 2', 'Card 3', 'Card 4'].map((title, i) => (
              <Card key={i} title={title} />
            ))}
          </Canvas>
        </div>
      </section>
    </div>
  );
}

/* ── Page Wrapper (provides ReorderProvider) ─────────────────── */

export default function CanvasPlayground() {
  return (
    <ReorderProvider>
      <CanvasContent />
    </ReorderProvider>
  );
}
