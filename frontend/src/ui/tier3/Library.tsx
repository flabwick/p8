'use client';

import React, { useState, useCallback, useRef, useEffect } from 'react';
import ContextMenu, { ContextMenuOption } from '@/ui/tier1/ContextMenu';

const typeColors: Record<LibraryItemType, { border: string; icon: string; badge: string }> = {
  canvas:   { border: 'border-l-accent-blue/40',    icon: 'text-accent-blue/70',    badge: 'bg-accent-blue/15 text-accent-blue/80' },
  file:     { border: 'border-l-pastel-green/50',    icon: 'text-pastel-green/80',    badge: 'bg-pastel-green/15 text-pastel-green/90' },
  function: { border: 'border-l-pastel-lavender/50', icon: 'text-pastel-lavender/80', badge: 'bg-pastel-lavender/15 text-pastel-lavender/90' },
  folder:   { border: 'border-l-pastel-peach/40',    icon: 'text-pastel-peach/80',    badge: 'bg-pastel-peach/15 text-pastel-peach/90' },
  text:     { border: 'border-l-amber-400/50',        icon: 'text-amber-600/80',        badge: 'bg-amber-100/80 text-amber-700/90' },
};

export type LibraryItemType = 'canvas' | 'file' | 'function' | 'folder' | 'text';

export type LibraryFilter = LibraryItemType | 'all';

const filterOptions: { value: LibraryFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'folder', label: 'Folders' },
  { value: 'canvas', label: 'Canvas' },
  { value: 'file', label: 'File' },
  { value: 'function', label: 'Fn' },
  { value: 'text', label: 'Text' },
];

export interface LibraryItem {
  id: string;
  name: string;
  type: LibraryItemType;
  filePath?: string;
  canvasId?: string;
}

export interface LibraryFolder {
  id: string;
  name: string;
  path: string;
  items: LibraryItem[];
  subfolders: LibraryFolder[];
}

/* ── Drag Types ──────────────────────────────────────────────── */

type DragType = 'item' | 'folder';

interface DragInfo {
  id: string;
  name: string;
  type: DragType;
  sourceFolderId: string | null;
}

/* ── Props ───────────────────────────────────────────────────── */

export interface LibraryProps {
  folders: LibraryFolder[];
  rootItems?: LibraryItem[];
  onItemOpen?: (item: LibraryItem) => void;
  onItemMove?: (itemId: string, destFolderId: string | null, destPath: string) => void;
  onFolderMove?: (folderId: string, destFolderId: string | null, destPath: string) => void;
  onItemRename?: (itemId: string) => void;
  onItemDelete?: (itemId: string) => void;
  onFolderRename?: (folderId: string) => void;
  onFolderDelete?: (folderId: string) => void;
  onCanvasCreate?: (folderId: string | null) => void;
  onFolderCreate?: (parentPath: string | null, name: string) => void;
  onUpload?: (folderId: string | null) => void;
}

/* ── Library ─────────────────────────────────────────────────── */

