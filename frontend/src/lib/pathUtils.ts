/**
 * Path utilities for library folder system.
 * All functions are pure and testable.
 */

export const LIBRARY_ROOT = '/library';

/**
 * Get the parent path of a given path.
 * Example: '/library/a/b' → '/library/a'
 *          '/library/a' → '/library'
 *          '/library' → null (no parent)
 */
export function getParentPath(path: string): string | null {
  if (path === LIBRARY_ROOT) return null;
  
  const lastSlash = path.lastIndexOf('/');
  if (lastSlash <= LIBRARY_ROOT.length) {
    return LIBRARY_ROOT;
  }
  return path.substring(0, lastSlash);
}

/**
 * Check if childPath is a direct or nested child of parentPath.
 * Example: isChildOf('/library/a', '/library/a/b') → true
 *          isChildOf('/library', '/library/a/b') → true
 *          isChildOf('/library/a', '/library/b') → false
 */
export function isChildOf(parentPath: string, childPath: string): boolean {
  if (parentPath === LIBRARY_ROOT) {
    return childPath.startsWith(LIBRARY_ROOT + '/') && childPath !== LIBRARY_ROOT;
  }
  return childPath.startsWith(parentPath + '/');
}

/**
 * Build a new path by appending a folder name to a parent path.
 * Example: buildPath('/library/a', 'New') → '/library/a/New'
 *          buildPath('/library', 'Projects') → '/library/Projects'
 */
export function buildPath(parentPath: string | null, folderName: string): string {
  const name = folderName.trim();
  if (!name) throw new Error('Folder name cannot be empty');
  
  if (parentPath === null || parentPath === LIBRARY_ROOT) {
    return `${LIBRARY_ROOT}/${name}`;
  }
  return `${parentPath}/${name}`;
}

/**
 * Extract the folder name from a full path.
 * Example: '/library/a/b' → 'b'
 *          '/library/Projects' → 'Projects'
 */
export function getFolderNameFromPath(path: string): string {
  const parts = path.split('/').filter(Boolean);
  return parts[parts.length - 1] || '';
}

/**
 * Get the relative path of a child from a parent.
 * Example: getRelativePath('/library/a', '/library/a/b/c') → 'b/c'
 *          getRelativePath('/library', '/library/a') → 'a'
 */
export function getRelativePath(parentPath: string, childPath: string): string | null {
  if (!isChildOf(parentPath, childPath)) return null;
  
  if (parentPath === LIBRARY_ROOT) {
    return childPath.substring(LIBRARY_ROOT.length + 1);
  }
  return childPath.substring(parentPath.length + 1);
}
