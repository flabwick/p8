export interface DropZonePosition {
  index: number;              // Position in the list
  label: string;              // e.g., "Before Card 3", "After Block 2"
  disabled: boolean;          // Can't drop here?
  adjacentTo?: string;        // For visual grouping
}

export const calculateCardDropZones = (
  cards: { id: string }[],
  sourceCardId: string | null
): DropZonePosition[] => {
  if (!sourceCardId) return [];
  
  const sourceIndex = cards.findIndex(c => c.id === sourceCardId);
  if (sourceIndex === -1) return [];
  
  const zones: DropZonePosition[] = cards.map((card, index) => {
    // Hide drop zone at source position and immediately after
    // (index === sourceIndex is Before source, index === sourceIndex + 1 is After source)
    const isAdjacentToSource = index === sourceIndex || index === sourceIndex + 1;
    
    return {
      index,
      label: `Card position ${index + 1}`,
      disabled: isAdjacentToSource,
      adjacentTo: card.id
    };
  });

  zones.push({
    // Add "end of canvas" drop zone
    index: cards.length,
    label: 'End of canvas',
    disabled: sourceIndex === cards.length - 1,
    adjacentTo: undefined
  });

  return zones;
};

export const calculateBlockDropZones = (
  blocks: { id: string; type: string }[],
  sourceBlockId: string | null
): DropZonePosition[] => {
  if (!sourceBlockId) return [];
  
  const sourceIndex = blocks.findIndex(b => b.id === sourceBlockId);
  if (sourceIndex === -1) return [];
  
  const zones: DropZonePosition[] = blocks.map((block, index) => {
    const isAdjacentToSource = index === sourceIndex || index === sourceIndex + 1;
    
    return {
      index,
      label: `Before ${block.type} block`,
      disabled: isAdjacentToSource,
      adjacentTo: block.id
    };
  });

  zones.push({
    index: blocks.length,
    label: 'End of card',
    disabled: sourceIndex === blocks.length - 1,
    adjacentTo: undefined
  });

  return zones;
};