export default function Library({
  folders = [],
  rootItems = [],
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
}: LibraryProps) {
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(
    new Set(folders.map((f) => f.id))
  );
  const [dragInfo, setDragInfo] = useState<DragInfo | null>(null);
  const [dropTargetId, setDropTargetId] = useState<string | null>(null);
  const [isOverRootZone, setIsOverRootZone] = useState(false);
  const [draggingFolderId, setDraggingFolderId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<LibraryFilter>('all');
  const [editingFolder, setEditingFolder] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [contextMenu, setContextMenu] = useState<{ x: number, y: number, options: ContextMenuOption[] } | null>(null);
  const [creatingFolder, setCreatingFolder] = useState<string | null>(null); // parent path where folder is being created
  const [newFolderName, setNewFolderName] = useState('');
  const treeRef = useRef<HTMLDivElement>(null);
  const dragInfoRef = useRef<DragInfo | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const ROOT_ZONE_WIDTH = 32;

  // Keep ref in sync
  useEffect(() => {
    dragInfoRef.current = dragInfo;
  }, [dragInfo]);

  // Focus input when creating folder
  useEffect(() => {
    if (creatingFolder && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [creatingFolder]);

  // Start inline folder creation
  const startInlineFolderCreation = useCallback((parentPath: string | null) => {
    setCreatingFolder(parentPath);
    setNewFolderName('New Folder');
    setContextMenu(null);
  }, []);

  // Handle folder creation input
  const handleFolderCreateInput = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (newFolderName.trim()) {
        onFolderCreate?.(creatingFolder, newFolderName.trim());
        setCreatingFolder(null);
        setNewFolderName('');
      }
    } else if (e.key === 'Escape') {
      setCreatingFolder(null);
      setNewFolderName('');
    }
  }, [creatingFolder, newFolderName, onFolderCreate]);

  // Handle folder creation blur
  const handleFolderCreateBlur = useCallback(() => {
    // Small delay to allow click events to register
    setTimeout(() => {
      if (newFolderName.trim()) {
        onFolderCreate?.(creatingFolder, newFolderName.trim());
      }
      setCreatingFolder(null);
      setNewFolderName('');
    }, 150);
  }, [creatingFolder, newFolderName, onFolderCreate]);

  const handleDragStartItem = useCallback((info: DragInfo) => {
    dragInfoRef.current = info;
    setDragInfo(info);
    setDraggingFolderId(null);
  }, []);

  const handleDragStartFolder = useCallback((id: string, name: string, sourceFolderId: string | null) => {
    const info: DragInfo = { id, name, type: 'folder', sourceFolderId };
    dragInfoRef.current = info;
    setDragInfo(info);
    setDraggingFolderId(id);
  }, []);

  const handleDragOverFolder = useCallback((folderId: string) => {
    setDropTargetId(folderId);
    setIsOverRootZone(false);
    setExpandedFolders((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(folderId)) {
        newSet.delete(folderId);
      } else {
        newSet.add(folderId);
      }
      return newSet;
    });
  }, []);

  const toggleFolderExpansion = useCallback((folderId: string) => {
    setExpandedFolders((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(folderId)) {
        newSet.delete(folderId);
      } else {
        newSet.add(folderId);
      }
      return newSet;
    });
  }, [expandedFolders]);

  const handleDropOnFolder = useCallback(
    (folderId: string, folderPath: string) => {
      const info = dragInfoRef.current;
      if (!info) return;
      if (info.type === 'folder' && info.id === folderId) {
        setDragInfo(null); setDropTargetId(null); setIsOverRootZone(false); setDraggingFolderId(null);
        return;
      }
      if (info.type === 'item' && info.sourceFolderId === folderId) {
        setDragInfo(null); setDropTargetId(null); setIsOverRootZone(false); setDraggingFolderId(null);
        return;
      }
      if (info.type === 'item') {
        onItemMove?.(info.id, folderId, folderPath);
      } else {
        onFolderMove?.(info.id, folderId, folderPath);
      }
      setDragInfo(null); setDropTargetId(null); setIsOverRootZone(false); setDraggingFolderId(null);
    },
    [onItemMove, onFolderMove]
  );

  const handleDragEnd = useCallback(() => {
    setDragInfo(null); setDropTargetId(null); setIsOverRootZone(false); setDraggingFolderId(null);
  }, []);

  const handleContextMenu = useCallback((e: React.MouseEvent, type: 'item' | 'folder' | 'root', id?: string, folderPath?: string) => {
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
        { label: 'New Folder', onClick: () => startInlineFolderCreation(folderPath || null), icon: <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" /></svg> },
        { label: 'Upload', onClick: () => onUpload?.(id), icon: <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg> },
        { label: 'Rename', onClick: () => onFolderRename?.(id), icon: <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg> },
        { label: 'Move', onClick: () => {}, icon: <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" /></svg> },
        { label: 'Delete', onClick: () => onFolderDelete?.(id), danger: true, icon: <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg> }
      );
    } else {
      options.push(
        { label: 'New Canvas', onClick: () => onCanvasCreate?.(null), icon: <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg> },
        { label: 'New Folder', onClick: () => startInlineFolderCreation(null), icon: <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" /></svg> },
        { label: 'Upload', onClick: () => onUpload?.(null), icon: <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg> }
      );
    }

    setContextMenu({ x: e.clientX, y: e.clientY, options });
  }, [onItemRename, onItemDelete, onFolderRename, onFolderDelete, onCanvasCreate, onUpload]);

  return (
    <div
      className="flex flex-col text-xs h-full bg-surface"
      onContextMenu={(e) => handleContextMenu(e, 'root')}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-1.5 uppercase tracking-wider">
        <h3 className="text-[11px] font-semibold text-ink-light">Library</h3>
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

      {/* Tree Area */}
      <div
        ref={treeRef}
        data-library-tree="true"
        className="relative flex-1 overflow-y-auto"
        onDragOver={(e) => {
          e.preventDefault();
          e.dataTransfer.dropEffect = 'move';
          const rect = treeRef.current?.getBoundingClientRect();
          if (!rect) return;
          const x = e.clientX - rect.left;
          if (x < ROOT_ZONE_WIDTH) {
            setIsOverRootZone(true);
            setDropTargetId(null);
          } else {
            setIsOverRootZone(false);
          }
        }}
        onDragLeave={() => { setIsOverRootZone(false); }}
        onDrop={(e) => {
          e.preventDefault();
          const rect = treeRef.current?.getBoundingClientRect();
          if (!rect) return;
          const x = e.clientX - rect.left;
          if (x >= ROOT_ZONE_WIDTH) return;
          const info = dragInfoRef.current;
          if (!info) return;
          if (info.type === 'item' && info.sourceFolderId === null) {
            setDragInfo(null); setDropTargetId(null); setIsOverRootZone(false); setDraggingFolderId(null);
            return;
          }
          if (info.type === 'folder' && info.sourceFolderId === null) {
            setDragInfo(null); setDropTargetId(null); setIsOverRootZone(false); setDraggingFolderId(null);
            return;
          }
          if (info.type === 'item') {
            onItemMove?.(info.id, null, '/library');
          } else {
            onFolderMove?.(info.id, null, '/library');
          }
          setDragInfo(null); setDropTargetId(null); setIsOverRootZone(false); setDraggingFolderId(null);
        }}
      >
        {/* Root zone indicator — visual only */}
        {dragInfo && (
          <div
            className={[
              'absolute left-0 top-0 bottom-0 z-20 pointer-events-none',
              'w-[3px] transition-colors duration-100',
              isOverRootZone
                ? 'bg-primary'
                : 'bg-transparent',
            ].join(' ')}
          />
        )}

        {/* Empty State */}
        {folders.length === 0 && rootItems.length === 0 && (
          <div className="px-3 py-6 text-center">
            <p className="text-[11px] text-ink-light">
              Empty. Move items from the Shelf to organise.
            </p>
          </div>
        )}

        {/* Root Items */}
        {rootItems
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
              depth={0}
              sourceFolderId={null}
              onOpen={() => onItemOpen?.(item)}
              onMove={() => onItemMove?.(item.id, null, '/library')}
              onDragStart={handleDragStartItem}
              isDragging={dragInfo?.id === item.id}
              onContextMenu={(e) => handleContextMenu(e, 'item', item.id)}
            />
          ))}

        {/* Inline Folder Creation */}
        {creatingFolder !== null && (
          <div
            className="group relative flex items-center gap-1 px-1.5 py-0.5 cursor-default"
            style={{ paddingLeft: '8px' }}
          >
            {/* Chevron (placeholder) */}
            <svg className="shrink-0 h-3 w-3 text-ink-light" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>

            {/* Folder icon */}
            <span className="text-pastel-peach/80">
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
              </svg>
            </span>

            {/* Inline Input */}
            <input
              ref={inputRef}
              type="text"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              onKeyDown={handleFolderCreateInput}
              onBlur={handleFolderCreateBlur}
              className="flex-1 min-w-0 text-xs bg-transparent border border-solid border-primary rounded-sm text-ink placeholder:text-ink-light/40 focus:border-primary/60 focus:outline-none px-1 py-0.5"
              placeholder="Folder name..."
            />
          </div>
        )}

        {/* Folders */}
        {folders.map((folder) => (
          <FolderTree
            key={folder.id}
            folder={folder}
            isExpanded={expandedFolders.has(folder.id)}
            onToggle={() => toggleFolderExpansion(folder.id)}
            onItemOpen={onItemOpen}
            onItemMove={onItemMove}
            onFolderMove={onFolderMove}
            depth={0}
            dragInfo={dragInfo}
            draggingFolderId={draggingFolderId}
            onDragStartItem={handleDragStartItem}
            onDragStartFolder={handleDragStartFolder}
            dropTargetId={dropTargetId}
            onDragOverFolder={handleDragOverFolder}
            onDropOnFolder={handleDropOnFolder}
            rootZoneWidth={ROOT_ZONE_WIDTH}
            treeRect={treeRef.current?.getBoundingClientRect() ?? null}
            onDragEnd={handleDragEnd}
            search={search}
            filter={filter}
            onContextMenu={handleContextMenu}
          />
        ))}
  );
}

