'use client';

import React, { useEffect, useMemo, useState, useCallback } from 'react';
import AppContainer from '@/ui/tier3/AppContainer';
import Sidebar from '@/ui/tier3/Sidebar';
import ConnectedModal from './ConnectedModal';
import { ToastManager } from '@/ui/tier1/Toast';
import { useCanvasStore } from '@/stores/canvasStore';
import { useFileStore } from '@/stores/fileStore';
import { useRoleStore } from '@/stores/roleStore';
import { useUIStore } from '@/stores/uiStore';
import { useRouter } from 'next/navigation';

export interface WorkspaceLayoutProps {
  children: React.ReactNode;
}

export default function WorkspaceLayout({ children }: WorkspaceLayoutProps) {
  const router = useRouter();
  
  // Inline folder creation state
  const [inlineFolderCreation, setInlineFolderCreation] = useState<string | null>(null);
  
  // Stores
  const { canvas, createCanvas, deleteCanvas } = useCanvasStore();
  const { 
    shelfFiles, 
    loadShelf, 
    deleteFile, 
    createFile,
    renameFile,
    moveFile,
    createFolder,
    loadLibrary 
  } = useFileStore();
  const { libraryFiles, getLibraryTree } = useFileStore();
  const { roles, loadRoles, createRole, deleteRole } = useRoleStore();
  const { addToast } = useUIStore();

  // Initial data loading
  useEffect(() => {
    loadShelf();
    loadLibrary();
    loadRoles();
  }, [loadShelf, loadLibrary, loadRoles]);

  // Derived tree for library with proper type mapping
  const libraryFolders = useMemo(() => {
    const folders = getLibraryTree();
    return folders.map(folder => ({
      id: folder.id,
      name: folder.name,
      path: folder.path,
      items: folder.items.map(item => ({
        id: item.id,
        name: item.name,
        type: item.type as any, // Convert string to LibraryItemType
        filePath: item.filePath || undefined,
        canvasId: item.type === 'canvas' ? item.id : undefined,
      })),
      subfolders: folder.subfolders.map(subfolder => ({
        id: subfolder.id,
        name: subfolder.name,
        path: subfolder.path,
        items: subfolder.items.map(item => ({
          id: item.id,
          name: item.name,
          type: item.type as any,
          filePath: item.filePath || undefined,
          canvasId: item.type === 'canvas' ? item.id : undefined,
        })),
        subfolders: subfolder.subfolders.map(deepFolder => ({
          id: deepFolder.id,
          name: deepFolder.name,
          path: deepFolder.path,
          items: deepFolder.items.map(item => ({
            id: item.id,
            name: item.name,
            type: item.type as any,
            filePath: item.filePath || undefined,
            canvasId: item.type === 'canvas' ? item.id : undefined,
          })),
          subfolders: [], // Deep nested subfolders
        })),
      })),
    }));
  }, [getLibraryTree, libraryFiles]);

  // Handlers
  const handleNewCanvas = async () => {
    try {
      const newCanvas = await createCanvas('Untitled Canvas');
      
      // Sync with files table so it appears in sidebar
      // We use the same ID so they are linked
      await createFile({
        id: newCanvas.id,
        name: 'Untitled Canvas',
        type: 'canvas',
        location: 'shelf'
      });

      addToast('New canvas created', 'success');
      router.push(`/canvas/${newCanvas.id}`);
    } catch (err) {
      console.error('Failed to create canvas:', err);
      addToast('Failed to create canvas', 'error');
    }
  };

  const handleCanvasOpen = (canvasId: string) => {
    router.push(`/canvas/${canvasId}`);
  };

  // Shelf handlers
  const handleShelfItemDelete = async (itemId: string) => {
    try {
      const item = shelfFiles.find(f => f.id === itemId);
      if (item?.type === 'canvas') {
        await deleteCanvas(itemId);
      } else {
        await deleteFile(itemId);
      }
      addToast('Item deleted', 'success');
      if (canvas?.id === itemId) {
        router.push('/');
      }
    } catch (error) {
      console.error('Failed to delete item:', error);
      addToast('Failed to delete item', 'error');
    }
  };

  // Library handlers
  const handleLibraryItemMove = async (itemId: string, destFolderId: string | null, destPath: string) => {
    try {
      const newLocation = destFolderId ? `/library/${destFolderId}` : '/library';
      await moveFile(itemId, newLocation);
      addToast('Item moved', 'success');
    } catch (error) {
      console.error('Failed to move item:', error);
      addToast('Failed to move item', 'error');
    }
  };

  const handleLibraryItemRename = async (itemId: string) => {
    try {
      const item = libraryFiles.find(f => f.id === itemId);
      if (!item) return;
      
      const newName = prompt('Enter new name:', item.name);
      if (newName && newName !== item.name) {
        await renameFile(itemId, newName);
        addToast('Item renamed', 'success');
      }
    } catch (error) {
      console.error('Failed to rename item:', error);
      addToast('Failed to rename item', 'error');
    }
  };

  const handleLibraryItemDelete = async (itemId: string) => {
    try {
      await deleteFile(itemId);
      addToast('Item deleted', 'success');
    } catch (error) {
      console.error('Failed to delete item:', error);
      addToast('Failed to delete item', 'error');
    }
  };

  const handleLibraryFolderCreate = async (parentPath: string | null, name: string) => {
    try {
      // ✅ FIX: Pass parent path only; createFolder will append folder name
      const parentLocation = parentPath === null ? '/library' : parentPath;
      
      console.log('🗂️ Creating folder: ', { name, parentLocation });
      
      await createFolder({
        name: name.trim(),
        location: parentLocation, // ← Parent path only, e.g., '/library' or '/library/projects'
      });
      
      await loadLibrary(); // Refresh tree
      
      addToast('Folder created', 'success');
    } catch (error) {
      console.error('Failed to create folder:', error);
      addToast('Failed to create folder', 'error');
    }
  };

  const handleLibraryCanvasCreate = async (folderId: string | null) => {
    try {
      const newCanvas = await createCanvas('Untitled Canvas');
      
      // Create file entry in library
      await createFile({
        id: newCanvas.id,
        name: 'Untitled Canvas',
        type: 'canvas',
        location: folderId ? `/library/${folderId}` : '/library'
      });

      addToast('Canvas created', 'success');
      router.push(`/canvas/${newCanvas.id}`);
    } catch (error) {
      console.error('Failed to create canvas:', error);
      addToast('Failed to create canvas', 'error');
    }
  };

  const handleLibraryUpload = async (folderId: string | null) => {
    try {
      // TODO: Implement file upload dialog
      addToast('Upload feature coming soon', 'info');
    } catch (error) {
      console.error('Upload failed:', error);
      addToast('Upload failed', 'error');
    }
  };

  // Inline folder creation handlers
  const handleInlineFolderCreate = useCallback((parentPath: string | null) => {
    setInlineFolderCreation(parentPath);
  }, []);

  const handleInlineFolderCreateFromButton = useCallback(() => {
    setInlineFolderCreation(null); // Root level creation
  }, []);

  const handleInlineFolderCreateSubmit = useCallback(async (parentPath: string | null, name: string) => {
    try {
      await handleLibraryFolderCreate(parentPath, name);
      setInlineFolderCreation(null);
    } catch (error) {
      console.error('Failed to create folder:', error);
    }
  }, [handleLibraryFolderCreate]);

  const handleInlineFolderCreateCancel = useCallback(() => {
    setInlineFolderCreation(null);
  }, []);

  const sidebar = (
    <Sidebar
      // Shelf props
      shelfItems={shelfFiles.map(f => ({
        id: f.id,
        name: f.name,
        type: f.type as any,
        createdAt: new Date(f.created_at),
        canvasId: f.type === 'canvas' ? f.id : undefined,
        filePath: f.storage_path || undefined,
      }))}
      onShelfItemOpen={(item) => {
        if (item.type === 'canvas') {
          handleCanvasOpen(item.id);
        }
      }}
      onShelfItemDelete={handleShelfItemDelete}
      onShelfCreate={handleNewCanvas}
      onShelfUpload={() => handleLibraryUpload(null)}
      
      // Library props - CRITICAL: Map folder tree correctly
      libraryFolders={libraryFolders}
      libraryRootItems={libraryFiles
        .filter(f => f.location === '/library')
        .map(f => ({
          id: f.id,
          name: f.name,
          type: f.type as any,
          filePath: f.storage_path || undefined,
          canvasId: f.type === 'canvas' ? f.id : undefined,
        }))}
      onLibraryItemOpen={(item) => {
        if (item.type === 'canvas') {
          handleCanvasOpen(item.id);
        }
      }}
      onLibraryItemMove={handleLibraryItemMove}
      onLibraryItemRename={handleLibraryItemRename}
      onLibraryItemDelete={handleLibraryItemDelete}
      onLibraryFolderCreate={handleLibraryFolderCreate}
      onLibraryFolderCreateInline={handleInlineFolderCreateFromButton}
      inlineFolderCreation={inlineFolderCreation}
      onInlineFolderCreateSubmit={handleInlineFolderCreateSubmit}
      onInlineFolderCreateCancel={handleInlineFolderCreateCancel}
      onLibraryCanvasCreate={handleLibraryCanvasCreate}
      onLibraryUpload={handleLibraryUpload}
      
      // Roles props
      roles={roles.map(r => ({ id: r.id, name: r.name, content: r.content }))}
      onRoleCreate={(name, content) => {
        try {
          createRole(name, content);
          addToast('Role created', 'success');
        } catch (error) {
          console.error('Failed to create role:', error);
          addToast('Failed to create role', 'error');
        }
      }}
      onRoleDelete={(roleId) => {
        try {
          deleteRole(roleId);
          addToast('Role deleted', 'success');
        } catch (error) {
          console.error('Failed to delete role:', error);
          addToast('Failed to delete role', 'error');
        }
      }}
      
      // Canvas linking
      currentCanvasId={canvas?.id}
      onCanvasOpen={handleCanvasOpen}
    />
  );

  return (
    <ToastManager>
      <AppContainer
        favicon={
          <div className="w-6 h-6 bg-primary rounded-sm flex items-center justify-center text-white font-bold text-xs shadow-hard-sm">
            P8
          </div>
        }
        sidebar={sidebar}
        onNewCanvas={handleNewCanvas}
      >
        {children}
      </AppContainer>
      <ConnectedModal />
    </ToastManager>
  );
}
