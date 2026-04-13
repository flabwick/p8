'use client';

import React, { useState } from 'react';
import AppContainer from '@/ui/tier3/AppContainer';
import Sidebar from '@/ui/tier3/Sidebar';
import type { ShelfItem } from '@/ui/tier3/Shelf';
import type { LibraryFolder, LibraryItem } from '@/ui/tier3/Library';
import type { RoleItem } from '@/ui/tier3/Sidebar';

// ── Mock Data ──────────────────────────────────────────────────

const mockShelfItems: ShelfItem[] = [
  {
    id: 'shelf-1',
    name: 'Weekly Report Draft',
    type: 'canvas',
    createdAt: new Date(Date.now() - 5 * 60 * 1000),
    canvasId: 'canvas-weekly',
  },
  {
    id: 'shelf-2',
    name: 'API_Documentation_v3.md',
    type: 'file',
    createdAt: new Date(Date.now() - 30 * 60 * 1000),
    filePath: '/shelf/API_Documentation_v3.md',
  },
  {
    id: 'shelf-3',
    name: 'Data Transformation Script',
    type: 'function',
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
    filePath: '/shelf/transform.js',
  },
];

const mockLibraryFolders: LibraryFolder[] = [
  {
    id: 'lib-projects',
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
    ],
    subfolders: [],
  },
  {
    id: 'lib-templates',
    name: 'Templates',
    path: '/library/templates',
    items: [
      {
        id: 'lib-5',
        name: 'Code Review Template',
        type: 'canvas',
        canvasId: 'canvas-template-review',
      },
    ],
    subfolders: [],
  },
];

const mockRoles: RoleItem[] = [
  {
    id: 'role-1',
    name: 'Technical Writer',
    content: 'You are an expert technical writer. Write clear, concise documentation.',
  },
  {
    id: 'role-2',
    name: 'Code Reviewer',
    content: 'You are a senior code reviewer. Look for correctness and security issues.',
  },
];

// ── Playground Page ────────────────────────────────────────────

