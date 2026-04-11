'use client';

import React from 'react';

export interface TabItem {
  id: string;
  label: string;
  count?: number;
}

export interface TabStripProps {
  tabs: TabItem[];
  activeId: string;
  onSelect: (id: string) => void;
  className?: string;
}

export default function TabStrip({
  tabs,
  activeId,
  onSelect,
  className = '',
}: TabStripProps) {
  function handleKeyDown(e: React.KeyboardEvent) {
    const currentIndex = tabs.findIndex((t) => t.id === activeId);
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const next = tabs[(currentIndex + 1) % tabs.length];
      onSelect(next.id);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const prev = tabs[(currentIndex - 1 + tabs.length) % tabs.length];
      onSelect(prev.id);
    }
  }

  return (
    <div
      role="tablist"
      onKeyDown={handleKeyDown}
      className={[
        'flex items-end gap-0',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeId;
        return (
          <button
            key={tab.id}
            role="tab"
            aria-selected={isActive}
            aria-controls={`tabpanel-${tab.id}`}
            onClick={() => onSelect(tab.id)}
            className={[
              'px-4 py-2 text-sm font-bold',
              'border-b-2 border-solid',
              'cursor-pointer select-none',
              isActive
                ? 'border-b-ink text-ink bg-surface-raised'
                : 'border-b-transparent text-ink-muted hover:text-ink',
            ].join(' ')}
          >
            {tab.label}
            {tab.count !== undefined && (
              <span className="ml-2 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[10px] font-bold bg-ink-light text-surface-raised">
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
