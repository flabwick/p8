import { Block, BlockState } from '@/contracts/block';
import { BLOCK_REGISTRY } from './registry';
import { ComponentType } from 'react';
import BlockFrame, { BlockFrameState } from '@/ui/tier2/BlockFrame';

interface BlockRendererProps {
  block: Block;
  onUpdate: (id: string, payload: Partial<any>) => void;
  onDelete: (id: string) => void;
  onStateToggle: (id: string, state: BlockState) => void;
  reorderTrigger?: React.ReactNode;
  onSave?: () => void;
  isMoving?: boolean;
  /** Whether this block is saved to shelf */
  isSaved?: boolean;
  /** Callback when save state changes */
  onSavedChange?: (saved: boolean) => void;
  /** Optional title to display in block header */
  title?: string | undefined;
}

export default function BlockRenderer({
  block,
  onUpdate,
  onDelete,
  onStateToggle,
  reorderTrigger,
  onSave,
  isMoving,
  isSaved = false,
  onSavedChange,
  title,
}: BlockRendererProps) {
  const { Component } = BLOCK_REGISTRY[block.type];
  
  // Safe cast: registry guarantees Component matches block.type
  const TypedComponent = Component as ComponentType<{ 
    block: typeof block;
    onUpdate: (payload: Partial<any>) => void;
    onDelete: () => void;
    onStateToggle: (state: BlockState) => void;
    reorderTrigger?: React.ReactNode;
    isMoving?: boolean;
  }>;
  
  return (
    <BlockFrame
      id={block.id}
      type={block.type}
      title={title}
      state={block.state as BlockFrameState}
      onStateChange={(newState) => {
        onStateToggle(block.id, newState);
      }}
      onClose={() => onDelete(block.id)}
      reorderTrigger={reorderTrigger}
      onSave={onSave}
      isReorderMoving={isMoving}
      isSaved={isSaved}
      onSavedChange={onSavedChange}
    >
      <TypedComponent 
        block={block}
        onUpdate={(payload) => onUpdate(block.id, payload)}
        onDelete={() => onDelete(block.id)}
        onStateToggle={(state) => onStateToggle(block.id, state)}
        reorderTrigger={reorderTrigger}
        isMoving={isMoving}
      />
    </BlockFrame>
  );
}