/* ── Reusable Context Menu Wrapper ────────────────────────── */
// Renamed to avoid collision if ContextMenu is already used in this scope
function ContextAreaMenu({ x, y, options, onClose }: { x: number, y: number, options: ContextMenuOption[], onClose: () => void }) {
  return <ContextMenu x={x} y={y} options={options} onClose={onClose} />;
}

/* ── Folder Tree (recursive) ─────────────────────────────────── */

interface FolderTreeProps {
  folder: LibraryFolder;
  isExpanded: boolean;
  onToggle: () => void;
  onItemOpen?: (item: LibraryItem) => void;
  onItemMove?: (itemId: string, destFolderId: string | null, destPath: string) => void;
  onFolderMove?: (folderId: string, destFolderId: string | null, destPath: string) => void;
  depth: number;
  dragInfo: DragInfo | null;
  draggingFolderId: string | null;
  onDragStartItem: (info: DragInfo) => void;
  onDragStartFolder: (id: string, name: string, sourceFolderId: string | null) => void;
  dropTargetId: string | null;
  onDragOverFolder: (folderId: string) => void;
  onDropOnFolder: (folderId: string, folderPath: string) => void;
  rootZoneWidth: number;
  treeRect: DOMRect | null;
  onDragEnd: () => void;
  search: string;
  filter: LibraryFilter;
  onContextMenu: (e: React.MouseEvent, type: 'item' | 'folder', id: string, folderPath: string) => void;
}

