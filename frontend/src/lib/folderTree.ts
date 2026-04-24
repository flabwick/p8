/**
 * Build a hierarchical folder tree from flat FileRow[] data.
 * Pure function: no side effects, fully testable.
 */

import type { FileRow } from '@/types/database';
import type { LibraryFolder, LibraryItem } from '@/ui/tier3/Library';
import { LIBRARY_ROOT, getParentPath, isChildOf } from './pathUtils';

// Convert FileRow to LibraryItem (for non-folder files)
export function fileRowToLibraryItem(file: FileRow): LibraryItem {
  return {
    id: file.id,
    name: file.name,
    type: file.type as LibraryItem['type'],
    filePath: file.storage_path || undefined,
    canvasId: file.type === 'canvas' ? file.id : undefined,
  };
}

// Convert FileRow (folder) to LibraryFolder skeleton
export function folderFileToLibraryFolder(folderFile: FileRow): LibraryFolder {
  if (folderFile.type !== 'folder') {
    throw new Error(`Expected folder type, got ${folderFile.type}`);
  }
  return {
    id: folderFile.id,        // ← Use REAL database ID
    name: folderFile.name,    // ← Use REAL name from DB
    path: folderFile.location,
    items: [],
    subfolders: [],
  };
}

/**
 * Build hierarchical LibraryFolder[] from flat FileRow[].
 * 
 * Rules:
 * - /library is the conceptual root (never rendered as a folder)
 * - Only FileRow with type='folder' and location starting with /library/ are folders
 * - Folder identity comes from FileRow.id, NOT from path synthesis
 * - Items are assigned to the folder whose path exactly matches their location
 */
export function buildTree(libraryFiles: FileRow[]): LibraryFolder[] {
  // 1. Separate folders from items, filter to library scope only
  const folderFiles = libraryFiles.filter(
    f => f.type === 'folder' && f.location !== 'shelf' && f.location.startsWith(LIBRARY_ROOT + '/')
  );
  
  const itemFiles = libraryFiles.filter(
    f => f.type !== 'folder' && f.location !== 'shelf' && f.location.startsWith(LIBRARY_ROOT + '/')
  );
  
  // 2. Index folders by their location path for O(1) lookup
  const folderByPath = new Map<string, FileRow>();
  for (const folder of folderFiles) {
    folderByPath.set(folder.location, folder);
  }
  
  // 3. Create LibraryFolder objects using ACTUAL database data
  const folderMap = new Map<string, LibraryFolder>();
  for (const [path, folderFile] of folderByPath) {
    folderMap.set(path, folderFileToLibraryFolder(folderFile));
  }
  
  // 4. Build parent-child relationships by parsing paths
  for (const [path, folder] of folderMap) {
    const parentPath = getParentPath(path);
    
    if (parentPath && folderMap.has(parentPath)) {
      // Nested folder: add to parent's subfolders array
      folderMap.get(parentPath)!.subfolders.push(folder);
    }
    // If parentPath is null or not in folderMap, this is a root-level folder
    // (direct child of /library) — we'll collect these at the end
  }
  
  // 5. Assign non-folder files to their containing folders
  for (const file of itemFiles) {
    if (folderMap.has(file.location)) {
      folderMap.get(file.location)!.items.push(fileRowToLibraryItem(file));
    }
    // Note: Files in paths without explicit folder entries are orphaned.
    // Optional: handle them by creating virtual folders or assigning to nearest parent.
  }
  
  // 6. Collect root-level folders (direct children of /library)
  const rootFolders: LibraryFolder[] = [];
  for (const [path, folder] of folderMap) {
    const parentPath = getParentPath(path);
    if (!parentPath || parentPath === LIBRARY_ROOT) {
      rootFolders.push(folder);
    }
  }
  
  return rootFolders;
}

/**
 * Optional: Get all files (including nested) within a folder path.
 * Useful for move/delete operations that need to handle children recursively.
 */
export function getFilesInFolder(libraryFiles: FileRow[], folderPath: string): FileRow[] {
  return libraryFiles.filter(f => 
    f.location === folderPath || isChildOf(folderPath, f.location)
  );
}
