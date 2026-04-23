'use client';

import React, { useMemo, useEffect, useCallback, useState } from 'react';
import Card, { type CardState } from '@/ui/tier3/Card';
import { useCanvasStore } from '@/stores/canvasStore';
import { useRoleStore } from '@/stores/roleStore';
import { useReorderStore } from '@/stores/reorderStore';
import { useFileStore } from '@/stores/fileStore';
import BlockRenderer from '@/features/blocks/renderer';
import { BLOCK_REGISTRY } from '@/features/blocks/registry';
import { calculateBlockDropZones } from '@/lib/reorderLogic';
import DropZonePlaceholder from '@/ui/tier1/DropZonePlaceholder';
import ReorderTrigger from '@/ui/tier1/ReorderTrigger';
import ReorderStatusBar from '@/ui/tier2/ReorderStatusBar';
import ConfirmDeleteModal from '@/ui/tier1/ConfirmDeleteModal';
import FolderSelectionModal from '@/ui/tier1/FolderSelectionModal';

export interface ConnectedCardProps {
  id: string;
  canvasId: string;
  className?: string;
}

export default function ConnectedCard({
  id,
  canvasId,
  className = '',
}: ConnectedCardProps) {
  // Store state
  const cardRow = useCanvasStore((state) => state.cards.find((c) => c.id === id));
  const cardSubState = useCanvasStore((state) => state.cardData[id]);
  const getVersionInfo = useCanvasStore((state) => state.getVersionInfo);
  const { roles } = useRoleStore();
  const { createFile, shelfFiles } = useFileStore();
  
  const { active, scope, source, cancelReorder, completeReorder } = useReorderStore();

  // Track which blocks are saved to shelf
  const [savedBlocks, setSavedBlocks] = useState<Set<string>>(new Set());

  // Store actions
  const updateCard = useCanvasStore((state) => state.updateCard);
  const deleteCard = useCanvasStore((state) => state.deleteCard);
  const addBlock = useCanvasStore((state) => state.addBlock);
  const updateBlock = useCanvasStore((state) => state.updateBlock);
  const deleteBlock = useCanvasStore((state) => state.deleteBlock);
  const toggleBlockState = useCanvasStore((state) => state.toggleBlockState);
  const undo = useCanvasStore((state) => state.undo);
  const redo = useCanvasStore((state) => state.redo);
  const navigateVersion = useCanvasStore((state) => state.navigateVersion);
  const createVersion = useCanvasStore((state) => state.createVersion);
  const pushUndo = useCanvasStore((state) => state.pushUndo);
  const reorderBlocks = useCanvasStore((state) => state.reorderBlocks);

  // Derived state
  const versionInfo = useMemo(() => getVersionInfo(id), [getVersionInfo, id, cardSubState?.versions, cardSubState?.currentVersionIndex]);
  const blocks = cardSubState?.blocks ?? [];
  const loading = cardSubState?.loading ?? false;

  // Delete confirmation state
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Folder selection modal state
  const [showFolderModal, setShowFolderModal] = useState(false);
  const [selectedBlockForMove, setSelectedBlockForMove] = useState<string | null>(null);

  // Card folding state
  const [cardState, setCardState] = useState<CardState>({ locked: false, hidden: false, folded: false });
  
  // Store block folding states separately from card folding
  const [blockFoldStates, setBlockFoldStates] = useState<Record<string, boolean>>({});

  // Check if card has content
  const hasContent = blocks.length > 0;

  // Get saved filename for a block
  const getSavedFileName = useCallback((blockId: string, block: any) => {
    if (block.type !== 'text' || !block.payload.content) return null;
    
    const textContent = typeof block.payload.content === 'string' 
      ? block.payload.content 
      : JSON.stringify(block.payload.content);
    
    const cleanText = textContent
      .replace(/[^a-zA-Z0-9\s]/g, ' ')
      .trim()
      .substring(0, 50);
    
    const expectedFileName = cleanText.length > 0 
      ? `${cleanText.replace(/\s+/g, '_').toLowerCase()}.txt`
      : `untitled-${blockId.slice(0, 8)}.txt`;
    
    const savedFile = shelfFiles.find(f => f.name === expectedFileName && f.type === 'text');
    return savedFile ? savedFile.name : null;
  }, [shelfFiles]);

  // Check if block is already saved by looking for matching file in shelf
  const checkIfBlockIsSaved = useCallback((blockId: string, block: any) => {
    if (block.type !== 'text' || !block.payload.content) return false;
    
    const textContent = typeof block.payload.content === 'string' 
      ? block.payload.content 
      : JSON.stringify(block.payload.content);
    
    const cleanText = textContent
      .replace(/[^a-zA-Z0-9\s]/g, ' ')
      .trim()
      .substring(0, 50);
    
    const expectedFileName = cleanText.length > 0 
      ? `${cleanText.replace(/\s+/g, '_').toLowerCase()}.txt`
      : `untitled-${blockId.slice(0, 8)}.txt`;
    
    return shelfFiles.some(f => f.name === expectedFileName && f.type === 'text');
  }, [shelfFiles]);

  // Save block to shelf or move to library
  const handleBlockSave = useCallback(async (blockId: string) => {
    const block = blocks.find(b => b.id === blockId);
    if (!block) return;

    const isSaved = savedBlocks.has(blockId);
    
    if (!isSaved) {
      // Open text block content when clicking plus
      try {
        if (block.type === 'text' && block.payload.content) {
          // Extract text content and open in new window
          const textContent = typeof block.payload.content === 'string' 
            ? block.payload.content 
            : JSON.stringify(block.payload.content);
          
          // Create a temporary blob and open in new window
          const blob = new Blob([textContent], { type: 'text/plain' });
          const url = URL.createObjectURL(blob);
          window.open(url, '_blank');
          
          // Clean up the blob URL after a short delay
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        }
      } catch (error) {
        console.error('Failed to open text block:', error);
      }
    } else {
      // Show folder selection modal when tick is clicked
      try {
        const savedFileName = getSavedFileName(blockId, block);
        if (savedFileName) {
          setSelectedBlockForMove(blockId);
          setShowFolderModal(true);
        }
      } catch (error) {
        console.error('Failed to open folder modal:', error);
      }
    }
  }, [blocks, savedBlocks, createFile, shelfFiles, getSavedFileName]);

  // Handle folder selection
  const handleMoveToFolder = useCallback(async (folderPath: string) => {
    if (!selectedBlockForMove) return;
    
    try {
      // Find the file in shelf and move to selected folder
      const savedFileName = getSavedFileName(selectedBlockForMove, blocks.find(b => b.id === selectedBlockForMove));
      if (savedFileName) {
        const shelfFile = shelfFiles.find(f => f.name === savedFileName && f.type === 'text');
        if (shelfFile) {
          await useFileStore.getState().moveFile(shelfFile.id, folderPath);
          setSavedBlocks(prev => {
            const newSet = new Set(prev);
            newSet.delete(selectedBlockForMove);
            return newSet;
          });
          setShowFolderModal(false);
          setSelectedBlockForMove(null);
        }
      }
    } catch (error) {
      console.error('Failed to move file to folder:', error);
    }
  }, [selectedBlockForMove, blocks, shelfFiles, getSavedFileName]);

  // Handle folder modal close
  const handleFolderModalClose = useCallback(() => {
    setShowFolderModal(false);
    setSelectedBlockForMove(null);
  }, []);

  // Initialize block folding states when blocks are loaded
  useEffect(() => {
    const newFoldStates: Record<string, boolean> = {};
    blocks.forEach(block => {
      const currentFoldState = blockFoldStates[block.id];
      const storedFoldState = block.state?.folded ?? false;
      // Use the preserved state if it exists, otherwise use the stored state
      newFoldStates[block.id] = currentFoldState !== undefined ? currentFoldState : storedFoldState;
    });
    setBlockFoldStates(newFoldStates);
  }, [blocks.length]); // Only re-run when blocks array changes

  // Sync saved state with existing shelf files
  useEffect(() => {
    const newSavedBlocks = new Set<string>();
    blocks.forEach(block => {
      if (checkIfBlockIsSaved(block.id, block)) {
        newSavedBlocks.add(block.id);
      }
    });
    setSavedBlocks(newSavedBlocks);
  }, [blocks, shelfFiles, checkIfBlockIsSaved]);

  // Block reordering logic
  const blockDropZones = useMemo(() => {
    if (scope !== 'card' || source?.type !== 'block' || source?.containerId !== id) {
      return [];
    }
    return calculateBlockDropZones(blocks as any, source.id);
  }, [blocks, scope, source, id]);

  const handleBlockDrop = useCallback(async (targetIndex: number) => {
    if (!source || source.type !== 'block') return;
    
    const orderedIds = blocks.map(b => b.id).filter(blockId => blockId !== source.id);
    orderedIds.splice(targetIndex, 0, source.id);
    
    await reorderBlocks(id, orderedIds);
    completeReorder();
  }, [source, blocks, id, reorderBlocks, completeReorder]);

  // Delete handlers
  const handleDeleteClick = useCallback(() => {
    if (hasContent) {
      setShowDeleteModal(true);
    } else {
      // If no content, delete immediately
      handleDeleteConfirm();
    }
  }, [hasContent]);

  const handleDeleteConfirm = useCallback(async () => {
    setIsDeleting(true);
    try {
      await deleteCard(id);
      setShowDeleteModal(false);
    } catch (error) {
      console.error('Failed to delete card:', error);
    } finally {
      setIsDeleting(false);
    }
  }, [deleteCard, id]);

  const handleDeleteCancel = useCallback(() => {
    setShowDeleteModal(false);
  }, []);

  // Handle card state changes and preserve block folding states
  const handleCardStateChange = useCallback((newState: CardState) => {
    const wasFolded = cardState.folded;
    const isNowFolded = newState.folded;
    
    setCardState(newState);
    
    // When card is being unfolded, restore block folding states
    if (wasFolded && !isNowFolded) {
      // Block folding states are preserved in blockFoldStates state
      // The BlockFrame components will automatically sync their folded state
      // through their state prop when the card is unfolded
    }
  }, [cardState.folded]);
  
  // Handle block state changes and preserve folding states
  const handleBlockStateChange = useCallback((blockId: string, newState: any) => {
    // Store the folding state separately
    if (newState.folded !== undefined) {
      setBlockFoldStates(prev => ({
        ...prev,
        [blockId]: newState.folded
      }));
    }
    
    // Update the block in the store
    updateBlock(blockId, { state: newState });
  }, [updateBlock]);

  const roleOptions = useMemo(() => [
    { value: 'system', label: 'System' },
    { value: 'user', label: 'User' },
    { value: 'assistant', label: 'Assistant' },
    ...roles.map(r => ({ value: r.id, label: r.name }))
  ], [roles]);

  // Autosave status
  const isAutosaving = cardSubState?.isAutosaving ?? false;
  const autosaveError = cardSubState?.autosaveError ?? null;
  const draftSaved = cardSubState?.draftSaved ?? true;

  const modelOptions = [
    { value: 'gpt-4o', label: 'GPT-4o' },
    { value: 'gpt-4o-mini', label: 'GPT-4o Mini' },
    { value: 'claude-3-5-sonnet', label: 'Claude 3.5' },
  ];

  if (!cardRow) return null;

  // Autosave status indicator
  const getAutosaveStatus = () => {
    if (autosaveError) {
      return { 
        icon: (
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        ),
        color: 'text-red-500',
        label: 'Save failed'
      };
    }
    if (isAutosaving) {
      return { 
        icon: (
          <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        ),
        color: 'text-blue-500',
        label: 'Saving...'
      };
    }
    if (!draftSaved) {
      return { 
        icon: (
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.314 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
        ),
        color: 'text-orange-500',
        label: 'Unsaved changes'
      };
    }
    return { 
      icon: (
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
        </svg>
      ),
      color: 'text-green-500',
      label: 'Saved'
    };
  };

  const autosaveStatus = getAutosaveStatus();

  // Cleanup autosave when component unmounts
  useEffect(() => {
    return () => {
      // Disable autosave when this card is unmounted
      useCanvasStore.getState().disableAutosave(id);
    };
  }, [id]);

  const isMovingThisCard = active && scope === 'canvas' && source?.id === id;
  const isMovingBlockInThisCard = active && scope === 'card' && source?.containerId === id;

  return (
    <>
      <Card
        id={id}
        state={cardState}
        onStateChange={handleCardStateChange}
        className={className}
        isReorderMoving={isMovingThisCard}
        onDelete={handleDeleteClick}
        reorderTrigger={
          <ReorderTrigger 
            itemId={id}
            containerId={canvasId}
            type="card"
            scope="canvas"
          />
        }
        roleOptions={roleOptions}
        modelOptions={modelOptions}
        subtitle={
          <div className="flex items-center gap-2 text-sm">
            <span className={autosaveStatus.color} title={autosaveStatus.label}>
              {autosaveStatus.icon}
            </span>
            {autosaveError && (
              <button
                onClick={() => useCanvasStore.getState().triggerAutosave(id)}
                className="text-xs px-2 py-1 bg-red-100 text-red-700 rounded hover:bg-red-200 transition-colors"
              >
                Retry
              </button>
            )}
          </div>
        }
        footer={{
        isActionLoading: loading,
        onActionTrigger: () => createVersion(id), // In Phase 5, this will be Refresh (LLM)
        versionState: {
          totalVersions: versionInfo.totalVersions,
          currentVersion: versionInfo.currentVersion,
          isOffLatest: versionInfo.isOffLatest,
          canGoBack: versionInfo.canGoBack,
          canGoForward: versionInfo.canGoForward,
        },
        onVersionBack: () => navigateVersion(id, -1),
        onVersionForward: () => navigateVersion(id, 1),
        onUndo: () => undo(id),
        onRedo: () => redo(id),
        canUndo: (cardSubState?.undoStack.length ?? 0) > 0,
        canRedo: (cardSubState?.redoStack.length ?? 0) > 0,
        roleValue: cardRow.role ?? undefined,
        onRoleChange: (val) => updateCard(id, { role: val }),
        modelValue: cardRow.model ?? undefined,
        onModelChange: (val) => updateCard(id, { model: val }),
        onAdd: (type) => {
          pushUndo(id);
          const blockType = type === 'default' ? 'text' : type;
          const defaults = BLOCK_REGISTRY[blockType as keyof typeof BLOCK_REGISTRY]?.defaults() ?? {};
          addBlock(id, blockType, defaults);
        },
      }}
    >
      <div className="flex flex-col gap-2">
        {isMovingBlockInThisCard ? (
          <>
            {blockDropZones.map((zone, i) => (
              <React.Fragment key={`block-zone-${zone.index}`}>
                <DropZonePlaceholder
                  position={zone}
                  scope="card"
                  onDrop={handleBlockDrop}
                  onCancel={cancelReorder}
                />
                {blocks[zone.index] && (
                  <BlockRenderer
                    key={blocks[zone.index].id}
                    title={getSavedFileName(blocks[zone.index].id, blocks[zone.index]) || undefined}
                    block={{
                      ...blocks[zone.index],
                      state: {
                        ...blocks[zone.index].state,
                        folded: blockFoldStates[blocks[zone.index].id] ?? blocks[zone.index].state?.folded ?? false
                      }
                    } as any}
                    onUpdate={(blockId, payload) => {
                      pushUndo(id);
                      updateBlock(blockId, { payload });
                    }}
                    onDelete={(blockId) => {
                      pushUndo(id);
                      deleteBlock(blockId, id);
                    }}
                    onStateToggle={(blockId, state) => {
                      pushUndo(id);
                      handleBlockStateChange(blockId, state);
                    }}
                    reorderTrigger={
                      <ReorderTrigger 
                        itemId={blocks[zone.index].id}
                        containerId={id}
                        type="block"
                        scope="card"
                      />
                    }
                    onSave={() => handleBlockSave(blocks[zone.index].id)}
                    isSaved={savedBlocks.has(blocks[zone.index].id)}
                    onSavedChange={(saved) => {
                      setSavedBlocks(prev => {
                        const newSet = new Set(prev);
                        if (saved) {
                          newSet.add(blocks[zone.index].id);
                        } else {
                          newSet.delete(blocks[zone.index].id);
                        }
                        return newSet;
                      });
                    }}
                    isMoving={blocks[zone.index].id === source?.id}
                    />
                    )}
                    </React.Fragment>
                    ))}
                    </>
                    ) : (
                    <>
                    {blocks.map((block) => (
                    <BlockRenderer
                    key={block.id}
                    title={getSavedFileName(block.id, block) || undefined}
                    block={{
                      ...block,
                      state: {
                        ...block.state,
                        folded: blockFoldStates[block.id] ?? block.state?.folded ?? false
                      }
                    } as any}
                    onUpdate={(blockId, payload) => {
                    pushUndo(id);
                    updateBlock(blockId, { payload });
                    }}
                    onDelete={(blockId) => {
                      pushUndo(id);
                      deleteBlock(blockId, id);
                    }}
                    onStateToggle={(blockId, state) => {
                      pushUndo(id);
                      handleBlockStateChange(blockId, state);
                    }}
                    reorderTrigger={
                    <ReorderTrigger 
                    itemId={block.id}
                    containerId={id}
                    type="block"
                    scope="card"
                    />
                    }
                    onSave={() => handleBlockSave(block.id)}
                    isSaved={savedBlocks.has(block.id)}
                    onSavedChange={(saved) => {
                      setSavedBlocks(prev => {
                        const newSet = new Set(prev);
                        if (saved) {
                          newSet.add(block.id);
                        } else {
                          newSet.delete(block.id);
                        }
                        return newSet;
                      });
                    }}
                    isMoving={active && source?.id === block.id}
                    />
                    ))}
                    </>
                    )}

      </div>
    </Card>
      
      {/* Delete Confirmation Modal */}
      <ConfirmDeleteModal
        isOpen={showDeleteModal}
        onClose={handleDeleteCancel}
        onConfirm={handleDeleteConfirm}
        title="Delete Card"
        message={hasContent 
          ? "Are you sure you want to delete this card? This action cannot be undone and will remove all block content within the card."
          : "Are you sure you want to delete this empty card?"
        }
        confirmText="Delete Card"
        cancelText="Cancel"
        isLoading={isDeleting}
      />

      {/* Folder Selection Modal */}
      <FolderSelectionModal
        isOpen={showFolderModal}
        onClose={handleFolderModalClose}
        onMoveToFolder={handleMoveToFolder}
        currentFileName={selectedBlockForMove ? getSavedFileName(selectedBlockForMove, blocks.find(b => b.id === selectedBlockForMove)) || undefined : undefined}
      />
    </>
  );
}
