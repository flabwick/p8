'use client';

import React, { useState, useCallback } from 'react';
import Shelf from '@/ui/tier3/Shelf';
import Library from '@/ui/tier3/Library';
import type { ShelfItem } from '@/ui/tier3/Shelf';
import type { LibraryFolder, LibraryItem } from '@/ui/tier3/Library';

export type SidebarTab = 'shelf' | 'library' | 'roles';

export interface RoleItem {
  id: string;
  name: string;
  content: string;
}

export interface SidebarProps {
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
  onLibraryFolderCreate?: (parentPath: string | null, name: string) => void;
  onLibraryFolderCreateInline?: () => void;
  inlineFolderCreation?: string | null;
  onInlineFolderCreateSubmit?: (parentPath: string | null, name: string) => void;
  onInlineFolderCreateCancel?: () => void;
  onLibraryUpload?: (folderId: string | null) => void;

  roles: RoleItem[];
  onRoleToggle?: (roleId: string, active: boolean) => void;
  onRoleCreate?: (name: string, content: string) => void;
  onRoleDelete?: (roleId: string) => void;

  currentCanvasId?: string;
  onCanvasOpen?: (canvasId: string) => void;

  /** Called when the collapse button is clicked */
  onCollapse?: () => void;

  className?: string;
}

export default function Sidebar({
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
  onLibraryFolderCreateInline,
  inlineFolderCreation,
  onInlineFolderCreateSubmit,
  onInlineFolderCreateCancel,
  onLibraryUpload,
  roles = [],
  onRoleToggle,
  onRoleCreate,
  onRoleDelete,
  currentCanvasId,
  onCanvasOpen,
  onCollapse,
  className = '',
}: SidebarProps) {
  const [activeTab, setActiveTab] = useState<SidebarTab>('shelf');

  return (
    <div
      className={[
        'flex flex-col w-full h-full',
        'bg-surface',
        className,
      ].filter(Boolean).join(' ')}
    >
      {/* Tab Strip — VS Code style */}
      <div className="flex items-center justify-between border-b border-b-solid border-b-ink-light/40">
        <div className="flex items-center gap-0">
          <TabButton
            label="Shelf"
            isActive={activeTab === 'shelf'}
            onClick={() => setActiveTab('shelf')}
            count={shelfItems.length}
          />
          <TabButton
            label="Library"
            isActive={activeTab === 'library'}
            onClick={() => setActiveTab('library')}
          />
          <TabButton
            label="Roles"
            isActive={activeTab === 'roles'}
            onClick={() => setActiveTab('roles')}
            count={roles.length}
          />
        </div>

        {/* Collapse button */}
        <button
          type="button"
          className="shrink-0 p-1.5 text-ink-light hover:text-ink hover:bg-state-hover/40 transition-colors"
          aria-label="Collapse sidebar"
          onClick={onCollapse}
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M11 19l-7-7 7-7M18 19l-7-7 7-7" />
          </svg>
        </button>
      </div>

      {/* Tab Content */}
      <div className="flex-1 flex flex-col min-h-0 relative">
        <div className="flex-1 overflow-y-auto">
          {activeTab === 'shelf' && (
            <Shelf
              items={shelfItems}
              onItemOpen={onShelfItemOpen}
              onItemDelete={onShelfItemDelete}
              onItemRename={onShelfItemRename}
              onItemMove={onShelfItemMove}
              onShelfCreateCanvas={onShelfCreate}
              currentCanvasId={currentCanvasId}
            />
          )}

          {activeTab === 'library' && (
            <Library
              folders={libraryFolders}
              rootItems={libraryRootItems}
              onItemOpen={onLibraryItemOpen}
              onItemMove={onLibraryItemMove}
              onFolderMove={onLibraryFolderMove}
              onItemRename={onLibraryItemRename}
              onItemDelete={onLibraryItemDelete}
              onFolderRename={onLibraryFolderRename}
              onFolderDelete={onLibraryFolderDelete}
              onCanvasCreate={onLibraryCanvasCreate}
              onFolderCreate={onLibraryFolderCreate}
              inlineFolderCreation={inlineFolderCreation}
              onInlineFolderCreateSubmit={onInlineFolderCreateSubmit}
              onInlineFolderCreateCancel={onInlineFolderCreateCancel}
            />
          )}

          {activeTab === 'roles' && (
            <RolesPanel
              roles={roles}
              onRoleToggle={onRoleToggle}
              onRoleCreate={onRoleCreate}
              onRoleDelete={onRoleDelete}
            />
          )}
        </div>

        {/* Sticky Create Button for Shelf & Library */}
        {(activeTab === 'shelf' || activeTab === 'library') && (
          <div className="sticky bottom-0 left-0 right-0 p-2.5 bg-surface border-t border-t-solid border-t-ink-light/10 z-10">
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
                  onClick={() => onLibraryFolderCreateInline?.()}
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
        )}
      </div>
    </div>
  );
}

