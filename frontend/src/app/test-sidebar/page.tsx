'use client';
import Sidebar from '@/ui/tier3/Sidebar';
import { useFileStore } from '@/stores/fileStore';
import type { ShelfItem } from '@/ui/tier3/Shelf';
import type { LibraryFolder, LibraryItem } from '@/ui/tier3/Library';
import type { RoleItem } from '@/ui/tier3/Sidebar';

export default function TestSidebar() {
  const { createFolder, loadLibrary } = useFileStore();
  
  const handleFolderCreate = async (folderId: string | null) => {
    console.log('Folder create called with:', folderId);
    const name = prompt('Folder name:');
    if (name) {
      try {
        await createFolder({ name, location: folderId ? `/library/${folderId}` : '/library' });
        await loadLibrary();
        console.log('Folder created successfully');
      } catch (error) {
        console.error('Failed to create folder:', error);
      }
    }
  };

  // Minimal mock data
  const mockShelfItems: ShelfItem[] = [];
  const mockLibraryFolders: LibraryFolder[] = [];
  const mockLibraryRootItems: LibraryItem[] = [];
  const mockRoles: RoleItem[] = [];

  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-4">Test Sidebar</h1>
      <div className="w-72 h-96 border border-gray-300">
        <Sidebar
          shelfItems={mockShelfItems}
          libraryFolders={mockLibraryFolders}
          libraryRootItems={mockLibraryRootItems}
          roles={mockRoles}
          onLibraryFolderCreate={handleFolderCreate}
        />
      </div>
    </div>
  );
}
