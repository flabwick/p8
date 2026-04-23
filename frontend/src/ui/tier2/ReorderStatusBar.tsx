'use client';

import React from 'react';
import Button from '@/ui/tier1/Button';
import Icon from '@/ui/tier1/Icon';

interface ReorderStatusBarProps {
  message: string;
  onCancel: () => void;
}

export const ReorderStatusBar: React.FC<ReorderStatusBarProps> = ({
  message,
  onCancel,
}) => {
  return (
    <div className="sticky top-4 z-50 flex items-center justify-between gap-4 rounded-lg bg-primary px-4 py-2 text-primary-foreground shadow-lg animate-in fade-in slide-in-from-top-4 duration-300">
      <div className="flex items-center gap-2">
        <Icon name="gripVertical" size="sm" />
        <span className="text-sm font-medium">{message}</span>
      </div>
      <Button
        variant="secondary"
        size="sm"
        onClick={onCancel}
        className="h-8 px-3 text-xs"
      >
        Cancel
      </Button>
    </div>
  );
};

export default ReorderStatusBar;
