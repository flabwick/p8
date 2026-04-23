'use client';

import React, { useState, useCallback } from 'react';
import type { OpenBlock } from '@/contracts/blocks/open';
import type { ShelfItem } from '@/ui/tier3/Shelf';
import type { LibraryFolder, LibraryItem } from '@/ui/tier3/Library';
import ContextMenu, { ContextMenuOption } from '@/ui/tier1/ContextMenu';

import type { BlockState } from '@/contracts/block';

export type OpenTab = 'shelf' | 'library';

export interface OpenBlockProps {
  block: OpenBlock;
  onUpdate: (payload: Partial<OpenBlock['payload']>) => void;
  onStateToggle?: (state: BlockState) => void;

  shelfItems: ShelfItem[];
  onShelfItemOpen?: (item: ShelfItem) => void;
  onShelfItemDelete?: (itemId: string) => void;
  onShelfItemRename?: (itemId: string) => void;
  onShelfItemMove?: (itemId: string) => void;
  onShelfCreate?: () => void;
  onShelfUpload?: () => void;

  libraryFolders: LibraryFolder[];
  libraryRootItems?: LibraryItem[];
  onLibraryItemOpen?: (item: LibraryItem) => void;
  onLibraryItemMove?: (itemId: string, destinationFolderId: string | null, destinationPath: string) => void;
  onLibraryFolderMove?: (folderId: string, destinationFolderId: string | null, destinationPath: string) => void;
  onLibraryItemRename?: (itemId: string) => void;
  onLibraryItemDelete?: (itemId: string) => void;
  onLibraryFolderRename?: (folderId: string) => void;
  onLibraryFolderDelete?: (folderId: string) => void;
  onLibraryCanvasCreate?: (folderId: string | null) => void;
  onLibraryFolderCreate?: (folderId: string | null) => void;
  onLibraryUpload?: (folderId: string | null) => void;

  className?: string;
}

export type LibraryFilterType = 'folder' | 'file' | 'function' | 'all';

