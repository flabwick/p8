'use client';

import React, { useState, useCallback } from 'react';
import Sidebar from '@/ui/tier3/Sidebar';
import type { ShelfItem } from '@/ui/tier3/Shelf';
import type { LibraryFolder, LibraryItem } from '@/ui/tier3/Library';
import type { RoleItem } from '@/ui/tier3/Sidebar';
import { useFileStore } from '@/stores/fileStore';

const mockShelfItems: ShelfItem[] = [
  {
    id: 'shelf-1',
    name: 'Weekly Report Draft',
    type: 'canvas',
    createdAt: new Date(Date.now() - 5 * 60 * 1000), // 5 min ago
    canvasId: 'canvas-weekly',
  },
  {
    id: 'shelf-2',
    name: 'API_Documentation_v3.md',
    type: 'file',
    createdAt: new Date(Date.now() - 30 * 60 * 1000), // 30 min ago
    filePath: '/shelf/API_Documentation_v3.md',
  },
  {
    id: 'shelf-3',
    name: 'Project Ideas',
    type: 'canvas',
    createdAt: new Date(Date.now() - 15 * 60 * 1000), // 15 min ago
    canvasId: 'canvas-project-ideas',
  },
];

const mockLibraryFolders: LibraryFolder[] = [
  {
    id: 'lib-folder-1',
    name: 'Projects',
    path: '/library/projects',
    items: [
      {
        id: 'lib-1',
        name: 'Main Dashboard Canvas',
        type: 'canvas',
        canvasId: 'canvas-dashboard',
        filePath: '/library/projects/dashboard.canvas',
      },
      {
        id: 'lib-2',
        name: 'User Research Summary',
        type: 'file',
        filePath: '/library/projects/research.md',
      },
    ],
    subfolders: [],
  },
  {
    id: 'lib-folder-2',
    name: 'Templates',
    path: '/library/templates',
    items: [
      {
        id: 'lib-3',
        name: 'Code Review Template',
        type: 'file',
      },
      {
        id: 'lib-6',
        name: 'Meeting Notes Template',
        type: 'canvas',
        canvasId: 'canvas-template-meeting',
      },
    ],
    subfolders: [],
  },
];

const mockRootItems: LibraryItem[] = [
  {
    id: 'lib-root-1',
    name: 'README.md',
    type: 'file',
    filePath: '/library/README.md',
  },
  {
    id: 'lib-root-2',
    name: 'setup.config.js',
    type: 'file',
    filePath: '/library/setup.config.js',
  },
];

const mockRoles: RoleItem[] = [
  {
    id: 'role-1',
    name: 'Admin',
    content: 'Default admin instructions...',
    active: true,
  },
  {
    id: 'role-2',
    name: 'Editor',
    content: 'Default editor instructions...',
    active: false,
  },
];