function FolderTree({
  folder,
  isExpanded,
  onToggle,
  onItemOpen,
  onItemMove,
  onFolderMove,
  depth,
  dragInfo,
  draggingFolderId,
  onDragStartItem,
  onDragStartFolder,
  dropTargetId,
  onDragOverFolder,
  onDropOnFolder,
  rootZoneWidth,
  treeRect,
  onDragEnd,
  search,
  filter,
  onContextMenu,
}: FolderTreeProps) {
  const isDropTarget = dropTargetId === folder.id;
  const isDragging = draggingFolderId === folder.id;
  const paddingLeft = depth * 16 + 8;
  const folderColors = typeColors.folder;

  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', folder.id);
    onDragStartFolder(folder.id, folder.name, null);
  };

  const handleDragOverHeader = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (treeRect && (e.clientX - treeRect.left) < rootZoneWidth) return;
    onDragOverFolder(folder.id);
  };

  const handleDropOnHeader = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (treeRect && (e.clientX - treeRect.left) < rootZoneWidth) return;
    onDropOnFolder(folder.id, folder.path);
  };

  return (
    <div>
      {/* Folder Header — click to toggle, drag from grip to move */}
      <div
        className={[
          'group relative flex items-center gap-1 px-1.5 py-0.5 cursor-default',
          'transition-colors duration-75 select-none',
          'border-l-2 border-l-solid',
          folderColors.border,
          isDragging ? 'opacity-40' : '',
          isDropTarget && dragInfo
            ? 'bg-accent-blue/15 ring-1 ring-inset ring-accent-blue/40'
            : 'hover:bg-state-hover/40',
        ].join(' ')}
        style={{ paddingLeft: `${paddingLeft}px` }}
        onClick={onToggle}
        onDragOver={handleDragOverHeader}
        onDrop={handleDropOnHeader}
        onContextMenu={(e) => onContextMenu(e, 'folder', folder.id, folder.path)}
      >
        {/* Grip — drag handle */}
        <div
          draggable
          onDragStart={handleDragStart}
          className="shrink-0 p-0.5 -ml-1 cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-40 hover:!opacity-80 transition-opacity"
        >
          <svg className="h-3 w-3 text-ink-light" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 8h16M4 16h16" />
          </svg>
        </div>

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

        {/* Folder icon — tinted */}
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
            onClick={(e) => onContextMenu(e, 'folder', folder.id, folder.path)}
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

        {/* Drop indicator badge */}
        {isDropTarget && dragInfo && (
          <span className="shrink-0 text-[9px] font-semibold text-primary uppercase tracking-wide bg-surface-raised/80 px-1 rounded-sm">
            ↓ {dragInfo.name}
          </span>
        )}
      </div>

      {/* Expanded Content */}
          ))}

        {/* ... */}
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
                sourceFolderId={folder.id}
                onOpen={() => onItemOpen?.(item)}
                onMove={() => onItemMove?.(item.id, folder.id, folder.path)}
                onDragStart={onDragStartItem}
                isDragging={dragInfo?.id === item.id}
                onContextMenu={(e) => onContextMenu(e, 'item', item.id, folder.path)}
              />
            ))}
        </div>
      )}
    </div>
  );
}

