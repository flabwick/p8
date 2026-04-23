'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useState, useCallback, useMemo } from 'react';
import Button from '@/ui/tier1/Button';
import Canvas from '@/ui/tier3/Canvas';
import Card from '@/ui/tier3/Card';
import BlockFrame from '@/ui/tier2/BlockFrame';
import { useReorderStore } from '@/stores/reorderStore';
import { calculateCardDropZones, calculateBlockDropZones } from '@/lib/reorderLogic';
import DropZonePlaceholder from '@/ui/tier1/DropZonePlaceholder';
import ReorderStatusBar from '@/ui/tier2/ReorderStatusBar';
import ReorderTrigger from '@/ui/tier1/ReorderTrigger';
import type { CardState } from '@/ui/tier3/Card';
import type { BlockFrameState } from '@/ui/tier2/BlockFrame';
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

/* ── Inner Canvas Content ─────── */

function CanvasContent() {
  const router = useRouter();
  const { active, scope, source, cancelReorder, completeReorder } = useReorderStore();

  const [cards, setCards] = useState<CardData[]>([
    { id: 'draft', title: 'Draft article', blocks: [
      { id: 'b1', type: 'Text', title: 'Opening paragraph', content: 'The quick brown fox jumps over the lazy dog. This is a longer piece of content to demonstrate scrolling functionality when the content extends beyond the available viewport height.' },
      { id: 'b2', type: 'Code', title: 'Helper function', content: 'function slugify(text) { return text.toLowerCase().replace(/[^a-z0-9]+/g, \'-\').replace(/^-+|-+$/g, \'\'); }' },
      { id: 'b3', type: 'Image', title: 'Thumbnail', content: 'Placeholder — 400×300' },
      { id: 'b4', type: 'Text', title: 'Main content', content: 'This is the main content section that contains a lot of text to demonstrate how the canvas handles scrolling when there is substantial content. Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.' },
      { id: 'b5', type: 'Text', title: 'Conclusion', content: 'In summary, this is the end of the draft article. The scrolling functionality should now be clearly visible.' },
    ]},
    { id: 'review', title: 'Review notes', blocks: [
      { id: 'b6', type: 'Text', title: 'Reviewer comment', content: 'Needs revision before publishing. The content structure looks good but requires some polishing.' },
      { id: 'b7', type: 'Code', title: 'Code snippet', content: 'const x = 42; const y = x * 2; console.log(y);' },
      { id: 'b8', type: 'Text', title: 'Follow-up', content: 'Please address all comments. The code formatting needs attention and the content flow could be improved.' },
      { id: 'b9', type: 'Text', title: 'Additional notes', content: 'Consider adding more examples and clarifying the technical terminology used throughout the article.' },
    ]},
    { id: 'published', title: 'Published', blocks: [
      { id: 'b10', type: 'Text', title: 'Status', content: 'This article is live and publicly accessible. All review comments have been addressed and the content is ready for readers.' },
      { id: 'b11', type: 'Text', title: 'Publication date', content: 'Published on March 15, 2025. The article has received positive feedback from the community.' },
    ]},
    { id: 'archived', title: 'Archived content', blocks: [
      { id: 'b12', type: 'Image', title: 'Hero image', content: 'Placeholder — 1200×630' },
      { id: 'b13', type: 'Code', title: 'Metadata', content: '{"tags": ["news", "tech"], "author": "John Doe", "published": "2025-01-15", "status": "archived"}' },
      { id: 'b14', type: 'Text', title: 'Archive note', content: 'Archived on 2025-01-15. This content is no longer maintained but kept for historical reference.' },
      { id: 'b15', type: 'Text', title: 'Reason', content: 'No longer maintained. The information contained herein is outdated and superseded by newer articles.' },
      { id: 'b16', type: 'Text', title: 'Migration notice', content: 'Please refer to the updated version published under the "Published" section for the most current information.' },
    ]},
    { id: 'template', title: 'Template', blocks: [
      { id: 'b17', type: 'Text', title: 'Instructions', content: 'Duplicate this card to start a new article. This template provides a basic structure that you can customize for your specific needs.' },
      { id: 'b18', type: 'Code', title: 'Boilerplate', content: 'export default function Page() { return <div>Article content goes here</div>; }' },
      { id: 'b19', type: 'Text', title: 'Guidelines', content: 'Follow the established style guide and ensure all code examples are properly tested before publication.' },
    ]},
    { id: 'research', title: 'Research notes', blocks: [
      { id: 'b20', type: 'Text', title: 'Background', content: 'Initial research phase findings. This section contains raw notes and preliminary observations that will inform the final article.' },
      { id: 'b21', type: 'Code', title: 'Data analysis', content: 'const data = rawData.filter(item => item.valid).map(item => ({ ...item, processed: true }));' },
      { id: 'b22', type: 'Text', title: 'Key insights', content: 'Several important patterns emerged during the analysis phase. These insights will form the foundation of the main argument.' },
      { id: 'b23', type: 'Text', title: 'Next steps', content: 'Further investigation needed to validate preliminary findings. Consider expanding the sample size and conducting additional experiments.' },
    ]},
  ]);

  const [cardStates, setCardStates] = useState<Record<string, CardState>>({});
  const [blockStates, setBlockStates] = useState<Record<string, BlockFrameState>>({});
  const [cardRoles, setCardRoles] = useState<Record<string, string>>({});
  const [cardModels, setCardModels] = useState<Record<string, string>>({});
  const [versionStates, setVersionStates] = useState<Record<string, VersionState>>({});
  const [blockTitles, setBlockTitles] = useState<Record<string, string>>({});

  // ── Card drop logic ──
  const cardDropZones = useMemo(() => {
    if (scope !== 'canvas' || source?.type !== 'card') return [];
    return calculateCardDropZones(cards as any, source.id);
  }, [cards, scope, source]);

  const handleCardDrop = useCallback(async (targetIndex: number) => {
    if (!source || source.type !== 'card') return;
    
    const newCards = [...cards];
    const sourceIndex = newCards.findIndex(c => c.id === source.id);
    if (sourceIndex === -1) return;
    
    const [moved] = newCards.splice(sourceIndex, 1);
    const adjusted = targetIndex > sourceIndex ? targetIndex - 1 : targetIndex;
    newCards.splice(Math.max(0, Math.min(adjusted, newCards.length)), 0, moved);
    
    setCards(newCards);
    completeReorder();
  }, [source, cards, completeReorder]);

  // ── Block drop logic ──
  const getBlockDropZones = useCallback((cardId: string, blocks: BlockData[]) => {
    if (scope !== 'card' || source?.type !== 'block' || source?.containerId !== cardId) {
      return [];
    }
    return calculateBlockDropZones(blocks as any, source.id);
  }, [scope, source]);

  const handleBlockDrop = useCallback(async (cardId: string, targetIndex: number) => {
    if (!source || source.type !== 'block') return;
    
    const newCards = cards.map(c => {
      if (c.id !== cardId) return c;
      const newBlocks = [...c.blocks];
      const sourceIndex = newBlocks.findIndex(b => b.id === source.id);
      if (sourceIndex === -1) return c;
      
      const [moved] = newBlocks.splice(sourceIndex, 1);
      const adjusted = targetIndex > sourceIndex ? targetIndex - 1 : targetIndex;
      newBlocks.splice(Math.max(0, Math.min(adjusted, newBlocks.length)), 0, moved);
      return { ...c, blocks: newBlocks };
    });
    
    setCards(newCards);
    completeReorder();
  }, [source, cards, completeReorder]);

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

  return (
    <div className="relative">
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

      {/* Reorder status bar (removed per design update) */}

      {/* ── Canvas With Interactive Cards ── */}
      <section>
        <h2 className="text-2xl font-bold mb-4 text-ink">Interactive Canvas</h2>
        <p className="text-sm text-ink-muted mb-4">
          Click the reorder button on any card or block to enter reorder mode.
          Card state (lock/hidden/fold) cascades to all blocks within.
        </p>
        <div className="playground-gallery">
          <Canvas>
            <div className="flex flex-col gap-2">
              {active && scope === 'canvas' && source?.type === 'card' ? (
                <>
                  {cardDropZones.map((zone, i) => (
                    <React.Fragment key={`zone-${zone.index}`}>
                      <DropZonePlaceholder
                        position={zone}
                        scope="canvas"
                        onDrop={handleCardDrop}
                        onCancel={cancelReorder}
                      />
                      {cards[zone.index] && (
                        <CardItem 
                          card={cards[zone.index]}
                          cardStates={cardStates}
                          setCardStates={setCardStates}
                          versionStates={versionStates}
                          setVersionStates={setVersionStates}
                          cardRoles={cardRoles}
                          setCardRoles={setCardRoles}
                          cardModels={cardModels}
                          setCardModels={setCardModels}
                          getBlockState={getBlockState}
                          blockTitles={blockTitles}
                          handleTitleChange={handleTitleChange}
                          setBlockState={setBlockState}
                          cancelReorder={cancelReorder}
                          getBlockDropZones={getBlockDropZones}
                          handleBlockDrop={handleBlockDrop}
                        />
                      )}
                    </React.Fragment>
                  ))}
                </>
              ) : (
                <>
                  {cards.map(card => (
                    <CardItem 
                      key={card.id}
                      card={card}
                      cardStates={cardStates}
                      setCardStates={setCardStates}
                      versionStates={versionStates}
                      setVersionStates={setVersionStates}
                      cardRoles={cardRoles}
                      setCardRoles={setCardRoles}
                      cardModels={cardModels}
                      setCardModels={setCardModels}
                      getBlockState={getBlockState}
                      blockTitles={blockTitles}
                      handleTitleChange={handleTitleChange}
                      setBlockState={setBlockState}
                      cancelReorder={cancelReorder}
                      getBlockDropZones={getBlockDropZones}
                      handleBlockDrop={handleBlockDrop}
                    />
                  ))}
                </>
              )}
            </div>
          </Canvas>
        </div>
      </section>

      {/* ── Canvas With Empty Cards ── */}
      <section className="mt-12">
        <h2 className="text-2xl font-bold mb-4 text-ink">Canvas With Empty Cards</h2>
        <div className="playground-gallery">
          <Canvas>
            <div className="flex flex-col gap-2">
              {['Card 1', 'Card 2', 'Card 3', 'Card 4'].map((title, i) => (
                <Card key={i} title={title} />
              ))}
            </div>
          </Canvas>
        </div>
      </section>
    </div>
  );
}