export default function SidebarPlayground() {
  const [shelfItems, setShelfItems] = useState<ShelfItem[]>(mockShelfItems);
  const { createFolder, loadLibrary } = useFileStore();
  const [libraryFolders, setLibraryFolders] = useState<LibraryFolder[]>(mockLibraryFolders);
  const [libraryRootItems, setLibraryRootItems] = useState<LibraryItem[]>(mockRootItems);
  const [roles, setRoles] = useState<RoleItem[]>(mockRoles);
  const [currentCanvasId, setCurrentCanvasId] = useState<string>('canvas-weekly');
  const [lastAction, setLastAction] = useState<string>('');
  
  const handleLibraryFolderCreate = useCallback(async (folderId: string | null) => {
    const folderName = prompt('Enter folder name:', 'New Folder');
    
    if (!folderName) {
      return;
    }

    try {
      const location = folderId ? `/library/${folderId}` : '/library';
      
      await createFolder({
        name: folderName,
        location: location
      });
      
      // Reload library to show new folder
      await loadLibrary();
      setLastAction(`Created folder "${folderName}" in ${folderId ? folderId : 'Root'}`);
    } catch (error) {
      console.error('❌ Failed to create folder:', error);
      setLastAction('Failed to create folder');
    }
  }, [createFolder, loadLibrary, libraryRootItems.length]);

  const handleShelfItemOpen = useCallback((item: ShelfItem) => {
    if (item.canvasId) {
      setCurrentCanvasId(item.canvasId);
    }
    setLastAction(`Opened: ${item.name} (${item.type})`);
  }, []);

  const handleShelfItemDelete = useCallback((itemId: string) => {
    setShelfItems((prev) => prev.filter((i) => i.id !== itemId));
    setLastAction(`Deleted shelf item: ${itemId}`);
  }, []);

  const handleShelfItemRename = useCallback((itemId: string, newName: string) => {
    setShelfItems((prev) =>
      prev.map((item) => (item.id === itemId ? { ...item, name: newName } : item))
    );
    setLastAction(`Renamed shelf item: ${itemId} → ${newName}`);
  }, []);

  const handleShelfItemMoveAction = useCallback((itemId: string) => {
    setShelfItems((prev) => {
      const item = prev.find((i) => i.id === itemId);
      if (item && item.type === 'canvas') {
        setCurrentCanvasId(item.canvasId);
      }
      return prev;
    });
    setLastAction(`Moved shelf item to library: ${itemId}`);
  }, []);

  const handleShelfCreate = useCallback(() => {
    const newItem: ShelfItem = {
      id: `shelf-${Date.now()}`,
      name: `New Canvas ${shelfItems.length + 1}`,
      type: 'canvas',
      createdAt: new Date(),
      canvasId: `canvas-${Date.now()}`,
    };
    setShelfItems((prev) => [...prev, newItem]);
    setLastAction('Created new canvas on shelf');
  }, []);

  const handleShelfUpload = useCallback(() => {
    setLastAction('Upload triggered for Shelf');
  }, []);

  const handleLibraryItemOpen = useCallback((item: LibraryItem) => {
    if (item.canvasId) {
      setCurrentCanvasId(item.canvasId);
    }
    setLastAction(`Opened from library: ${item.name}`);
  }, []);

  const handleLibraryItemMove = useCallback((itemId: string, destFolderId: string | null, destPath: string) => {
    setLastAction(`Moved library item: ${itemId} → ${destPath}`);
  }, []);

  const handleLibraryFolderMove = useCallback((folderId: string, destFolderId: string | null, destPath: string) => {
    setLastAction(`Moved library folder: ${folderId} → ${destPath}`);
  }, []);

  const handleLibraryItemRename = useCallback((itemId: string, newName: string) => {
    setLastAction(`Renamed library item: ${itemId} → ${newName}`);
  }, []);

  const handleLibraryItemDelete = useCallback((itemId: string) => {
    setLastAction(`Deleted library item: ${itemId}`);
  }, []);

  const handleLibraryFolderRename = useCallback((folderId: string, newName: string) => {
    setLastAction(`Renamed library folder: ${folderId} → ${newName}`);
  }, []);

  const handleLibraryFolderDelete = useCallback((folderId: string) => {
    setLastAction(`Deleted library folder: ${folderId}`);
  }, []);

  const handleLibraryCanvasCreate = useCallback((folderId: string | null) => {
    setLastAction(`Created canvas in ${folderId ?? 'Root'}`);
  }, []);

  const handleRoleToggle = useCallback((roleId: string, active: boolean) => {
    setRoles((prev) =>
      prev.map((role) => (role.id === roleId ? { ...role, active } : role))
    );
  }, []);

  const handleRoleCreate = useCallback((name: string, content: string) => {
    const newRole: RoleItem = {
      id: `role-${Date.now()}`,
      name,
      content,
      active: false,
    };
    setRoles((prev) => [...prev, newRole]);
  }, []);

  const handleRoleDelete = useCallback((roleId: string) => {
    setRoles((prev) => prev.filter((role) => role.id !== roleId));
  }, []);

  const handleLibraryUpload = useCallback((folderId: string | null) => {
    setLastAction(`Upload triggered for ${folderId ?? 'Root'}`);
  }, []);

  return (
    <div className="canvas-workspace">
      <div className="mb-4">
        <h1 className="text-2xl font-bold text-ink">Sidebar Playground</h1>
        <p className="text-sm text-ink-muted mt-1">
          VS Code-style file management: Shelf, Library, and Roles.
        </p>
      </div>

      <div className="flex items-center gap-3 mb-4 pb-3 border-b border-b-solid border-b-ink-light/30">
        <button
          type="button"
          onClick={handleShelfCreate}
          className="px-2.5 py-1 text-xs font-medium text-ink border border-solid border-ink-light/50 bg-transparent hover:bg-state-hover/40 rounded-sm transition-colors"
        >
          + Add Canvas to Shelf
        </button>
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
            onShelfItemDelete={handleShelfItemDelete}
            onShelfItemRename={handleShelfItemRename}
            onShelfItemMove={handleShelfItemMoveAction}
            onShelfCreate={handleShelfCreate}
            onShelfUpload={handleShelfUpload}
            libraryFolders={libraryFolders}
            libraryRootItems={libraryRootItems}
            onLibraryItemOpen={handleLibraryItemOpen}
            onLibraryItemMove={handleLibraryItemMove}
            onLibraryFolderMove={handleLibraryFolderMove}
            onLibraryItemRename={handleLibraryItemRename}
            onLibraryItemDelete={handleLibraryItemDelete}
            onLibraryFolderRename={handleLibraryFolderRename}
            onLibraryFolderDelete={handleLibraryFolderDelete}
            onLibraryCanvasCreate={handleLibraryCanvasCreate}
            onLibraryFolderCreate={handleLibraryFolderCreate}
            onLibraryUpload={handleLibraryUpload}
            roles={roles}
            onRoleToggle={handleRoleToggle}
            onRoleCreate={handleRoleCreate}
            onRoleDelete={handleRoleDelete}
            currentCanvasId={currentCanvasId}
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

  <div className="canvas-workspace">
    <div className="mb-4">
      <h1 className="text-2xl font-bold text-ink">Sidebar Playground</h1>
      <p className="text-sm text-ink-muted mt-1">
        VS Code-style file management: Shelf, Library, and Roles.
      </p>
    </div>

    <div className="flex items-center gap-3 mb-4 pb-3 border-b border-b-solid border-b-ink-light/30">
      <button
        type="button"
        onClick={handleShelfCreate}
        className="px-2.5 py-1 text-xs font-medium text-ink border border-solid border-ink-light/50 bg-transparent hover:bg-state-hover/40 rounded-sm transition-colors"
      >
        + Add Canvas to Shelf
      </button>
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
          onShelfItemDelete={handleShelfItemDelete}
          onShelfItemRename={handleShelfItemRename}
          onShelfItemMove={handleShelfItemMoveAction}
          onShelfCreate={handleShelfCreate}
          onShelfUpload={handleShelfUpload}
          libraryFolders={libraryFolders}
          libraryRootItems={libraryRootItems}
          onLibraryItemOpen={handleLibraryItemOpen}
          onLibraryItemMove={handleLibraryItemMove}
          onLibraryFolderMove={handleLibraryFolderMove}
          onLibraryItemRename={handleLibraryItemRename}
          onLibraryItemDelete={handleLibraryItemDelete}
          onLibraryFolderRename={handleLibraryFolderRename}
          onLibraryFolderDelete={handleLibraryFolderDelete}
          onLibraryCanvasCreate={handleLibraryCanvasCreate}
          onLibraryFolderCreate={handleLibraryFolderCreate}
          onLibraryUpload={handleLibraryUpload}
          roles={roles}
          onRoleToggle={handleRoleToggle}
          onRoleCreate={handleRoleCreate}
          onRoleDelete={handleRoleDelete}
          currentCanvasId={currentCanvasId}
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
}

const mockShelfItems: ShelfItem[] = [
  {
    id: 'shelf-1',
    name: 'Weekly Report Draft',
    type: 'canvas',
    createdAt: new Date(Date.now() - 5 * 60 * 1000), // 5 min ago
    canvasId: 'canvas-weekly',
  },
  {
    id: 'shelf-2',
    name: 'API_Documentation_v3.md',
    type: 'file',
    createdAt: new Date(Date.now() - 30 * 60 * 1000), // 30 min ago
    filePath: '/shelf/API_Documentation_v3.md',
  },
  {
    id: 'shelf-3',
    name: 'Project Ideas',
    type: 'canvas',
    createdAt: new Date(Date.now() - 30 * 60 * 1000), // 30 min ago
    canvasId: 'canvas-project-ideas',
  },
];

const mockLibraryFolders: LibraryFolder[] = [
  {
    id: 'lib-folder-1',
    name: 'Projects',
    path: '/library/projects',
    items: [
      {
        id: 'lib-1',
        name: 'User Research Summary',
        type: 'file',
        filePath: '/library/projects/research.md',
      },
    ],
    subfolders: [],
  },
  {
    id: 'lib-folder-2',
    name: 'Templates',
    path: '/library/templates',
    items: [
      {
        id: 'lib-3',
        name: 'Code Review Template',
        type: 'file',
      },
      {
        id: 'lib-6',
        name: 'Meeting Notes Template',
        type: 'canvas',
        canvasId: 'canvas-template-meeting',
      },
    ],
    subfolders: [],
  },
  {
    id: 'lib-reference',
    name: 'Reference',
    path: '/library/reference',
    items: [
      {
        id: 'lib-7',
        name: 'TypeScript Style Guide',
        type: 'file',
        filePath: '/library/reference/ts-style.md',
      },
      {
        id: 'lib-8',
        name: 'Architecture Decision Records',
        type: 'file',
        filePath: '/library/reference/adr.md',
      },
    ],
    subfolders: [
      {
        id: 'lib-reference-external',
        name: 'External',
        path: '/library/reference/external',
        items: [
          {
            id: 'lib-9',
            name: 'React Best Practices',
            type: 'file',
            filePath: '/library/reference/external/react.md',
          },
        ],
        subfolders: [],
      },
    ],
  },
];

const mockRoles: RoleItem[] = [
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
  {
    id: 'role-3',
    name: 'Data Analyst',
    content: 'You are a data analyst. Focus on extracting insights, creating visualisations, and explaining findings clearly.',
  },
  {
    id: 'role-4',
    name: 'Creative Writer',
    content: 'You are a creative writer. Help craft engaging narratives, marketing copy, and creative content.',
  },
];

const mockRootItems: LibraryItem[] = [
  {
    id: 'lib-root-1',
    name: 'Quick Notes.canvas',
    type: 'canvas',
    canvasId: 'canvas-quick-notes',
  },
  {
    id: 'lib-root-2',
    name: 'README.md',
    type: 'file',
    filePath: '/library/README.md',
  },
];

// ── Playground Page ────────────────────────────────────────────

export default function SidebarPlayground() {
  const [shelfItems, setShelfItems] = useState<ShelfItem[]>(mockShelfItems);
  const { createFolder, loadLibrary } = useFileStore();
  const [libraryFolders, setLibraryFolders] = useState<LibraryFolder[]>(mockLibraryFolders);
  const [libraryRootItems, setLibraryRootItems] = useState<LibraryItem[]>(mockRootItems);
  const [roles, setRoles] = useState<RoleItem[]>(mockRoles);
  const [currentCanvasId, setCurrentCanvasId] = useState<string>('canvas-weekly');
  const [lastAction, setLastAction] = useState<string>('');
  
  const handleLibraryFolderCreate = useCallback(async (folderId: string | null) => {
    const folderName = prompt('Enter folder name:', 'New Folder');
    
    if (!folderName) {
      return;
    }

    try {
      const location = folderId ? `/library/${folderId}` : '/library';
      
      await createFolder({
        name: folderName,
        location: location
      });
      
      // Reload library to show new folder
      await loadLibrary();
      setLastAction(`Created folder "${folderName}" in ${folderId ? folderId : 'Root'}`);
    } catch (error) {
      console.error('❌ Failed to create folder:', error);
      setLastAction('Failed to create folder');
    }
  }, [createFolder, loadLibrary, libraryRootItems.length]);

  const handleShelfItemOpen = useCallback((item: ShelfItem) => {
    if (item.canvasId) {
      setCurrentCanvasId(item.canvasId);
    }
    setLastAction(`Opened: ${item.name} (${item.type})`);
  }, []);

  const handleShelfItemDelete = useCallback((itemId: string) => {
    setShelfItems((prev) => prev.filter((i) => i.id !== itemId));
    setLastAction(`Deleted shelf item: ${itemId}`);
  }, []);

  const handleShelfItemRename = useCallback((itemId: string, newName: string) => {
    setShelfItems((prev) =>
      prev.map((item) => (item.id === itemId ? { ...item, name: newName } : item))
    );
    setLastAction(`Renamed shelf item: ${itemId} → ${newName}`);
  }, []);

  const handleShelfItemMoveAction = useCallback((itemId: string) => {
    setShelfItems((prev) => {
      const item = prev.find((i) => i.id === itemId);
      if (item && item.type === 'canvas') {
        setCurrentCanvasId(item.canvasId);
      }
      return prev;
    });
    setLastAction(`Moved shelf item to library: ${itemId}`);
  }, []);

  const handleShelfCreate = useCallback(() => {
    const newItem: ShelfItem = {
      id: `shelf-${Date.now()}`,
      name: `New Canvas ${shelfItems.length + 1}`,
      type: 'canvas',
      createdAt: new Date(),
      canvasId: `canvas-${Date.now()}`,
    };
    setShelfItems((prev) => [...prev, newItem]);
    setLastAction('Created new canvas on shelf');
  }, []);

  const handleShelfUpload = useCallback(() => {
    setLastAction('Upload triggered for Shelf');
  }, []);

  const handleLibraryItemOpen = useCallback((item: LibraryItem) => {
    if (item.canvasId) {
      setCurrentCanvasId(item.canvasId);
    }
    setLastAction(`Opened from library: ${item.name}`);
  }, []);

  const handleLibraryItemMove = useCallback((itemId: string, destFolderId: string | null, destPath: string) => {
    const newFolders = JSON.parse(JSON.stringify(libraryFolders)) as LibraryFolder[];
    let newRootItems = [...libraryRootItems];
    let movedItem: LibraryItem | null = null;

    const rootIdx = newRootItems.findIndex((i) => i.id === itemId);
    if (rootIdx !== -1) {
      movedItem = newRootItems.splice(rootIdx, 1)[0];
    }

    if (!movedItem) {
      function removeFromFolders(folders: LibraryFolder[]): boolean {
        for (const folder of folders) {
          const idx = folder.items.findIndex((i: LibraryItem) => i.id === itemId);
          if (idx !== -1) {
            movedItem = folder.items.splice(idx, 1)[0];
            return true;
          }
          if (folder.subfolders.length > 0 && removeFromFolders(folder.subfolders)) {
            return true;
          }
        }
        return false;
      }
      removeFromFolders(newFolders);
    }

    if (!movedItem) {
      setLastAction(`Item not found: ${itemId}`);
      return;
    }

    if (destFolderId === null && movedItem && rootIdx !== -1) {
      setLastAction(`Already at Root — no change`);
      return;
    }

    if (destFolderId === null) {
      newRootItems.push(movedItem);
      setLibraryFolders(newFolders);
      setLibraryRootItems(newRootItems);
      setLastAction(`Moved → Root (/library)`);
    } else {
      function addToFolder(folders: LibraryFolder[]): boolean {
        for (const folder of folders) {
          if (folder.id === destFolderId) {
            folder.items.push(movedItem!);
            return true;
          }
          if (folder.subfolders.length > 0 && addToFolder(folder.subfolders)) {
            return true;
          }
        }
        return false;
      }
      addToFolder(newFolders);
      setLibraryFolders(newFolders);
      setLibraryRootItems(newRootItems);
      setLastAction(`Moved → ${destPath}`);
    }
  }, [libraryFolders, libraryRootItems]);

  const handleLibraryItemRename = useCallback((itemId: string, newName: string) => {
    setLibraryRootItems((prev) =>
      prev.map((item) => (item.id === itemId ? { ...item, name: newName } : item))
    );
    setLibraryFolders((prev) =>
      prev.map((folder) =>
        folder.items.map((item) => (item.id === itemId ? { ...item, name: newName } : item))
      )
    );
    setLastAction(`Renamed library item: ${itemId} → ${newName}`);
  }, []);

  const handleLibraryItemDelete = useCallback((itemId: string) => {
    setLibraryRootItems((prev) => prev.filter((i) => i.id !== itemId));
    setLibraryFolders((prev) => {
      const tree = JSON.parse(JSON.stringify(prev));
      const removeFromFolders = (folders: any[]) => {
        for (const f of folders) {
          f.items = f.items.filter((i: any) => i.id !== itemId);
          if (f.subfolders) removeFromFolders(f.subfolders);
        }
      };
      removeFromFolders(tree);
      return tree;
    });
    setLastAction(`Deleted library item: ${itemId}`);
  }, []);

  const handleLibraryFolderRename = useCallback((folderId: string, newName: string) => {
    setLibraryFolders((prev) =>
      prev.map((folder) => (folder.id === folderId ? { ...folder, name: newName } : folder))
    );
    setLastAction(`Renamed library folder: ${folderId} → ${newName}`);
  }, []);

  const handleLibraryFolderDelete = useCallback((folderId: string) => {
    setLibraryFolders((prev) => {
      const tree = JSON.parse(JSON.stringify(prev));
      const removeFromFolders = (folders: any[]) => {
        const idx = folders.findIndex((f: any) => f.id === folderId);
        if (idx !== -1) {
          folders.splice(idx, 1);
          return true;
        }
        for (const f of folders) {
          if (f.subfolders && removeFromFolders(f.subfolders)) return true;
        }
        return false;
      };
      removeFromFolders(tree);
      return tree;
    });
    setLastAction(`Deleted library folder: ${folderId}`);
  }, []);

  const handleLibraryFolderMove = useCallback((folderId: string, destFolderId: string | null, destPath: string) => {
    setLibraryFolders((prev) => {
      const tree = JSON.parse(JSON.stringify(prev)) as LibraryFolder[];
      let movedFolder: LibraryFolder | null = null;

      function removeFromTop(): boolean {
        const idx = tree.findIndex((f: LibraryFolder) => f.id === folderId);
        if (idx !== -1) {
          movedFolder = tree.splice(idx, 1)[0];
          return true;
        }
        return false;
      }

      function removeFromSubfolders(folders: LibraryFolder[]): boolean {
        for (const folder of folders) {
          const idx = folder.subfolders.findIndex((f: LibraryFolder) => f.id === folderId);
          if (idx !== -1) {
            movedFolder = folder.subfolders.splice(idx, 1)[0];
            return true;
          }
          if (folder.subfolders.length > 0 && removeFromSubfolders(folder.subfolders)) {
            return true;
          }
        }
        return false;
      }

      removeFromTop();
      if (!movedFolder) removeFromSubfolders(tree);
      if (!movedFolder) return prev;

      function isDescendant(folder: LibraryFolder, targetId: string): boolean {
        if (folder.id === targetId) return true;
        return folder.subfolders.some((s) => isDescendant(s, targetId));
      }

      if (destFolderId && isDescendant(movedFolder, destFolderId)) {
        return prev;
      }

      if (destFolderId === null) {
        tree.push(movedFolder);
      } else {
        function addToFolder(folders: LibraryFolder[]): boolean {
          for (const folder of folders) {
            if (folder.id === destFolderId) {
              folder.subfolders.push(movedFolder!);
              return true;
            }
            if (folder.subfolders.length > 0 && addToFolder(folder.subfolders)) {
              return true;
            }
          }
          return false;
        }
        addToFolder(tree);
      }

      return tree;
    });

    const destName = destFolderId ? destPath : 'Root';
    setLastAction(`Moved folder → ${destName}`);
  }, []);


  const handleLibraryUpload = useCallback((folderId: string | null) => {
    setLastAction(`Upload triggered for Library in ${folderId ?? 'Root'}`);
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

  const handleShelfCreate = useCallback(() => {
    const newItem: ShelfItem = {
      id: `shelf-${Date.now()}`,
      name: `New Canvas ${shelfItems.length + 1}`,
      type: 'canvas',
      createdAt: new Date(),
      canvasId: `canvas-new-${Date.now()}`,
    };
    setShelfItems((prev) => [newItem, ...prev]);
    setLastAction(`Added new canvas to shelf`);
  }, [shelfItems.length]);

  const handleLibraryCanvasCreate = useCallback((folderId: string | null) => {
    const newItem: LibraryItem = {
      id: `lib-canvas-${Date.now()}`,
      name: `New Library Canvas`,
      type: 'canvas',
      canvasId: `canvas-lib-${Date.now()}`,
    };
    if (folderId === null) {
      setLibraryRootItems((prev) => [...prev, newItem]);
    } else {
      setLibraryFolders((prev) => {
        const tree = JSON.parse(JSON.stringify(prev));
        const addToFolder = (folders: any[]) => {
          for (const f of folders) {
            if (f.id === folderId) {
              f.items.push(newItem);
              return true;
            }
            if (f.subfolders && addToFolder(f.subfolders)) return true;
          }
          return false;
        };
        addToFolder(tree);
        return tree;
      });
    }
    setLastAction(`Created canvas in ${folderId ?? 'Root'}`);
  }, [libraryRootItems.length]);

  
  return (
    <div className="canvas-workspace">
      <div className="mb-4">
        <h1 className="text-2xl font-bold text-ink">Sidebar Playground</h1>
        <p className="text-sm text-ink-muted mt-1">
          VS Code-style file management: Shelf, Library, and Roles.
        </p>
      </div>

      <div className="flex items-center gap-3 mb-4 pb-3 border-b border-b-solid border-b-ink-light/30">
        <button
          type="button"
          onClick={handleShelfCreate}
          className="px-2.5 py-1 text-xs font-medium text-ink border border-solid border-ink-light/50 bg-transparent hover:bg-state-hover/40 rounded-sm transition-colors"
        >
          + Add Canvas to Shelf
        </button>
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
            onShelfItemDelete={handleShelfItemDelete}
            onShelfItemRename={handleShelfItemRename}
            onShelfItemMove={handleShelfItemMoveAction}
            onShelfCreate={handleShelfCreate}
            onShelfUpload={handleShelfUpload}
            libraryFolders={libraryFolders}
            libraryRootItems={libraryRootItems}
            onLibraryItemOpen={handleLibraryItemOpen}
            onLibraryItemMove={handleLibraryItemMove}
            onLibraryFolderMove={handleLibraryFolderMove}
            onLibraryItemRename={handleLibraryItemRename}
            onLibraryItemDelete={handleLibraryItemDelete}
            onLibraryFolderRename={handleLibraryFolderRename}
            onLibraryFolderDelete={handleLibraryFolderDelete}
            onLibraryCanvasCreate={handleLibraryCanvasCreate}
            onLibraryFolderCreate={handleLibraryFolderCreate}
            onLibraryUpload={handleLibraryUpload}
            roles={roles}
            onRoleToggle={handleRoleToggle}
            onRoleCreate={handleRoleCreate}
            onRoleDelete={handleRoleDelete}
            currentCanvasId={currentCanvasId}
            onCanvasOpen={handleCanvasOpenInternal}
          />
        </div>

        <div className="flex-1 flex flex-col items-center justify-center bg-surface-deep/40">
          <svg className="h-12 w-12 text-ink-light/40 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z" />
          </svg>
          <p className="text-xs text-ink-light/60">Canvas workspace</p>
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