/* ── Subfolder Tree (recursive) ──────────────────────────────── */

interface SubFolderTreeProps {
  folder: LibraryFolder;
  parentPath: string;
  parentFolderId: string;
  onItemOpen?: (item: LibraryItem) => void;
  onItemMove?: (itemId: string, destFolderId: string | null, destPath: string) => void;
  onFolderMove?: (folderId: string, destFolderId: string | null, destPath: string) => void;
  depth: number;
  dragInfo: DragInfo | null;
  draggingFolderId: string | null;
  onDragStartItem: (info: DragInfo) => void;
  onDragStartFolder: (id: string, name: string, sourceFolderId: string | null) => void;
  dropTargetId: string | null;
  onDragOverFolder: (folderId: string) => void;
  onDropOnFolder: (folderId: string, folderPath: string) => void;
  rootZoneWidth: number;
  treeRect: DOMRect | null;
  onDragEnd: () => void;
  search: string;
  filter: LibraryFilter;
  onContextMenu: (e: React.MouseEvent, type: 'item' | 'folder', id: string, folderPath: string) => void;
}

function SubFolderTree({
  folder,
  parentPath,
  parentFolderId,
  onItemOpen,
  onItemMove,
  onFolderMove,
  depth,
  dragInfo,
  draggingFolderId,
  onDragStartItem,
  onDragStartFolder,
  dropTargetId,
  onDragOverFolder,
  onDropOnFolder,
  rootZoneWidth,
  treeRect,
  onDragEnd,
  search,
  filter,
  onContextMenu,
}: SubFolderTreeProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const isDropTarget = dropTargetId === folder.id;
  const isDragging = draggingFolderId === folder.id;
  const folderPath = `${parentPath}/${folder.name}`;
  const paddingLeft = depth * 16 + 8;
  const folderColors = typeColors.folder;

  // Filter this folder's items
  const filteredItems = folder.items.filter((item) => {
    if (filter !== 'all' && item.type !== filter) return false;
    if (search) {
      const q = search.toLowerCase();
      return item.name.toLowerCase().includes(q) || item.filePath?.toLowerCase().includes(q);
    }
    return true;
  });

  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', folder.id);
    onDragStartFolder(folder.id, folder.name, parentFolderId);
  };

  const handleDragOverHeader = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (treeRect && (e.clientX - treeRect.left) < rootZoneWidth) return;
    onDragOverFolder(folder.id);
  };

  const handleDropOnHeader = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (treeRect && (e.clientX - treeRect.left) < rootZoneWidth) return;
    onDropOnFolder(folder.id, folderPath);
  };

  return (
    <div>
      {/* Folder Header — click to toggle, drag from grip to move */}
      <div
        className={[
          'group relative flex items-center gap-1 px-1.5 py-0.5 cursor-default',
          'transition-colors duration-75 select-none',
          'border-l-2 border-l-solid',
          folderColors.border,
          isDragging ? 'opacity-40' : '',
          isDropTarget && dragInfo
            ? 'bg-accent-blue/15 ring-1 ring-inset ring-accent-blue/40'
            : 'hover:bg-state-hover/40',
        ].join(' ')}
        style={{ paddingLeft: `${paddingLeft}px` }}
        onClick={() => setIsExpanded((v) => !v)}
        onDragOver={handleDragOverHeader}
        onDrop={handleDropOnHeader}
        onContextMenu={(e) => onContextMenu(e, 'folder', folder.id, folderPath)}
      >
        {/* Grip — drag handle */}
        <div
          draggable
          onDragStart={handleDragStart}
          className="shrink-0 p-0.5 -ml-1 cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-40 hover:!opacity-80 transition-opacity"
        >
          <svg className="h-3 w-3 text-ink-light" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 8h16M4 16h16" />
          </svg>
        </div>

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

        {/* Folder icon — tinted */}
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
            onClick={(e) => onContextMenu(e, 'folder', folder.id, folderPath)}
            className="p-0.5 rounded-sm text-ink-light/50 opacity-0 group-hover:opacity-100 hover:text-ink hover:bg-state-hover transition-all"
            aria-label={`Menu for ${folder.name}`}
          >
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
            </svg>
          </button>
        </div>

        {folder.items.length > 0 && (
          <span className="shrink-0 text-[10px] text-ink-light tabular-nums">
            {folder.items.length}
          </span>
        )}

        {isDropTarget && dragInfo && (
          <span className="shrink-0 text-[9px] font-semibold text-primary uppercase tracking-wide bg-surface-raised/80 px-1 rounded-sm">
            ↓ {dragInfo.name}
          </span>
        )}
      </div>

      {isExpanded && (
        <div>
          {folder.subfolders.map((subfolder) => (
            <SubFolderTree
              key={subfolder.id}
              folder={subfolder}
              parentPath={folderPath}
              parentFolderId={folder.id}
              onItemOpen={onItemOpen}
              onItemMove={onItemMove}
              onFolderMove={onFolderMove}
              depth={depth + 1}
              dragInfo={dragInfo}
              draggingFolderId={draggingFolderId}
              onDragStartItem={onDragStartItem}
              onDragStartFolder={onDragStartFolder}
              dropTargetId={dropTargetId}
              onDragOverFolder={onDragOverFolder}
              onDropOnFolder={onDropOnFolder}
              rootZoneWidth={rootZoneWidth}
              treeRect={treeRect}
              onDragEnd={onDragEnd}
              search={search}
              filter={filter}
              onContextMenu={onContextMenu}
            />
          ))}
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
                sourceFolderId={folder.id}
                onOpen={() => onItemOpen?.(item)}
                onMove={() => onItemMove?.(item.id, folder.id, folderPath)}
                onDragStart={onDragStartItem}
                isDragging={dragInfo?.id === item.id}
                onContextMenu={(e) => onContextMenu(e, 'item', item.id, folderPath)}
              />
            ))}
        </div>
      )}
    </div>
  );
}

