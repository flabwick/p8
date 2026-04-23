'use client';

import React, { useMemo, useCallback } from 'react';
import Canvas from '@/ui/tier3/Canvas';
import ConnectedCard from '@/features/cards/ConnectedCard';
import { useCanvasStore } from '@/stores/canvasStore';
import { useReorderStore } from '@/stores/reorderStore';
import { calculateCardDropZones } from '@/lib/reorderLogic';
import DropZonePlaceholder from '@/ui/tier1/DropZonePlaceholder';
import ReorderStatusBar from '@/ui/tier2/ReorderStatusBar';
import CardInsertButton from '@/ui/tier1/CardInsertButton';

export interface CanvasViewProps {
  id: string;
}

function CanvasContent({ id }: CanvasViewProps) {
  const canvasRow = useCanvasStore((state) => state.canvas);
  const cards = useCanvasStore((state) => state.cards);
  const { reorderCards } = useCanvasStore();
  
  const { active, scope, source, cancelReorder, completeReorder } = useReorderStore();

  // Only calculate when in canvas reorder mode with a card source
  const dropZones = useMemo(() => {
    if (scope !== 'canvas' || source?.type !== 'card') return [];
    return calculateCardDropZones(cards, source.id);
  }, [cards, scope, source]);

  const handleCardDrop = useCallback(async (targetIndex: number) => {
    if (!source || source.type !== 'card') return;
    
    const orderedIds = cards.map(c => c.id).filter(cardId => cardId !== source.id);
    orderedIds.splice(targetIndex, 0, source.id);
    
    await reorderCards(id, orderedIds);
    completeReorder();
  }, [source, cards, id, reorderCards, completeReorder]);

  if (!canvasRow || canvasRow.id !== id) {
    return (
      <div className="flex items-center justify-center h-full text-ink-light italic">
        Loading canvas...
      </div>
    );
  }

  const movingCardId = source?.type === 'card' 
    ? cards.find(c => c.id === source.id)?.id || ''
    : '';

  return (
    <div className="relative">
      <Canvas className="max-w-4xl mx-auto">
        <div className="flex flex-col gap-2">
          {/* If reordering, show cards interspersed with drop zones */}
          {active && scope === 'canvas' && source?.type === 'card' ? (
            <>
              {dropZones.map((zone, i) => (
                <React.Fragment key={`zone-${zone.index}`}>
                  <DropZonePlaceholder
                    position={zone}
                    scope="canvas"
                    onDrop={handleCardDrop}
                    onCancel={cancelReorder}
                  />
                  {cards[zone.index] && (
                    <ConnectedCard 
                      id={cards[zone.index].id} 
                      canvasId={id}
                    />
                  )}
                </React.Fragment>
              ))}
            </>
          ) : (
            /* Normal mode: render cards with insert buttons */
            <>
              {/* Insert button at the top */}
              <CardInsertButton 
                canvasId={id} 
                position={0} 
                variant="above"
              />
              
              {/* Render cards with insert buttons between them */}
              {cards.map((card, index) => (
                <React.Fragment key={card.id}>
                  <ConnectedCard 
                    id={card.id} 
                    canvasId={id}
                  />
                  {/* Insert button between cards */}
                  {index < cards.length - 1 && (
                    <CardInsertButton 
                      canvasId={id} 
                      position={index + 1} 
                      variant="between"
                    />
                  )}
                </React.Fragment>
              ))}
              
              {/* Insert button at the bottom */}
              {cards.length > 0 && (
                <CardInsertButton 
                  canvasId={id} 
                  position={cards.length} 
                  variant="below"
                />
              )}
            </>
          )}

          {cards.length === 0 && !active && (
            <div className="text-center py-20 border-2 border-dashed border-ink-light/20 rounded-lg">
              <p className="text-ink-light">No cards in this canvas yet.</p>
              <button
                type="button"
                onClick={() => useCanvasStore.getState().createCard(id)}
                className="mt-4 px-4 py-2 bg-surface-raised border-2 border-solid border-ink text-sm font-bold shadow-hard-sm hover:translate-x-[1px] hover:translate-y-[1px] transition-transform"
              >
                Add Card
              </button>
            </div>
          )}
        </div>
      </Canvas>
    </div>
  );
}

export default function CanvasView({ id }: CanvasViewProps) {
  return <CanvasContent id={id} />;
}
