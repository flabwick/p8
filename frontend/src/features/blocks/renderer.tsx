import { Block } from '@/contracts/block';
import { BLOCK_REGISTRY } from './registry';
import { ComponentType } from 'react';

interface BlockRendererProps {
  block: Block;
  onUpdate: (id: string, payload: Partial<any>) => void;
  onStateToggle: (id: string, key: keyof Block['state']) => void;
}

export function BlockRenderer({ block, onUpdate, onStateToggle }: BlockRendererProps) {
  const { Component } = BLOCK_REGISTRY[block.type];
  
  // Safe cast: registry guarantees Component matches block.type
  const TypedComponent = Component as ComponentType<{ block: typeof block }>;
  
  return (
    <TypedComponent 
      block={block}
      onUpdate={(payload) => onUpdate(block.id, payload)}
      onStateToggle={(key) => onStateToggle(block.id, key)}
    />
  );
}