export default function OpenBlockComponent({
  block,
  onUpdate,
  shelfItems = [],
  onShelfItemOpen,
  onShelfItemDelete,
  onShelfItemRename,
  onShelfItemMove,
  onShelfCreate,
  onShelfUpload,
  libraryFolders = [],
  libraryRootItems = [],
  onLibraryItemOpen,
  onLibraryItemMove,
  onLibraryFolderMove,
  onLibraryItemRename,
  onLibraryItemDelete,
  onLibraryFolderRename,
  onLibraryFolderDelete,
  onLibraryCanvasCreate,
  onLibraryFolderCreate,
  onLibraryUpload,
  className = '',
}: OpenBlockProps) {
  const activeTab = block.payload.activeTab ?? 'shelf';
  const searchQuery = block.payload.searchQuery ?? '';

  const setActiveTab = useCallback((tab: OpenTab) => {
    onUpdate({ activeTab: tab });
  }, [onUpdate]);

  const setSearchQuery = useCallback((query: string) => {
    onUpdate({ searchQuery: query });
  }, [onUpdate]);

  // Filter out canvas items — only allow folders and files
  const filteredShelfItems = shelfItems.filter((item) => item.type !== 'canvas');
  const filteredLibraryFolders = filterLibraryCanvases(libraryFolders);
  const filteredLibraryRootItems = (libraryRootItems ?? []).filter((item) => item.type !== 'canvas');

  return (
    <div
      className={[
        'flex flex-col',
        'bg-surface',
        '-mt-4 sm:-mt-6 -mx-4 sm:-mx-6 -mb-4 sm:-mb-6',
        'h-[320px] sm:h-[400px]',
        'w-[calc(100%+2rem)] sm:w-[calc(100%+3rem)]',
        className,
      ].filter(Boolean).join(' ')}
    >
      {/* Tab Strip */}
      <div className="flex shrink-0 items-center px-4 sm:px-6 border-b border-b-solid border-b-ink-light/40">
        <TabButton
          label="Shelf"
          isActive={activeTab === 'shelf'}
          onClick={() => setActiveTab('shelf')}
          count={filteredShelfItems.length}
        />
        <TabButton
          label="Library"
          isActive={activeTab === 'library'}
          onClick={() => setActiveTab('library')}
        />
      </div>

      {/* Tab Content */}
      <div className="min-w-0 flex-1 flex flex-col relative">
        {/* Scrollable Content Area */}
        <div className="flex-1 min-h-0 overflow-y-auto">
          {activeTab === 'shelf' && (
            <ShelfView
              items={filteredShelfItems}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              onItemOpen={onShelfItemOpen}
              onItemDelete={onShelfItemDelete}
              onItemRename={onShelfItemRename}
              onItemMove={onShelfItemMove}
              onShelfCreate={onShelfCreate}
              onShelfUpload={onShelfUpload}
            />
          )}

          {activeTab === 'library' && (
            <LibraryView
              folders={filteredLibraryFolders}
              rootItems={filteredLibraryRootItems}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              onItemOpen={onLibraryItemOpen}
              onItemMove={onLibraryItemMove}
              onFolderMove={onLibraryFolderMove}
              onItemRename={onLibraryItemRename}
              onItemDelete={onLibraryItemDelete}
              onFolderRename={onLibraryFolderRename}
              onFolderDelete={onLibraryFolderDelete}
              onCanvasCreate={onLibraryCanvasCreate}
              onFolderCreate={onLibraryFolderCreate}
              onUpload={onLibraryUpload}
            />
          )}
        </div>

        {/* Sticky Create Button */}
        <div className="shrink-0 p-2.5 bg-surface border-t border-t-solid border-t-ink-light/10">
          {activeTab === 'shelf' ? (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onShelfCreate}
                className={[
                  'flex-1 flex items-center justify-center gap-2 py-1.5 text-[11px] font-medium transition-all group',
                  'text-ink-light hover:text-ink hover:bg-state-hover/40',
                  'border border-dashed border-ink-light/30 rounded-sm',
                ].join(' ')}
              >
                <svg className="h-3.5 w-3.5 transition-transform group-hover:scale-110" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
                <span>New Canvas</span>
              </button>
              <button
                type="button"
                onClick={onShelfUpload}
                className={[
                  'flex items-center justify-center px-2.5 py-1.5 text-[11px] font-medium transition-all group',
                  'text-ink-light hover:text-ink hover:bg-state-hover/40',
                  'border border-dashed border-ink-light/30 rounded-sm',
                ].join(' ')}
                title="Upload file"
              >
                <svg className="h-3.5 w-3.5 transition-transform group-hover:scale-110" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                </svg>
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onLibraryCanvasCreate?.(null)}
                className={[
                  'flex-1 flex items-center justify-center gap-1.5 py-1.5 text-[11px] font-medium transition-all group',
                  'text-ink-light hover:text-ink hover:bg-state-hover/40',
                  'border border-dashed border-ink-light/30 rounded-sm',
                ].join(' ')}
              >
                <svg className="h-3.5 w-3.5 transition-transform group-hover:scale-110" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
                <span>Canvas</span>
              </button>
              <button
                type="button"
                onClick={() => onLibraryFolderCreate?.(null)}
                className={[
                  'flex-1 flex items-center justify-center gap-1.5 py-1.5 text-[11px] font-medium transition-all group',
                  'text-ink-light hover:text-ink hover:bg-state-hover/40',
                  'border border-dashed border-ink-light/30 rounded-sm',
                ].join(' ')}
              >
                <svg className="h-3.5 w-3.5 transition-transform group-hover:scale-110" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                </svg>
                <span>Folder</span>
              </button>
              <button
                type="button"
                onClick={() => onLibraryUpload?.(null)}
                className={[
                  'flex items-center justify-center px-2.5 py-1.5 text-[11px] font-medium transition-all group',
                  'text-ink-light hover:text-ink hover:bg-state-hover/40',
                  'border border-dashed border-ink-light/30 rounded-sm',
                ].join(' ')}
                title="Upload file"
              >
                <svg className="h-3.5 w-3.5 transition-transform group-hover:scale-110" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                </svg>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Tab Button ──────────────────────────────────────────────── */

interface TabButtonProps {
  label: string;
  isActive: boolean;
  onClick: () => void;
  count?: number;
}

function TabButton({ label, isActive, onClick, count }: TabButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        'relative flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-medium uppercase tracking-wider',
        'transition-colors duration-75',
        'cursor-pointer select-none',
        isActive
          ? 'text-ink bg-surface-deep border-b-2 border-b-solid border-b-primary'
          : 'text-ink-light hover:text-ink hover:bg-state-hover/40',
      ].join(' ')}
    >
      {label}
      {count !== undefined && count > 0 && (
        <span className="text-[10px] tabular-nums text-ink-light">
          {count}
        </span>
      )}
    </button>
  );
}