/* ── Tab Button — VS Code style ──────────────────────────────── */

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

/* ── Roles Panel ─────────────────────────────────────────────── */

interface RolesPanelProps {
  roles: RoleItem[];
  onRoleToggle?: (roleId: string, active: boolean) => void;
  onRoleCreate?: (name: string, content: string) => void;
  onRoleDelete?: (roleId: string) => void;
}

function RolesPanel({ roles, onRoleToggle, onRoleCreate, onRoleDelete }: RolesPanelProps) {
  const [activeRoles, setActiveRoles] = useState<Set<string>>(new Set());
  const [isCreating, setIsCreating] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleContent, setNewRoleContent] = useState('');

  const handleToggle = (roleId: string) => {
    const next = new Set(activeRoles);
    if (next.has(roleId)) next.delete(roleId);
    else next.add(roleId);
    setActiveRoles(next);
    onRoleToggle?.(roleId, next.has(roleId));
  };

  const handleCreate = () => {
    if (newRoleName.trim()) {
      onRoleCreate?.(newRoleName.trim(), newRoleContent.trim());
      setNewRoleName('');
      setNewRoleContent('');
      setIsCreating(false);
    }
  };

  return (
    <div className="flex flex-col text-xs bg-surface min-h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-1.5 uppercase tracking-wider">
        <h3 className="text-[11px] font-semibold text-ink-light">Roles</h3>
        {!isCreating && (
          <button
            type="button"
            onClick={() => setIsCreating(true)}
            className="text-[11px] text-ink-light hover:text-ink transition-colors"
          >
            + New
          </button>
        )}
      </div>

      {/* Create Form */}
      {isCreating && (
        <div className="px-2 pb-2 flex flex-col gap-1.5 border-b border-b-solid border-b-ink-light/30 pb-3">
          <input
            type="text"
            value={newRoleName}
            onChange={(e) => setNewRoleName(e.target.value)}
            placeholder="Role name..."
            className="px-2 py-1 text-xs border border-solid border-ink-light/40 bg-transparent text-ink placeholder:text-ink-light focus:border-ink/60 focus:outline-none rounded-sm"
          />
          <textarea
            value={newRoleContent}
            onChange={(e) => setNewRoleContent(e.target.value)}
            placeholder="Instructions for the AI..."
            rows={3}
            className="px-2 py-1 text-xs border border-solid border-ink-light/40 bg-transparent text-ink placeholder:text-ink-light focus:border-ink/60 focus:outline-none rounded-sm resize-none font-mono"
          />
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={handleCreate}
              className="flex-1 px-2 py-1 text-[11px] font-medium text-surface-raised bg-primary hover:bg-primary-hover rounded-sm transition-colors"
            >
              Create
            </button>
            <button
              type="button"
              onClick={() => setIsCreating(false)}
              className="flex-1 px-2 py-1 text-[11px] font-medium text-ink-light hover:text-ink border border-solid border-ink-light/40 rounded-sm transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Empty State */}
      {roles.length === 0 && !isCreating && (
        <div className="px-3 py-6 text-center">
          <p className="text-[11px] text-ink-light">
            No roles yet. Create one to personalise AI responses.
          </p>
        </div>
      )}

      {/* Role List */}
      {roles.map((role) => {
        const isActive = activeRoles.has(role.id);
        return (
          <div
            key={role.id}
            className={[
              'group flex items-start gap-2 px-2 py-1.5',
              'transition-colors duration-75',
              isActive ? 'bg-state-hover/50' : 'hover:bg-state-hover/30',
            ].join(' ')}
          >
            {/* Checkbox */}
            <button
              type="button"
              onClick={() => handleToggle(role.id)}
              className={[
                'shrink-0 mt-0.5 w-3.5 h-3.5 border rounded-sm cursor-pointer transition-colors flex items-center justify-center',
                isActive
                  ? 'border-primary bg-primary'
                  : 'border-ink-light/50 hover:border-ink-light',
              ].join(' ')}
              aria-label={`Toggle ${role.name}`}
            >
              {isActive && (
                <svg className="h-2.5 w-2.5 text-surface-raised" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              )}
            </button>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-medium text-ink truncate">
                  {role.name}
                </span>
                <button
                  type="button"
                  onClick={() => onRoleDelete?.(role.id)}
                  className="shrink-0 p-0.5 rounded-sm text-ink-light opacity-0 group-hover:opacity-100 hover:text-ink hover:bg-state-hover transition-all"
                  aria-label={`Delete ${role.name}`}
                >
                  <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <p className="text-[11px] text-ink-light/80 line-clamp-2 mt-0.5">
                {role.content}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
