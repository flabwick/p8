'use client';

import React, { useState, useCallback } from 'react';
import ContextMenu, { ContextMenuOption } from '@/ui/tier1/ContextMenu';

export type ShelfItemType = 'canvas' | 'file' | 'function' | 'text';

export interface ShelfItem {
  id: string;
  name: string;
  type: ShelfItemType;
  createdAt: Date;
  filePath?: string;
  canvasId?: string;
}

export interface ShelfProps {
  items: ShelfItem[];
  onItemOpen?: (item: ShelfItem) => void;
  onItemDelete?: (itemId: string) => void;
  onItemRename?: (itemId: string) => void;
  onItemMove?: (itemId: string) => void;
  onShelfCreateCanvas?: () => void;
  onUpload?: () => void;
  currentCanvasId?: string;
}

function relativeTime(date: Date): string {
  if (!date || isNaN(date.getTime())) return '...';
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'now';
  if (diffMins < 60) return `${diffMins}m`;
  if (diffHours < 24) return `${diffHours}h`;
  if (diffDays < 7) return `${diffDays}d`;
  return date.toLocaleDateString();
}

function itemTypeIcon(type: ShelfItemType): React.ReactNode {
  switch (type) {
    case 'canvas':
      return (
        <svg className="h-3.5 w-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z" />
        </svg>
      );
    case 'file':
      return (
        <svg className="h-3.5 w-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      );
    case 'function':
      return (
        <svg className="h-3.5 w-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
        </svg>
      );
    case 'text':
      return (
        <svg className="h-3.5 w-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      );
  }
}

const typeColors: Record<ShelfItemType, { border: string; icon: string; badge: string }> = {
  canvas:   { border: 'border-l-accent-blue/40',    icon: 'text-accent-blue/70',    badge: 'bg-accent-blue/15 text-accent-blue/80' },
  file:     { border: 'border-l-pastel-green/50',    icon: 'text-pastel-green/80',    badge: 'bg-pastel-green/15 text-pastel-green/90' },
  function: { border: 'border-l-pastel-lavender/50', icon: 'text-pastel-lavender/80', badge: 'bg-pastel-lavender/15 text-pastel-lavender/90' },
  text:     { border: 'border-l-amber-400/50',        icon: 'text-amber-600/80',        badge: 'bg-amber-100/80 text-amber-700/90' },
};

const filterOptions: { value: ShelfItemType | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'canvas', label: 'Canvas' },
  { value: 'file', label: 'File' },
  { value: 'function', label: 'Fn' },
  { value: 'text', label: 'Text' },
];

export default function Shelf({
  items = [],
  onItemOpen,
  onItemDelete,
  onItemRename,
  onItemMove,
  onShelfCreateCanvas,
  onUpload,
  currentCanvasId,
}: ShelfProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<ShelfItemType | 'all'>('canvas'); // Default to canvas
  const [contextMenu, setContextMenu] = useState<{ x: number, y: number, options: ContextMenuOption[] } | null>(null);

  const handleContextMenu = useCallback((e: React.MouseEvent, type: 'item' | 'root', item?: ShelfItem) => {
    e.preventDefault();
    e.stopPropagation();

    const options: ContextMenuOption[] = [];

    if (type === 'item' && item) {
      options.push(
        { label: 'Rename', onClick: () => onItemRename?.(item.id), icon: <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg> },
        { label: 'Move to Library', onClick: () => onItemMove?.(item.id), icon: <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" /></svg> },
        { label: 'Delete', onClick: () => onItemDelete?.(item.id), danger: true, icon: <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg> }
      );
    } else {
      options.push(
        { label: 'New Canvas', onClick: () => onShelfCreateCanvas?.(), icon: <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg> },
        { label: 'Upload', onClick: () => onUpload?.(), icon: <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg> }
      );
    }

    setContextMenu({ x: e.clientX, y: e.clientY, options });
  }, [onItemRename, onItemMove, onItemDelete, onShelfCreateCanvas, onUpload]);

  const sortedItems = [...items]
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .filter((item) => {
      if (filter !== 'all' && item.type !== filter) return false;
      if (search) {
        const q = search.toLowerCase();
        return item.name.toLowerCase().includes(q) || item.filePath?.toLowerCase().includes(q);
      }
      return true;
    });

  return (
    <div
      className="flex flex-col text-xs min-h-full bg-surface"
      onContextMenu={(e) => handleContextMenu(e, 'root')}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-1.5 uppercase tracking-wider">
        <h3 className="text-[11px] font-semibold text-ink-light">Shelf</h3>
        <span className="text-[10px] text-ink-light tabular-nums">
          {sortedItems.length} / {items.length}
        </span>
      </div>

      {/* Search */}
      <div className="px-2 pb-1.5">
        <div className="relative">
          <svg className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-ink-light/50 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search…"
            className="w-full h-6 pl-7 pr-2 text-[11px] bg-transparent border border-solid border-ink-light/30 rounded-sm text-ink placeholder:text-ink-light/40 focus:border-ink-light/60 focus:outline-none transition-colors"
          />
        </div>
      </div>

      {/* Filter toggles */}
      <div className="flex items-center gap-0.5 px-2 pb-1.5">
        {filterOptions.map((opt) => {
          const active = filter === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => setFilter(opt.value)}
              className={[
                'px-1.5 py-0.5 text-[10px] font-medium rounded-sm transition-colors',
                active
                  ? 'bg-state-hover text-ink'
                  : 'text-ink-light/60 hover:text-ink/80 hover:bg-state-hover/30',
              ].join(' ')}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Item List */}
      <div className="flex flex-col">
        {sortedItems.length === 0 && (
          <div className="px-3 py-6 text-center">
            <p className="text-[11px] text-ink-light/60">
              {search || filter !== 'all' ? 'No matching items' : 'Empty. New canvases and files appear here.'}
            </p>
          </div>
        )}

        {sortedItems.map((item) => {
          const isActive = item.canvasId === currentCanvasId;
          const colors = typeColors[item.type];

          return (
            <div
              key={item.id}
              onContextMenu={(e) => handleContextMenu(e, 'item', item)}
              className={[
                'group flex items-center gap-1.5 px-2 py-0.5 cursor-default',
                'transition-colors duration-75',
                'border-l-2 border-l-solid',
                colors.border,
                isActive
                  ? 'bg-state-hover/60'
                  : 'hover:bg-state-hover/40',
              ].join(' ')}
            >
              {/* Icon — tinted by type */}
              <span className={colors.icon}>
                {itemTypeIcon(item.type)}
              </span>

              {/* Name */}
              <button
                type="button"
                onClick={() => onItemOpen?.(item)}
                className="flex-1 min-w-0 text-left py-0.5 cursor-pointer"
              >
                <span
                  className={[
                    'text-xs truncate block',
                    isActive ? 'text-ink font-medium' : 'text-ink/80',
                  ].join(' ')}
                >
                  {item.name}
                </span>
              </button>

              {/* Type badge + Time */}
              <div className="shrink-0 flex items-center gap-1">
                <span className={
                  ['text-[9px] font-medium px-1 rounded-sm', colors.badge].join(' ')
                }>
                  {item.type === 'function' ? 'fn' : item.type.slice(0, 3)}
                </span>
                <span className="text-[10px] text-ink-light/60 tabular-nums" suppressHydrationWarning>
                  {relativeTime(item.createdAt)}
                </span>

                {/* Actions */}
                <div className="flex items-center gap-0.5 ml-1">
                  <button
                    type="button"
                    onClick={(e) => handleContextMenu(e, 'item', item)}
                    className="p-0.5 rounded-sm text-ink-light/50 opacity-0 group-hover:opacity-100 hover:text-ink hover:bg-state-hover transition-all"
                    aria-label={`Menu for ${item.name}`}
                  >
                    <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          options={contextMenu.options}
          onClose={() => setContextMenu(null)}
        />
      )}
    </div>
  );
}