function CardItem({ 
  card, cardStates, setCardStates, versionStates, setVersionStates, cardRoles, setCardRoles, cardModels, setCardModels, 
  getBlockState, blockTitles, handleTitleChange, setBlockState, cancelReorder, getBlockDropZones, handleBlockDrop 
}: any) {
  const { active, scope, source } = useReorderStore();
  const cardState = cardStates[card.id] || { locked: false, hidden: false, folded: false };
  const isMovingCard = active && scope === 'canvas' && source?.id === card.id;
  const isMovingBlockInThisCard = active && scope === 'card' && source?.containerId === card.id;
  const blockDropZones = getBlockDropZones(card.id, card.blocks);

  return (
    <Card
      id={card.id}
      state={cardState}
      onStateChange={(s) => setCardStates((p: any) => ({ ...p, [card.id]: s }))}
      reorderTrigger={
        <ReorderTrigger 
          itemId={card.id}
          containerId="__canvas__"
          type="card"
          scope="canvas"
        />
      }
      isReorderMoving={isMovingCard}
      footer={{
        versionState: toVersionPayload(versionStates[card.id] ?? defaultVersionState),
        onActionTrigger: () => setVersionStates((p: any) => {
          const prev = p[card.id] ?? defaultVersionState;
          return { ...p, [card.id]: { totalVersions: prev.totalVersions + 1, currentVersion: prev.totalVersions + 1 } };
        }),
        onActionAbort: () => {},
        onVersionBack: () => setVersionStates((p: any) => {
          const prev = p[card.id] ?? defaultVersionState;
          if (prev.currentVersion <= 1) return p;
          return { ...p, [card.id]: { ...prev, currentVersion: prev.currentVersion - 1 } };
        }),
        onVersionForward: () => setVersionStates((p: any) => {
          const prev = p[card.id] ?? defaultVersionState;
          if (prev.currentVersion >= prev.totalVersions) return p;
          return { ...p, [card.id]: { ...prev, currentVersion: prev.currentVersion + 1 } };
        }),
        roleValue: cardRoles[card.id],
        onRoleChange: (v: string) => setCardRoles((p: any) => ({ ...p, [card.id]: v })),
        modelValue: cardModels[card.id],
        onModelChange: (v: string) => setCardModels((p: any) => ({ ...p, [card.id]: v })),
      }}
    >
      <div className="flex flex-col gap-2">
        {isMovingBlockInThisCard ? (
          <>
            {blockDropZones.map((zone: any, i: number) => (
              <React.Fragment key={`block-zone-${zone.index}`}>
                <DropZonePlaceholder
                  position={zone}
                  scope="card"
                  onDrop={(idx) => handleBlockDrop(card.id, idx)}
                  onCancel={cancelReorder}
                />
                {card.blocks[zone.index] && (
                  <BlockFrameItem 
                    block={card.blocks[zone.index]}
                    getBlockState={getBlockState}
                    blockTitles={blockTitles}
                    handleTitleChange={handleTitleChange}
                    setBlockState={setBlockState}
                    cardId={card.id}
                  />
                )}
              </React.Fragment>
            ))}
          </>
        ) : (
          <>
            {card.blocks.map((block: any) => (
              <BlockFrameItem 
                key={block.id}
                block={block}
                getBlockState={getBlockState}
                blockTitles={blockTitles}
                handleTitleChange={handleTitleChange}
                setBlockState={setBlockState}
                cardId={card.id}
              />
            ))}
          </>
        )}
      </div>
    </Card>
  );
}

function BlockFrameItem({ block, getBlockState, blockTitles, handleTitleChange, setBlockState, cardId }: any) {
  const { active, scope, source } = useReorderStore();
  const blockState = getBlockState(block.id);
  const isMovingBlock = active && scope === 'card' && source?.id === block.id;

  return (
    <BlockFrame
      id={block.id}
      type={block.type}
      title={blockTitles[block.id] ?? block.title}
      onTitleChange={handleTitleChange(block.id)}
      state={blockState}
      onStateChange={(s) => setBlockState(block.id, s)}
      reorderTrigger={
        <ReorderTrigger 
          itemId={block.id}
          containerId={cardId}
          type="block"
          scope="card"
        />
      }
      isReorderMoving={isMovingBlock}
      onClose={() => console.log(`Close block: ${block.id}`)}
      onSave={() => console.log(`Save block: ${block.id}`)}
    >
      <p className="text-sm text-ink font-mono">{block.content}</p>
    </BlockFrame>
  );
}

export default function CanvasPlayground() {
  return <CanvasContent />;
}
