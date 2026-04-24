/**
 * File store — Shelf and Library management with Supabase persistence.
 *
 * Shelf = chronological dump (location = 'shelf')
 * Library = hierarchical folder tree (location = '/path/to/folder')
 */

import { create } from 'zustand';
import type { FileRow } from '@/types/database';
import type { LibraryItem } from '@/ui/tier3/Library';
import * as db from '@/lib/supabase';
import { buildTree, getFilesInFolder } from '@/lib/folderTree';
import { buildPath, getParentPath } from '@/lib/pathUtils';

export interface LibraryFolder {
  id: string;
  name: string;
  path: string;
  items: LibraryItem[];
  subfolders: LibraryFolder[];
}

// Convert FileRow to LibraryItem
function fileRowToLibraryItem(file: FileRow): LibraryItem {
  return {
    id: file.id,
    name: file.name,
    type: file.type as LibraryItem['type'], // Convert string to LibraryItemType
    filePath: file.storage_path || undefined,
    canvasId: undefined, // FileRow doesn't have canvas_id field
  };
}

interface FileStore {
  // Shelf
  shelfFiles: FileRow[];
  shelfLoading: boolean;

  // Library (flat list — tree is built client-side via getLibraryTree)
  libraryFiles: FileRow[];
  libraryLoading: boolean;

  // Real-time sync state
  realtimeUnsubscribe: (() => void) | null;

  // Actions
  loadShelf: () => Promise<void>;
  loadLibrary: () => Promise<void>;
  createFile: (file: { id?: string; name: string; type: string; location?: string; content?: string | null; mimeType?: string | null }) => Promise<FileRow>;
  createFolder: (folder: { id?: string; name: string; location: string; mime_type?: string }) => Promise<FileRow>;
  updateFile: (fileId: string, updates: { name?: string; location?: string; content?: string | null }) => Promise<void>;
  renameFile: (fileId: string, newName: string) => Promise<void>;
  deleteFile: (fileId: string) => Promise<void>;
  moveFile: (fileId: string, newLocation: string) => Promise<void>;
  moveFiles: (fileIds: string[], newLocation: string) => Promise<void>;
  uploadFile: (fileName: string, fileBody: File | Blob) => Promise<{ path: string; fileName: string }>;

  // Folder operations (folders are just files with type='folder')
  moveFolder: (folderId: string, newLocation: string) => Promise<void>;
  renameFolder: (folderId: string, newName: string) => Promise<void>;
  deleteFolder: (folderId: string) => Promise<void>;

  // Real-time sync
  enableRealtimeSync: () => () => void; // Returns unsubscribe function
  disableRealtimeSync: () => void;

  // Derived
  getLibraryTree: () => LibraryFolder[];
}

