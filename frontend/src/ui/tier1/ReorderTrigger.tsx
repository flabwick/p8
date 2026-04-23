'use client';

import React from 'react';
import IconButton from '@/ui/tier1/IconButton';
import Icon from '@/ui/tier1/Icon';
import { useReorderStore, ReorderScope } from '@/stores/reorderStore';

interface ReorderTriggerProps {
  itemId: string;
  containerId?: string;
  type: 'card' | 'block';
  scope: 'canvas' | 'card';
  disabled?: boolean;
}

export const ReorderTrigger: React.FC<ReorderTriggerProps> = ({
  itemId, containerId, type, scope, disabled
}) => {
  const { startReorder, cancelReorder, active, source } = useReorderStore();
  
  const isSource = active && source?.id === itemId && source?.type === type;
  
  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (disabled) return;
    
    if (isSource) {
      cancelReorder();
    } else {
      startReorder({ id: itemId, containerId, type }, scope);
    }
  };
  
  return (
    <IconButton
      onClick={handleClick}
      disabled={disabled || (active && !isSource)}
      variant={isSource ? 'primary' : 'ghost'}
      aria-label={isSource ? 'Cancel reorder' : `Reorder ${type}`}
      icon={isSource ? <Icon name="x" size="sm" /> : <Icon name="gripVertical" size="sm" />}
    />
  );
};

export default ReorderTrigger;