export default function AppContainerPlayground() {
  const [lastAction, setLastAction] = useState<string>('');
  const [shelfItems, setShelfItems] = useState<ShelfItem[]>(mockShelfItems);

  const handleShelfItemOpen = (item: ShelfItem) => {
    setLastAction(`Opened: ${item.name} (${item.type})`);
  };

  const handleShelfItemDelete = (itemId: string) => {
    setShelfItems((prev) => prev.filter((i) => i.id !== itemId));
    setLastAction(`Deleted shelf item: ${itemId}`);
  };

  const handleShelfItemRename = (itemId: string) => {
    setLastAction(`Renaming shelf item: ${itemId}`);
  };

  const handleShelfItemMove = (itemId: string) => {
    setLastAction(`Moving shelf item to library: ${itemId}`);
  };

  const handleShelfCreate = () => {
    const newItem: ShelfItem = {
      id: `shelf-${Date.now()}`,
      name: `New Canvas ${shelfItems.length + 1}`,
      type: 'canvas',
      createdAt: new Date(),
      canvasId: `canvas-new-${Date.now()}`,
    };
    setShelfItems((prev) => [newItem, ...prev]);
    setLastAction(`Added new canvas to shelf`);
  };

  const handleShelfUpload = () => {
    setLastAction('Upload triggered for Shelf');
  };

  const handleLibraryItemOpen = (item: LibraryItem) => {
    setLastAction(`Opened from library: ${item.name}`);
  };

  const handleLibraryItemMove = (itemId: string, destFolderId: string | null, destPath: string) => {
    setLastAction(`Moved item → ${destPath}`);
  };

  const handleLibraryFolderMove = (folderId: string, destFolderId: string | null, destPath: string) => {
    setLastAction(`Moved folder → ${destPath}`);
  };

  const handleLibraryItemRename = (itemId: string) => {
    setLastAction(`Renaming library item: ${itemId}`);
  };

  const handleLibraryItemDelete = (itemId: string) => {
    setLastAction(`Deleted library item: ${itemId}`);
  };

  const handleLibraryFolderRename = (folderId: string) => {
    setLastAction(`Renaming library folder: ${folderId}`);
  };

  const handleLibraryFolderDelete = (folderId: string) => {
    setLastAction(`Deleted library folder: ${folderId}`);
  };

  const handleLibraryCanvasCreate = (folderId: string | null) => {
    setLastAction(`Created canvas in ${folderId ?? 'Root'}`);
  };

  const handleLibraryFolderCreate = (folderId: string | null) => {
    setLastAction(`Created folder in ${folderId ?? 'Root'}`);
  };

  const handleLibraryUpload = (folderId: string | null) => {
    setLastAction(`Upload triggered for Library in ${folderId ?? 'Root'}`);
  };

  const handleRoleToggle = (roleId: string, active: boolean) => {
    const role = mockRoles.find((r) => r.id === roleId);
    setLastAction(`${active ? 'Activated' : 'Deactivated'} role: ${role?.name ?? roleId}`);
  };

  const handleRoleCreate = (name: string, content: string) => {
    setLastAction(`Created role: ${name}`);
  };

  const handleRoleDelete = (roleId: string) => {
    const role = mockRoles.find((r) => r.id === roleId);
    setLastAction(`Deleted role: ${role?.name ?? roleId}`);
  };

  const handleCanvasOpen = (canvasId: string) => {
    setLastAction(`Canvas opened: ${canvasId}`);
  };

  const handleNewCanvas = () => {
    handleShelfCreate();
  };

  const FaviconIcon = (
    <img src="/favicon.png" alt="Papyrus" className="h-6 w-6" />
  );

  return (
    <AppContainer
      favicon={FaviconIcon}
      onNewCanvas={handleNewCanvas}
      sidebar={
        <Sidebar
          shelfItems={shelfItems}
          onShelfItemOpen={handleShelfItemOpen}
          onShelfItemDelete={handleShelfItemDelete}
          onShelfItemRename={handleShelfItemRename}
          onShelfItemMove={handleShelfItemMove}
          onShelfCreate={handleShelfCreate}
          onShelfUpload={handleShelfUpload}
          libraryFolders={mockLibraryFolders}
          libraryRootItems={[]}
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
          roles={mockRoles}
          onRoleToggle={handleRoleToggle}
          onRoleCreate={handleRoleCreate}
          onRoleDelete={handleRoleDelete}
          onCanvasOpen={handleCanvasOpen}
        />
      }
      defaultCollapsed={false}
      initialSidebarWidth={300}
      minSidebarWidth={220}
      maxSidebarWidth={450}
      mainMargin={20}
    >
        {/* Main Content */}
        <div className="flex flex-col items-center justify-center min-h-full">
          <div className="card-surface p-8 max-w-2xl w-full">
            <h1 className="text-2xl font-bold text-ink mb-3">AppContainer Playground</h1>
            <p className="text-sm text-ink-muted mb-4">
              Full-screen application shell with header, collapsible sidebar, and main content area.
            </p>

            <div className="space-y-3 text-sm text-ink-light">
              <div className="flex items-start gap-2">
                <span className="text-primary font-bold">→</span>
                <span><strong className="text-ink">Wide (≥768px):</strong> Sidebar pushes content, drag the right edge to resize</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-primary font-bold">→</span>
                <span><strong className="text-ink">Narrow (&lt;768px):</strong> Sidebar overlays content as a slide-out, no resize</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-primary font-bold">→</span>
                <span>Click <strong className="text-ink">collapse</strong> (top-right of sidebar header) to hide it</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-primary font-bold">→</span>
                <span>The <strong className="text-ink">main panel margin</strong> scales dynamically with viewport width</span>
              </div>
            </div>

            {lastAction && (
              <div className="mt-4 px-3 py-2 text-xs text-ink-light bg-state-hover/20 rounded-sm border border-solid border-ink-light/20">
                <strong className="text-ink">Last action:</strong> {lastAction}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-8 max-w-3xl w-full">
            <div className="card-surface p-4">
              <h3 className="text-xs font-semibold text-ink uppercase tracking-wider mb-2">Wide Mode</h3>
              <p className="text-xs text-ink-light">
                Sidebar is a fixed column that pushes main content. Drag the right edge to resize. Collapse reveals the header bar.
              </p>
            </div>
            <div className="card-surface p-4">
              <h3 className="text-xs font-semibold text-ink uppercase tracking-wider mb-2">Narrow Mode</h3>
              <p className="text-xs text-ink-light">
                Sidebar slides out as an overlay above content. Tap the dark backdrop to dismiss. Favicon toggles it open/closed.
              </p>
            </div>
            <div className="card-surface p-4">
              <h3 className="text-xs font-semibold text-ink uppercase tracking-wider mb-2">Main Panel</h3>
              <p className="text-xs text-ink-light">
                Scrollable content area that fills remaining space. Always full-width in narrow mode.
              </p>
            </div>
          </div>
        </div>
      </AppContainer>
  );
}