export const useFileStore = create<FileStore>((set, get) => ({
  shelfFiles: [],
  shelfLoading: false,
  libraryFiles: [],
  libraryLoading: false,
  realtimeUnsubscribe: null,

  async loadShelf() {
    set({ shelfLoading: true });
    try {
      const files = await db.getShelfFiles();
      set({ shelfFiles: files, shelfLoading: false });
    } catch {
      set({ shelfLoading: false });
    }
  },

  async loadLibrary() {
    set({ libraryLoading: true });
    try {
      const files = await db.getLibraryFiles();
      set({ libraryFiles: files, libraryLoading: false });
    } catch {
      set({ libraryLoading: false });
    }
  },

  async createFile(file) {
    const created = await db.createFile(file);

    set((state) => ({
      shelfFiles: file.location === 'shelf' ? [...state.shelfFiles, created] : state.shelfFiles,
      libraryFiles: file.location !== 'shelf' ? [...state.libraryFiles, created] : state.libraryFiles,
    }));

    return created;
  },

  async createFolder(folder) {
    console.log('🗂️ createFolder called with:', folder);
    
    // ✅ FIX: Build full path by appending folder name to parent location
    const parentPath = folder.location;
    const location = parentPath === '/library' 
      ? `/library/${folder.name}` 
      : `${parentPath}/${folder.name}`;
    
    const created = await db.createFile({
      ...folder,
      location,  // Now: /library/folderName or /library/parent/child
      type: 'folder',
      mimeType: 'application/x-folder'
    });

    console.log('🗂️ Folder created in database:', created);

    set((state) => ({
      libraryFiles: [...state.libraryFiles, created],
    }));
    
    return created;
  },

  async updateFile(fileId, updates) {
    // Optimistic UI update
    const previousState = get();
    const optimisticUpdate = (files: FileRow[]) =>
      files.map((f) => (f.id === fileId ? { ...f, ...updates } : f));

    set((state) => ({
      shelfFiles: optimisticUpdate(state.shelfFiles),
      libraryFiles: optimisticUpdate(state.libraryFiles),
    }));

    try {
      const updated = await db.updateFile(fileId, updates);
      // Confirm with actual data
      set((state) => ({
        shelfFiles: state.shelfFiles.map((f) => (f.id === fileId ? updated : f)),
        libraryFiles: state.libraryFiles.map((f) => (f.id === fileId ? updated : f)),
      }));
    } catch (error) {
      // Rollback on error
      set(previousState);
      throw error;
    }
  },

  async renameFile(fileId: string, newName: string) {
    return this.updateFile(fileId, { name: newName });
  },

  async deleteFile(fileId) {
    // Optimistic UI update
    const previousState = get();
    const fileToDelete = previousState.shelfFiles.find((f) => f.id === fileId) ||
                         previousState.libraryFiles.find((f) => f.id === fileId);

    if (!fileToDelete) throw new Error(`File with id ${fileId} not found`);

    set((state) => ({
      shelfFiles: state.shelfFiles.filter((f) => f.id !== fileId),
      libraryFiles: state.libraryFiles.filter((f) => f.id !== fileId),
    }));

    try {
      await db.deleteFile(fileId);
    } catch (error) {
      // Rollback on error
      set(previousState);
      throw error;
    }
  },

  async moveFile(fileId, newLocation) {
    // Optimistic UI update
    const previousState = get();
    const fileToMove = previousState.shelfFiles.find((f) => f.id === fileId) ||
                      previousState.libraryFiles.find((f) => f.id === fileId);

    if (!fileToMove) throw new Error(`File with id ${fileId} not found`);

    const moved = { ...fileToMove, location: newLocation };

    set((state) => {
      if (newLocation === 'shelf') {
        return {
          shelfFiles: [moved, ...state.shelfFiles.filter((f) => f.id !== fileId)],
          libraryFiles: state.libraryFiles.filter((f) => f.id !== fileId),
        };
      } else {
        return {
          shelfFiles: state.shelfFiles.filter((f) => f.id !== fileId),
          libraryFiles: [moved, ...state.libraryFiles.filter((f) => f.id !== fileId)],
        };
      }
    });

    try {
      await db.moveFiles([fileId], newLocation);
    } catch (error) {
      // Rollback on error
      set(previousState);
      throw error;
    }
  },

  async moveFiles(fileIds, newLocation) {
    await db.moveFiles(fileIds, newLocation);

    // Reload both lists for consistency
    await get().loadShelf();
    await get().loadLibrary();
  },

  async uploadFile(fileName, fileBody) {
    const result = await db.uploadFile(fileName, fileBody);

    return {
      path: result.path,
      fileName,
    };
  },

  // Folder operations (folders are files with type='folder')
  async moveFolder(folderId: string, newLocation: string) {
    const folder = get().libraryFiles.find(f => f.id === folderId && f.type === 'folder');
    if (!folder) throw new Error(`Folder with id ${folderId} not found`);

    const oldPath = folder.location;
    
    // Get all files in this folder and subfolders using utility
    const filesToMove = getFilesInFolder(get().libraryFiles, oldPath);

    // Calculate new paths for all files
    const fileMoves = filesToMove.map((file: FileRow) => {
      const relative = file.location.substring(oldPath.length);
      const newFileLocation = newLocation + relative;
      return { fileId: file.id, newLocation: newFileLocation };
    });

    // Optimistic update
    const previousState = get();
    set((state) => {
      const updatedFiles = state.libraryFiles.map((file: FileRow) => {
        const move = fileMoves.find((m: any) => m.fileId === file.id);
        return move ? { ...file, location: move.newLocation } : file;
      });
      return { libraryFiles: updatedFiles };
    });

    try {
      await db.moveFiles(fileMoves.map((m: any) => m.fileId), newLocation);
    } catch (error) {
      set(previousState);
      throw error;
    }
  },

  async renameFolder(folderId: string, newName: string) {
    const folder = get().libraryFiles.find(f => f.id === folderId && f.type === 'folder');
    if (!folder) throw new Error(`Folder with id ${folderId} not found`);

    const oldPath = folder.location;
    const newPath = buildPath(getParentPath(oldPath), newName);

    const filesToUpdate = getFilesInFolder(get().libraryFiles, oldPath);

    // Optimistic update
    const previousState = get();
    set((state) => {
      const updatedFiles = state.libraryFiles.map((file: FileRow) => {
        if (file.location === oldPath) {
          return { ...file, name: newName, location: newPath };
        } else if (file.location.startsWith(oldPath + '/')) {
          const relative = file.location.substring(oldPath.length);
          return { ...file, location: newPath + relative };
        }
        return file;
      });
      return { libraryFiles: updatedFiles };
    });

    try {
      await db.updateFile(folderId, { name: newName, location: newPath });
      
      const childUpdates = filesToUpdate
        .filter((f: FileRow) => f.id !== folderId)
        .map((file: FileRow) => {
          const relative = file.location.substring(oldPath.length);
          const newLoc = newPath + relative;
          return db.updateFile(file.id, { location: newLoc });
        });
      
      await Promise.all(childUpdates);
    } catch (error) {
      set(previousState);
      throw error;
    }
  },

  async deleteFolder(folderId: string) {
    const folder = get().libraryFiles.find(f => f.id === folderId && f.type === 'folder');
    if (!folder) throw new Error(`Folder with id ${folderId} not found`);

    const folderPath = folder.location;
    const filesToDelete = getFilesInFolder(get().libraryFiles, folderPath);

    // Optimistic update
    const previousState = get();
    set((state) => ({
      libraryFiles: state.libraryFiles.filter((f: FileRow) => !filesToDelete.some((del: FileRow) => del.id === f.id))
    }));

    try {
      await Promise.all(filesToDelete.map((file: FileRow) => db.deleteFile(file.id)));
    } catch (error) {
      set(previousState);
      throw error;
    }
  },

  enableRealtimeSync() {
    // Prevent multiple subscriptions
    if (get().realtimeUnsubscribe) {
      return get().realtimeUnsubscribe!;
    }

    const unsubscribe = db.subscribeToFiles((payload) => {
      const { eventType, old: oldFile, new: newFile } = payload;
      
      set((state) => {
        let newShelfFiles = [...state.shelfFiles];
        let newLibraryFiles = [...state.libraryFiles];

        if (eventType === 'INSERT' && newFile) {
          // Add new file to appropriate list
          if (newFile.location === 'shelf') {
            newShelfFiles = [newFile, ...newShelfFiles];
          } else {
            newLibraryFiles = [newFile, ...newLibraryFiles];
          }
        } else if (eventType === 'UPDATE' && newFile) {
          // Update existing file in both lists
          const updateInList = (files: FileRow[]) =>
            files.map((f) => (f.id === newFile!.id ? newFile : f));
          
          newShelfFiles = updateInList(newShelfFiles);
          newLibraryFiles = updateInList(newLibraryFiles);
        } else if (eventType === 'DELETE' && oldFile) {
          // Remove deleted file from both lists
          const removeFromList = (files: FileRow[]) =>
            files.filter((f) => f.id !== oldFile!.id);
          
          newShelfFiles = removeFromList(newShelfFiles);
          newLibraryFiles = removeFromList(newLibraryFiles);
        }

        return {
          ...state,
          shelfFiles: newShelfFiles,
          libraryFiles: newLibraryFiles,
        };
      });
    });

    set({ realtimeUnsubscribe: unsubscribe });
    return unsubscribe;
  },

  disableRealtimeSync() {
    const { realtimeUnsubscribe } = get();
    if (realtimeUnsubscribe) {
      realtimeUnsubscribe();
      set({ realtimeUnsubscribe: null });
    }
  },

  // ✅ REPLACED: getLibraryTree now delegates to pure function
  getLibraryTree(): LibraryFolder[] {
    const { libraryFiles } = get();
    return buildTree(libraryFiles);
  },
}));