/* ── Library Item Row ────────────────────────────────────────── */

interface LibraryItemRowProps {
  item: LibraryItem;
  depth: number;
  sourceFolderId: string | null;
  onOpen: () => void;
  onMove: () => void;
  onDragStart: (info: DragInfo) => void;
  isDragging: boolean;
  onContextMenu: (e: React.MouseEvent) => void;
}

function LibraryItemRow({ item, depth, sourceFolderId, onOpen, onMove, onDragStart, isDragging, onContextMenu }: LibraryItemRowProps) {
  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', item.id);
    onDragStart({ id: item.id, name: item.name, type: 'item', sourceFolderId });
  };

  const colors = typeColors[item.type];

  const typeIcon = () => {
    switch (item.type) {
      case 'canvas':
        return (
          <svg className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z" />
          </svg>
        );
      case 'file':
        return (
          <svg className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        );
      case 'function':
        return (
          <svg className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
          </svg>
        );
      case 'text':
        return (
          <svg className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        );
      default:
        return null;
    }
  };

  return (
    <div
      draggable
      onDragStart={handleDragStart}
      onContextMenu={onContextMenu}
      className={[
        'group flex items-center gap-1.5 px-1.5 py-0.5 cursor-default',
        'transition-colors duration-75',
        'border-l-2 border-l-solid',
        colors.border,
        'hover:bg-state-hover/40 cursor-grab active:cursor-grabbing',
        isDragging ? 'opacity-40' : '',
      ].join(' ')}
      style={{ paddingLeft: `${depth * 16 + 8}px` }}
    >
      {/* Grip */}
      <span className="shrink-0 text-ink-light opacity-0 group-hover:opacity-60 transition-opacity">
        <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 8h16M4 16h16" />
        </svg>
      </span>

      {/* Type icon — tinted */}
      <span className={colors.icon}>{typeIcon()}</span>

      {/* Name */}
      <button
        type="button"
        onClick={onOpen}
        className="flex-1 min-w-0 text-left py-0.5 cursor-pointer"
      >
        <span className="text-xs truncate text-ink/90 block">
          {item.name}
        </span>
      </button>

      {/* Actions */}
      <div className="shrink-0 flex items-center gap-0.5 ml-1">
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
    </div>
  );
}