/* ── Shelf View (derived, no canvases) ───────────────────────── */

type ShelfFilterType = 'file' | 'function' | 'all';

function ShelfView({
  items,
  searchQuery,
  onSearchChange,
  onItemOpen,
  onItemDelete,
  onItemRename,
  onItemMove,
  onShelfCreate,
  onShelfUpload,
}: {
  items: ShelfItem[];
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onItemOpen?: (item: ShelfItem) => void;
  onItemDelete?: (itemId: string) => void;
  onItemRename?: (itemId: string) => void;
  onItemMove?: (itemId: string) => void;
  onShelfCreate?: () => void;
  onShelfUpload?: () => void;
}) {
  const [filter, setFilter] = useState<ShelfFilterType>('all');
  const [contextMenu, setContextMenu] = useState<{ x: number, y: number, options: ContextMenuOption[] } | null>(null);

  const filterOptions: { value: ShelfFilterType; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'file', label: 'File' },
    { value: 'function', label: 'Fn' },
  ];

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
        { label: 'New Canvas', onClick: () => onShelfCreate?.(), icon: <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg> },
        { label: 'Upload', onClick: () => onShelfUpload?.(), icon: <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg> }
      );
    }

    setContextMenu({ x: e.clientX, y: e.clientY, options });
  }, [onItemRename, onItemMove, onItemDelete, onShelfCreate, onShelfUpload]);

  const sortedItems = [...items]
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .filter((item) => {
      if (filter !== 'all' && item.type !== filter) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        return item.name.toLowerCase().includes(q) || item.filePath?.toLowerCase().includes(q);
      }
      return true;
    });

  return (
    <div
      className="flex flex-col min-w-0 flex-1 bg-surface"
      onContextMenu={(e) => handleContextMenu(e, 'root')}
    >
      <div className="shrink-0 px-4 sm:px-6 pt-1">
        {/* Header */}
        <div className="flex items-center justify-between py-1 uppercase tracking-wider">
          <h3 className="text-[11px] font-semibold text-ink-light">Shelf</h3>
          <span className="text-[10px] text-ink-light tabular-nums">
            {sortedItems.length} / {items.length}
          </span>
        </div>

        {/* Search */}
        <div className="pb-1">
          <div className="relative">
            <svg className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-ink-light/50 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search…"
              className="w-full h-6 pl-7 pr-2 text-[11px] bg-transparent border border-solid border-ink-light/30 rounded-sm text-ink placeholder:text-ink-light/40 focus:border-ink-light/60 focus:outline-none transition-colors"
            />
          </div>
        </div>

        {/* Filter toggles */}
        <div className="flex items-center gap-0.5 pb-1">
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
      </div>

      {/* Item List */}
      <div className="flex-1 min-w-0 px-4 sm:px-6 pb-4 sm:pb-6">
        {sortedItems.length === 0 && (
          <div className="py-4 text-center">
            <p className="text-[11px] text-ink-light/60">
              {searchQuery || filter !== 'all' ? 'No matching items' : 'No files or functions on shelf.'}
            </p>
          </div>
        )}

        {sortedItems.map((item) => {
          const colors = typeColors[item.type] ?? typeColors.file;

          return (
            <div
              key={item.id}
              onContextMenu={(e) => handleContextMenu(e, 'item', item)}
              className={[
                'group flex items-center gap-1.5 py-0.5 cursor-default min-w-0',
                'transition-colors duration-75',
                'border-l-2 border-l-solid',
                colors.border,
                'hover:bg-state-hover/40',
              ].join(' ')}
            >
              {/* Icon */}
              <span className={colors.icon}>
                {itemTypeIcon(item.type)}
              </span>

              {/* Name */}
              <button
                type="button"
                onClick={() => onItemOpen?.(item)}
                className="flex-1 min-w-0 text-left py-0.5 cursor-pointer"
              >
                <span className="text-xs truncate block text-ink/80">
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

/* ── Library View (derived, no canvases) ─────────────────────── */

function LibraryView({
  folders,
  rootItems,
  searchQuery,
  onSearchChange,
  onItemOpen,
  onItemMove,
  onFolderMove,
  onItemRename,
  onItemDelete,
  onFolderRename,
  onFolderDelete,
  onCanvasCreate,
  onFolderCreate,
  onUpload,
}: {
  folders: LibraryFolder[];
  rootItems: LibraryItem[];
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onItemOpen?: (item: LibraryItem) => void;
  onItemMove?: (itemId: string, destFolderId: string | null, destPath: string) => void;
  onFolderMove?: (folderId: string, destFolderId: string | null, destPath: string) => void;
  onItemRename?: (itemId: string) => void;
  onItemDelete?: (itemId: string) => void;
  onFolderRename?: (folderId: string) => void;
  onFolderDelete?: (folderId: string) => void;
  onCanvasCreate?: (folderId: string | null) => void;
  onFolderCreate?: (folderId: string | null) => void;
  onUpload?: (folderId: string | null) => void;
}) {
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(
    new Set(folders.map((f) => f.id))
  );
  const [filter, setFilter] = useState<LibraryFilterType>('all');
  const [contextMenu, setContextMenu] = useState<{ x: number, y: number, options: ContextMenuOption[] } | null>(null);

  const filterOptions: { value: LibraryFilterType; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'folder', label: 'Folders' },
    { value: 'file', label: 'File' },
    { value: 'function', label: 'Fn' },
  ];

  const handleContextMenu = useCallback((e: React.MouseEvent, type: 'item' | 'folder' | 'root', id?: string) => {
    e.preventDefault();
    e.stopPropagation();

    const options: ContextMenuOption[] = [];

    if (type === 'item' && id) {
      options.push(
        { label: 'Rename', onClick: () => onItemRename?.(id), icon: <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg> },
        { label: 'Move', onClick: () => {}, icon: <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" /></svg> },
        { label: 'Delete', onClick: () => onItemDelete?.(id), danger: true, icon: <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg> }
      );
    } else if (type === 'folder' && id) {
      options.push(
        { label: 'New Canvas', onClick: () => onCanvasCreate?.(id), icon: <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg> },
        { label: 'New Folder', onClick: () => onFolderCreate?.(id), icon: <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" /></svg> },
        { label: 'Upload', onClick: () => onUpload?.(id), icon: <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg> },
        { label: 'Rename', onClick: () => onFolderRename?.(id), icon: <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg> },
        { label: 'Move', onClick: () => {}, icon: <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" /></svg> },
        { label: 'Delete', onClick: () => onFolderDelete?.(id), danger: true, icon: <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg> }
      );
    } else {
      options.push(
        { label: 'New Canvas', onClick: () => onCanvasCreate?.(null), icon: <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg> },
        { label: 'New Folder', onClick: () => onFolderCreate?.(null), icon: <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" /></svg> },
        { label: 'Upload', onClick: () => onUpload?.(null), icon: <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg> }
      );
    }

    setContextMenu({ x: e.clientX, y: e.clientY, options });
  }, [onItemRename, onItemDelete, onFolderRename, onFolderDelete, onCanvasCreate, onFolderCreate, onUpload]);

  return (
    <div
      className="flex flex-col text-xs flex-1 bg-surface"
      onContextMenu={(e) => handleContextMenu(e, 'root')}
    >
      <div className="shrink-0 px-4 sm:px-6 pt-1">
        {/* Header */}
        <div className="flex items-center justify-between py-1 uppercase tracking-wider">
          <h3 className="text-[11px] font-semibold text-ink-light">Library</h3>
        </div>

        {/* Search */}
        <div className="pb-1">
          <div className="relative">
            <svg className="absolute left-1.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-ink-light/50 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search…"
              className="w-full h-6 pl-6 pr-1.5 text-[11px] bg-transparent border border-solid border-ink-light/30 rounded-sm text-ink placeholder:text-ink-light/40 focus:border-ink-light/60 focus:outline-none transition-colors"
            />
          </div>
        </div>

        {/* Filter toggles */}
        <div className="flex items-center gap-0.5 pb-1">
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
      </div>

      {/* Tree Area */}
      <div className="relative flex-1 px-4 sm:px-6 pb-4 sm:pb-6">
        {/* Empty State */}
        {folders.length === 0 && rootItems.length === 0 && (
          <div className="py-4 text-center">
            <p className="text-[11px] text-ink-light">
              Empty. Move items from the Shelf to organise.
            </p>
          </div>
        )}

        {/* Root Items */}
        {rootItems
          .filter((item) => {
            if (filter !== 'all' && item.type !== filter) return false;
            if (searchQuery) {
              const q = searchQuery.toLowerCase();
              return item.name.toLowerCase().includes(q) || item.filePath?.toLowerCase().includes(q);
            }
            return true;
          })
          .map((item) => (
            <LibraryItemRow
              key={item.id}
              item={item}
              depth={0}
              onOpen={() => onItemOpen?.(item)}
              onContextMenu={(e) => handleContextMenu(e, 'item', item.id)}
            />
          ))}

        {/* Folders */}
        {folders.map((folder) => (
          <FolderTree
            key={folder.id}
            folder={folder}
            isExpanded={expandedFolders.has(folder.id)}
            onToggle={() => setExpandedFolders((prev) => {
              const next = new Set(prev);
              if (next.has(folder.id)) next.delete(folder.id); else next.add(folder.id);
              return next;
            })}
            onItemOpen={onItemOpen}
            onItemMove={onItemMove}
            onFolderMove={onFolderMove}
            depth={0}
            search={searchQuery}
            filter={filter}
            onContextMenu={handleContextMenu}
          />
        ))}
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

/* ── Folder Tree (recursive, no canvases) ────────────────────── */

function FolderTree({
  folder,
  isExpanded,
  onToggle,
  onItemOpen,
  depth,
  search,
  filter,
  onContextMenu,
}: {
  folder: LibraryFolder;
  isExpanded: boolean;
  onToggle: () => void;
  onItemOpen?: (item: LibraryItem) => void;
  onItemMove?: (itemId: string, destFolderId: string | null, destPath: string) => void;
  onFolderMove?: (folderId: string, destFolderId: string | null, destPath: string) => void;
  depth: number;
  search: string;
  filter: LibraryFilterType;
  onContextMenu: (e: React.MouseEvent, type: 'item' | 'folder', id: string) => void;
}) {
  const paddingLeft = depth * 16 + 8;
  const folderColors = typeColors.folder;

  return (
    <div>
      {/* Folder Header */}
      <div
        className={[
          'group flex items-center gap-1 px-0 py-0.5 cursor-default',
          'transition-colors duration-75 select-none',
          'border-l-2 border-l-solid',
          folderColors.border,
          'hover:bg-state-hover/40',
        ].join(' ')}
        style={{ paddingLeft: `${paddingLeft}px` }}
        onClick={onToggle}
        onContextMenu={(e) => onContextMenu(e, 'folder', folder.id)}
      >
        {/* Chevron */}
        <svg
          className={[
            'shrink-0 h-3 w-3 text-ink-light transition-transform duration-100',
            isExpanded ? 'rotate-90' : '',
          ].join(' ')}
          fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
        </svg>

        {/* Folder icon */}
        <span className={folderColors.icon}>
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
          </svg>
        </span>

        {/* Name */}
        <span className="text-xs truncate text-ink/90 flex-1 min-w-0">
          {folder.name}
        </span>

        {/* Actions */}
        <div className="flex items-center gap-0.5 ml-1">
          <button
            type="button"
            onClick={(e) => onContextMenu(e, 'folder', folder.id)}
            className="p-0.5 rounded-sm text-ink-light/50 opacity-0 group-hover:opacity-100 hover:text-ink hover:bg-state-hover transition-all"
            aria-label={`Menu for ${folder.name}`}
          >
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
            </svg>
          </button>
        </div>

        {/* Item count */}
        {folder.items.length > 0 && (
          <span className="shrink-0 text-[10px] text-ink-light tabular-nums">
            {folder.items.length}
          </span>
        )}
      </div>

      {/* Expanded Content */}
      {isExpanded && (
        <div>
          {/* Subfolders */}
          {folder.subfolders.map((subfolder) => (
            <FolderTree
              key={subfolder.id}
              folder={subfolder}
              isExpanded={true}
              onToggle={() => {}}
              onItemOpen={onItemOpen}
              depth={depth + 1}
              search={search}
              filter={filter}
              onContextMenu={onContextMenu}
            />
          ))}

          {/* Items */}
          {folder.items
            .filter((item) => {
              if (filter !== 'all' && item.type !== filter) return false;
              if (search) {
                const q = search.toLowerCase();
                return item.name.toLowerCase().includes(q) || item.filePath?.toLowerCase().includes(q);
              }
              return true;
            })
            .map((item) => (
              <LibraryItemRow
                key={item.id}
                item={item}
                depth={depth + 1}
                onOpen={() => onItemOpen?.(item)}
                onContextMenu={(e) => onContextMenu(e, 'item', item.id)}
              />
            ))}
        </div>
      )}
    </div>
  );
}

/* ── Library Item Row ────────────────────────────────────────── */

function LibraryItemRow({
  item,
  depth,
  onOpen,
  onContextMenu,
}: {
  item: LibraryItem;
  depth: number;
  onOpen?: () => void;
  onContextMenu: (e: React.MouseEvent) => void;
}) {
  const colors = typeColors[item.type] ?? typeColors.file;
  const paddingLeft = depth * 16 + 8;

  return (
    <div
      className={[
        'group flex items-center gap-1.5 px-0 py-0.5 cursor-default',
        'transition-colors duration-75',
        'border-l-2 border-l-solid',
        colors.border,
        'hover:bg-state-hover/40',
      ].join(' ')}
      style={{ paddingLeft: `${paddingLeft}px` }}
      onContextMenu={onContextMenu}
    >
      {/* Icon */}
      <span className={colors.icon}>
        {itemTypeIcon(item.type)}
      </span>

      {/* Name */}
      <button
        type="button"
        onClick={onOpen}
        className="flex-1 min-w-0 text-left py-0.5 cursor-pointer"
      >
        <span className="text-xs truncate block text-ink/80">
          {item.name}
        </span>
      </button>

      {/* Actions */}
      <div className="flex items-center gap-0.5 ml-1">
        <button
          type="button"
          onClick={onContextMenu}
          className="p-0.5 rounded-sm text-ink-light/50 opacity-0 group-hover:opacity-100 hover:text-ink hover:bg-state-hover transition-all"
          aria-label={`Menu for ${item.name}`}
        >
          <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
          </svg>
        </button>
      </div>

      {/* Type badge */}
      <span className={
        ['text-[9px] font-medium px-1 rounded-sm', colors.badge].join(' ')
      }>
        {item.type === 'function' ? 'fn' : item.type.slice(0, 3)}
      </span>
    </div>
  );
}

/* ── Helpers ─────────────────────────────────────────────────── */

function filterLibraryCanvases(folders: LibraryFolder[]): LibraryFolder[] {
  return folders.map((folder) => ({
    ...folder,
    items: folder.items.filter((item) => item.type !== 'canvas'),
    subfolders: filterLibraryCanvases(folder.subfolders),
  }));
}

function relativeTime(date: Date): string {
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

function itemTypeIcon(type: ShelfItem['type'] | LibraryItem['type']): React.ReactNode {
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
    case 'folder':
      return (
        <svg className="h-3.5 w-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
        </svg>
      );
  }
}

const typeColors: Record<string, { border: string; icon: string; badge: string }> = {
  canvas:   { border: 'border-l-accent-blue/40',    icon: 'text-accent-blue/70',    badge: 'bg-accent-blue/15 text-accent-blue/80' },
  file:     { border: 'border-l-pastel-green/50',    icon: 'text-pastel-green/80',    badge: 'bg-pastel-green/15 text-pastel-green/90' },
  function: { border: 'border-l-pastel-lavender/50', icon: 'text-pastel-lavender/80', badge: 'bg-pastel-lavender/15 text-pastel-lavender/90' },
  folder:   { border: 'border-l-pastel-peach/40',    icon: 'text-pastel-peach/80',    badge: 'bg-pastel-peach/15 text-pastel-peach/90' },
};
