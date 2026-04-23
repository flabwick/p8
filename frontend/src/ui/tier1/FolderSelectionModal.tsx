'use client';

import React, { useState, useEffect } from 'react';
import ContextMenu, { ContextMenuOption } from '@/ui/tier1/ContextMenu';
import { useFileStore } from '@/stores/fileStore';

export interface FolderSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onMoveToFolder: (folderPath: string) => void;
  currentFileName?: string;
}

export default function FolderSelectionModal({
  isOpen,
  onClose,
  onMoveToFolder,
  currentFileName,
}: FolderSelectionModalProps) {
  const [selectedFolder, setSelectedFolder] = useState<string>('/library');
  const { libraryFiles } = useFileStore();

  // Build simple folder list from library files
  const folderList = React.useMemo(() => {
    const folders = new Map<string, { name: string; path: string }>();
    
    // Add library root as the main root
    folders.set('/library', { name: 'Library', path: '/library' });
    
    // Add all folder locations except /library (which is our root)
    libraryFiles.forEach(file => {
      if (file.type === 'folder' && file.location !== 'shelf' && file.location !== '/library') {
        folders.set(file.location, { 
          name: file.name, 
          path: file.location 
        });
      }
    });
    
    return Array.from(folders.entries());
  }, [libraryFiles]);

  const handleMoveClick = () => {
    onMoveToFolder(selectedFolder);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-surface rounded-lg shadow-xl p-6 max-w-2xl w-full mx-4 max-h-[80vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-ink">
            Move to Library
          </h2>
          <button
            onClick={onClose}
            className="text-ink-light hover:text-ink transition-colors"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6v12a2 2 0 00-2-2h12a2 2 0 002 2v-2z" />
            </svg>
          </button>
        </div>

        {currentFileName && (
          <div className="mb-4 p-3 bg-surface-raised rounded border">
            <p className="text-sm text-ink-light mb-2">
              File: <span className="font-mono text-ink font-medium">{currentFileName}</span>
            </p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          {/* Folder Tree */}
          <div className="space-y-2">
            <div className="text-sm font-medium text-ink mb-2">Library Structure:</div>
            <div className="space-y-1 max-h-60 overflow-y-auto border rounded p-2 bg-surface">
              {folderList.map(([path, folder]) => (
                <label key={path} className="flex items-center p-2 border rounded hover:bg-state-hover cursor-pointer">
                  <input
                    type="radio"
                    name="folder"
                    value={path}
                    checked={selectedFolder === path}
                    onChange={(e) => setSelectedFolder(e.target.value)}
                    className="mr-2"
                  />
                  <span className="flex items-center">
                    📁 {folder.name}
                    {path === '/library' && (
                      <span className="ml-1 text-xs text-ink-light">(root)</span>
                    )}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="space-y-2">
            <div className="text-sm font-medium text-ink mb-2">Selected: <span className="font-mono text-ink">{selectedFolder}</span></div>
            
            <div className="flex gap-2">
              <button
                onClick={() => {
                  // Create new folder at current path
                  const folderName = prompt(`Create new folder in: ${selectedFolder}`, 'New Folder');
                  if (folderName) {
                    onMoveToFolder(selectedFolder + '/' + folderName);
                    onClose();
                  }
                }}
                className="px-3 py-2 text-sm text-ink-light hover:text-ink border rounded hover:bg-state-hover transition-colors"
              >
                New Folder
              </button>
              
              <button
                onClick={handleMoveClick}
                className="px-3 py-2 text-sm font-medium text-white bg-ink border rounded hover:bg-ink-light transition-colors"
              >
                Move to Folder
              </button>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 mt-4">
          <button
            onClick={onClose}
            className="px-3 py-2 text-sm font-medium text-ink-light hover:text-ink border rounded hover:bg-state-hover transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
