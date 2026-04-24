'use client';

import React, { useState, useCallback } from 'react';
import Sidebar from '@/ui/tier3/Sidebar';
import type { ShelfItem } from '@/ui/tier3/Shelf';
import type { LibraryFolder, LibraryItem } from '@/ui/tier3/Library';
import type { RoleItem } from '@/ui/tier3/Sidebar';
import { useFileStore } from '@/stores/fileStore';

export default function SidebarPlayground() {
  // ✅ FIX 2: Use real data from fileStore instead of mocks
  const { 
    shelfFiles, 
    loadShelf, 
    createFolder, 
    loadLibrary, 
    getLibraryTree,
    libraryFiles 
  } = useFileStore();
  
  // Derive folders and root items from store
  const libraryFolders = getLibraryTree();
  const libraryRootItems = React.useMemo(() => {
    return libraryFiles
      .filter(file => 
        file.type !== 'folder' && 
        file.location.startsWith('/library/') &&
        file.location.split('/').length === 3 // Direct child of /library
      )
      .map(file => ({
        id: file.id,
        name: file.name,
        type: file.type as LibraryItem['type'],
        filePath: file.storage_path || undefined,
        canvasId: file.type === 'canvas' ? file.id : undefined,
      }));
  }, [libraryFiles]);

  const [lastAction, setLastAction] = useState<string>('');
  const [currentCanvasId, setCurrentCanvasId] = useState<string>('');

  // Mock roles for now (could also be moved to a store)
  const [roles, setRoles] = useState<RoleItem[]>([
    {
      id: 'role-1',
      name: 'Technical Writer',
      content: 'You are an expert technical writer. Write clear, concise documentation that developers can easily understand. Use examples where helpful.',
    },
    {
      id: 'role-2',
      name: 'Code Reviewer',
      content: 'You are a senior code reviewer. Look for correctness, security issues, performance concerns, and code quality. Provide constructive feedback.',
    },
  ]);

  // Load data on mount
  React.useEffect(() => {
    loadShelf();
    loadLibrary();
  }, [loadShelf, loadLibrary]);
  
  const handleLibraryFolderCreate = useCallback(async (parentPath: string | null, name: string) => {
    try {
      console.log('🗂️ Creating folder:', { name, parentPath });
      
      await createFolder({
        name: name.trim(),
        location: parentPath || '/library',
      });
      
      // Reload library to show new folder
      await loadLibrary();
      setLastAction(`Created folder "${name}" in ${parentPath || 'Root'}`);
    } catch (error) {
      console.error('❌ Failed to create folder:', error);
      setLastAction('Failed to create folder');
    }
  }, [createFolder, loadLibrary]);

  const handleShelfItemOpen = useCallback((item: ShelfItem) => {
    if (item.canvasId) {
      setCurrentCanvasId(item.canvasId);
    }
    setLastAction(`Opened: ${item.name} (${item.type})`);
  }, []);

  const handleLibraryItemOpen = useCallback((item: LibraryItem) => {
    if (item.canvasId) {
      setCurrentCanvasId(item.canvasId);
    }
    setLastAction(`Opened from library: ${item.name}`);
  }, []);

  const handleRoleToggle = useCallback((roleId: string, active: boolean) => {
    const role = roles.find((r) => r.id === roleId);
    setLastAction(`${active ? 'Activated' : 'Deactivated'} role: ${role?.name ?? roleId}`);
  }, [roles]);

  const handleRoleCreate = useCallback((name: string, content: string) => {
    const newRole: RoleItem = {
      id: `role-${Date.now()}`,
      name,
      content,
    };
    setRoles((prev) => [...prev, newRole]);
    setLastAction(`Created role: ${name}`);
  }, []);

  const handleRoleDelete = useCallback((roleId: string) => {
    const role = roles.find((r) => r.id === roleId);
    setRoles((prev) => prev.filter((r) => r.id !== roleId));
    setLastAction(`Deleted role: ${role?.name ?? roleId}`);
  }, [roles]);

  const handleCanvasOpenInternal = useCallback((canvasId: string) => {
    setCurrentCanvasId(canvasId);
    setLastAction(`Canvas opened: ${canvasId}`);
  }, []);

  // Convert shelf files to shelf items
  const shelfItems = React.useMemo(() => {
    return shelfFiles.map(file => ({
      id: file.id,
      name: file.name,
      type: file.type as ShelfItem['type'],
      createdAt: new Date(file.created_at),
      canvasId: file.type === 'canvas' ? file.id : undefined,
      filePath: file.storage_path || undefined,
    }));
  }, [shelfFiles]);

  return (
    <div className="canvas-workspace">
      <div className="mb-4">
        <h1 className="text-2xl font-bold text-ink">Sidebar Playground</h1>
        <p className="text-sm text-ink-muted mt-1">
          VS Code-style file management: Shelf, Library, and Roles.
        </p>
      </div>

      <div className="flex items-center gap-3 mb-4 pb-3 border-b border-b-solid border-b-ink-light/30">
        <div className="flex-1" />
        <div className="text-xs text-ink-light">
          Canvas: <span className="font-medium text-primary">{currentCanvasId || 'none'}</span>
        </div>
      </div>

      {lastAction && (
        <div className="mb-3 px-2.5 py-1.5 text-xs text-ink-light bg-state-hover/20 rounded-sm">
          {lastAction}
        </div>
      )}

      <div className="flex overflow-hidden rounded-sm border border-solid border-ink-light/30" style={{ height: '520px' }}>
        <div className="w-72 shrink-0 h-full overflow-hidden border-r border-r-solid border-r-ink-light/30">
          <Sidebar
            shelfItems={shelfItems}
            onShelfItemOpen={handleShelfItemOpen}
            libraryFolders={libraryFolders}
            libraryRootItems={libraryRootItems}
            onLibraryItemOpen={handleLibraryItemOpen}
            onLibraryFolderCreate={handleLibraryFolderCreate}
            roles={roles}
            onRoleToggle={handleRoleToggle}
            onRoleCreate={handleRoleCreate}
            onRoleDelete={handleRoleDelete}
            currentCanvasId={currentCanvasId}
            onCanvasOpen={handleCanvasOpenInternal}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-4 text-xs text-ink-light/70">
        <div className="px-3 py-2 border border-solid border-ink-light/20 rounded-sm">
          <strong className="text-ink/80">Shelf</strong> — chronological dump of new files and canvases. Drag to Library to organise.
        </div>
        <div className="px-3 py-2 border border-solid border-ink-light/20 rounded-sm">
          <strong className="text-ink/80">Library</strong> — organised folder tree. Drag items and folders to rearr. Drop on the left edge for Root.
        </div>
        <div className="px-3 py-2 border border-solid border-ink-light/20 rounded-sm">
          <strong className="text-ink/80">Roles</strong> — text instructions sent to the AI when refreshing cards. Toggle multiple at once.
        </div>
      </div>
    </div>
  );
}
