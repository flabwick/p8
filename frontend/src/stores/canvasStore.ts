/**
 * Canvas + Card Zustand store with Supabase persistence.
 *
 * Manages:
 * - Current canvas, card list, active card
 * - Per-card blocks, draft buffer, version timeline, undo stack
 * - All CRUD operations with optimistic updates + background sync
 */

import { create } from 'zustand';
import type { CanvasRow, CardRow, BlockRow, VersionRow, DraftRow, BlockState } from '@/types/database';
import * as db from '@/lib/supabase';

/* ── Autosave configuration ───────────────────────────────────── */

const AUTOSAVE_DEBOUNCE_MS = 1000; // 1 second debounce for autosave
const MAX_AUTOSAVE_RETRIES = 3;

type AutosaveTimer = NodeJS.Timeout | null;
type SubscriptionCleanup = (() => void) | null;

/* ── Per-card sub-state ─────────────────────────────────────── */

const MAX_UNDO_DEPTH = 50;

interface CardSubState {
  blocks: BlockRow[];
  versions: VersionRow[];
  currentVersionIndex: number; // 0-based index into versions[]
  undoStack: BlockRow[][];     // Previous draft snapshots (max 50)
  redoStack: BlockRow[][];     // Snapshots for redoing (cleared on edit)
  draftSaved: boolean;         // True when draft matches DB
  loading: boolean;
  error: string | null;        // Error state per card
  
  // Autosave state
  autosaveTimer: AutosaveTimer;
  subscriptionCleanup: SubscriptionCleanup;
  isAutosaving: boolean;       // True when autosave is in progress
  autosaveError: string | null; // Autosave-specific errors
}

function emptyCardSubState(): CardSubState {
  return {
    blocks: [],
    versions: [],
    currentVersionIndex: 0,
    undoStack: [],
    redoStack: [],
    draftSaved: true,
    loading: false,
    error: null,
    autosaveTimer: null,
    subscriptionCleanup: null,
    isAutosaving: false,
    autosaveError: null,
  };
}

/* ── Store state ────────────────────────────────────────────── */

interface CanvasStore {
  // Canvas
  canvas: CanvasRow | null;
  canvasLoading: boolean;

  // Cards (ordered by position)
  cards: CardRow[];
  cardsLoading: boolean;

  // Active card
  activeCardId: string | null;

  // Per-card data (keyed by card ID)
  cardData: Record<string, CardSubState>;

  // ── Canvas actions ─────────────────────────────────────────
  loadCanvas: (canvasId: string) => Promise<void>;
  createCanvas: (title: string) => Promise<CanvasRow>;
  deleteCanvas: (canvasId: string) => Promise<void>;

  // ── Card actions ───────────────────────────────────────────
  loadCards: (canvasId: string) => Promise<void>;
  createCard: (canvasId: string, options?: { role?: string; model?: string }) => Promise<CardRow>;
  insertCard: (canvasId: string, position: number, options?: { role?: string; model?: string }) => Promise<CardRow>;
  deleteCard: (cardId: string) => Promise<void>;
  reorderCards: (canvasId: string, orderedIds: string[]) => Promise<void>;
  updateCard: (cardId: string, updates: { 
    role?: string | null; 
    model?: string | null;
    context_selection?: Record<string, unknown> | null;
  }) => Promise<void>;
  setActiveCard: (cardId: string | null) => Promise<void>;
  loadCardData: (cardId: string) => Promise<void>;

  // ── Block actions ──────────────────────────────────────────
  loadBlocks: (cardId: string) => Promise<void>;
  addBlock: (cardId: string, type: string, payload: Record<string, unknown>, position?: number) => Promise<BlockRow>;
  updateBlock: (blockId: string, updates: { payload?: Record<string, unknown>; state?: Partial<BlockState> }) => Promise<void>;
  toggleBlockState: (blockId: string, cardId: string, key: keyof BlockState) => Promise<void>;
  deleteBlock: (blockId: string, cardId: string) => Promise<void>;
  reorderBlocks: (cardId: string, orderedIds: string[]) => Promise<void>;

  /**
   * Move a block from one card to another at a specific position.
   */
  moveBlock: (blockId: string, fromCardId: string, toCardId: string, toIndex: number) => Promise<void>;

  // ── Draft / Version / Undo actions ─────────────────────────
  loadDraft: (cardId: string) => Promise<void>;
  saveDraftToDb: (cardId: string) => Promise<void>;
  pushUndo: (cardId: string) => void;
  undo: (cardId: string) => void;
  redo: (cardId: string) => void;
  createVersion: (cardId: string) => Promise<void>;
  navigateVersion: (cardId: string, direction: -1 | 1) => Promise<void>;
  clearUndoStack: (cardId: string) => void;

  // ── Autosave actions ────────────────────────────────────────
  enableAutosave: (cardId: string) => void;
  disableAutosave: (cardId: string) => void;
  triggerAutosave: (cardId: string) => Promise<void>;
  
  // ── Helpers ────────────────────────────────────────────────
  getCardBlocks: (cardId: string) => BlockRow[];
  getCardVersions: (cardId: string) => VersionRow[];
  getVersionInfo: (cardId: string) => {
    totalVersions: number;
    currentVersion: number; // 1-based for display
    isOffLatest: boolean;
    canGoBack: boolean;
    canGoForward: boolean;
  };
}

/* ── Store implementation ───────────────────────────────────── */

export const useCanvasStore = create<CanvasStore>((set, get) => ({
  canvas: null,
  canvasLoading: false,
  cards: [],
  cardsLoading: false,
  activeCardId: null,
  cardData: {},

  // ── Canvas ─────────────────────────────────────────────────

  async loadCanvas(canvasId: string) {
    set({ canvasLoading: true });
    try {
      const canvas = await db.getCanvas(canvasId);
      set({ canvas, canvasLoading: false });
      await get().loadCards(canvasId);
    } catch (err) {
      console.error('loadCanvas error:', err);
      set({ canvasLoading: false });
      throw err;
    }
  },

  async createCanvas(title: string) {
    const canvas = await db.createCanvas(title);
    set({ canvas, cards: [], cardData: {}, activeCardId: null });
    return canvas;
  },

  async deleteCanvas(canvasId: string) {
    await db.deleteCanvas(canvasId);
    await db.deleteFile(canvasId); // Also delete the file record
    if (get().canvas?.id === canvasId) {
      set({ canvas: null, cards: [], cardData: {}, activeCardId: null });
    }
  },

  // ── Cards ──────────────────────────────────────────────────

  async loadCards(canvasId: string) {
    set({ cardsLoading: true });
    try {
      const cards = await db.getCards(canvasId);
      set({ cards, cardsLoading: false });
      
      // Auto-activate the first card if no card is currently active
      const currentActiveCardId = get().activeCardId;
      if (!currentActiveCardId && cards.length > 0) {
        await get().setActiveCard(cards[0].id);
      }
    } catch (err) {
      console.error('loadCards error:', err);
      set({ cardsLoading: false });
      throw err;
    }
  },

  async createCard(canvasId: string, options?) {
    const cards = get().cards;
    const position = cards.length; // Append at end
    const card = await db.createCard(canvasId, position, options);

    set((state) => ({
      cards: [...state.cards, card].sort((a, b) => a.position - b.position),
      cardData: { ...state.cardData, [card.id]: emptyCardSubState() },
    }));

    return card;
  },

  async insertCard(canvasId: string, position: number, options?) {
    const cards = get().cards;
    
    // Ensure position is within valid range
    const insertPosition = Math.max(0, Math.min(position, cards.length));
    
    // Create card at specified position
    const card = await db.createCard(canvasId, insertPosition, options);

    // Update local state optimistically
    set((state) => {
      const newCards = [...state.cards];
      newCards.splice(insertPosition, 0, card);
      
      // Update positions of cards that come after the inserted card
      const updatedCards = newCards.map((c, index) => ({
        ...c,
        position: index
      }));

      return {
        cards: updatedCards,
        cardData: { ...state.cardData, [card.id]: emptyCardSubState() },
      };
    });

    return card;
  },

  async deleteCard(cardId: string) {
    // Disable autosave before deleting
    get().disableAutosave(cardId);
    
    await db.deleteCard(cardId);

    set((state) => {
      const { [cardId]: _, ...restCardData } = state.cardData;
      return {
        cards: state.cards.filter((c) => c.id !== cardId),
        cardData: restCardData,
        activeCardId: state.activeCardId === cardId ? null : state.activeCardId,
      };
    });
  },

  async reorderCards(canvasId: string, orderedIds: string[]) {
    const reordered = await db.reorderCards(canvasId, orderedIds);

    set((state) => ({
      cards: reordered.sort((a, b) => a.position - b.position),
    }));
  },

  async updateCard(cardId, updates) {
    const previousCards = get().cards;
    // Optimistic update
    set((state) => ({
      cards: state.cards.map((c) => (c.id === cardId ? { ...c, ...updates } as CardRow : c)),
    }));

    try {
      await db.updateCard(cardId, updates);
    } catch (err) {
      // Rollback
      set({ cards: previousCards });
      throw err;
    }
  },

  async setActiveCard(cardId: string | null) {
    const previousCardId = get().activeCardId;
    
    
    // Disable autosave for previous card
    if (previousCardId && previousCardId !== cardId) {
      get().disableAutosave(previousCardId);
    }
    
    set({ activeCardId: cardId });
    if (cardId) {
      await get().loadCardData(cardId);
    }
  },

  async loadCardData(cardId: string) {
    const cardSubState = get().cardData[cardId] ?? emptyCardSubState();
    
    // Clear any existing autosave timer and subscription
    if (cardSubState.autosaveTimer) {
      clearTimeout(cardSubState.autosaveTimer);
    }
    if (cardSubState.subscriptionCleanup) {
      cardSubState.subscriptionCleanup();
    }
    
    set((state) => ({
      cardData: {
        ...state.cardData,
        [cardId]: { ...cardSubState, loading: true, error: null },
      },
    }));

    try {
      // Load blocks, versions, and draft in parallel
      const [blocks, versions, draft] = await Promise.all([
        db.getBlocks(cardId),
        db.getVersions(cardId),
        db.getDraft(cardId),
      ]);


      const draftBlocks = draft ? parseBlocksFromJson(draft.blocks) : blocks;
      

      set((state) => {
        return {
          cardData: {
            ...state.cardData,
            [cardId]: {
              ...emptyCardSubState(),
              blocks: draftBlocks,
              versions: versions.sort((a, b) => a.version_index - b.version_index),
              currentVersionIndex: versions.length - 1, // Default to latest version
              loading: false,
              draftSaved: true,
            },
          },
        };
      });
      
      // Enable autosave and real-time subscriptions after loading
      get().enableAutosave(cardId);
    } catch (err) {
      set((state) => {
        const existing = state.cardData[cardId] ?? emptyCardSubState();
        return {
          cardData: {
            ...state.cardData,
            [cardId]: { ...existing, loading: false, error: (err as Error).message },
          },
        };
      });
    }
  },

  // ── Blocks ─────────────────────────────────────────────────

  async loadBlocks(cardId: string) {
    // This is now mostly handled by loadCardData, but kept for targeted refreshes
    set((state) => ({
      cardData: {
        ...state.cardData,
        [cardId]: { ...(state.cardData[cardId] ?? emptyCardSubState()), loading: true },
      },
    }));

    try {
      const blocks = await db.getBlocks(cardId);
      set((state) => {
        const existing = state.cardData[cardId] ?? emptyCardSubState();
        return {
          cardData: {
            ...state.cardData,
            [cardId]: { ...existing, blocks, loading: false },
          },
        };
      });
    } catch (err) {
      set((state) => {
        const existing = state.cardData[cardId] ?? emptyCardSubState();
        return {
          cardData: {
            ...state.cardData,
            [cardId]: { ...existing, loading: false, error: (err as Error).message },
          },
        };
      });
      throw err;
    }
  },

  async addBlock(cardId: string, type: string, payload: Record<string, unknown>, position?) {
    const existingData = get().cardData[cardId] ?? emptyCardSubState();
    const blocks = existingData.blocks;
    const insertPosition = position ?? blocks.length;

    try {
      const block = await db.createBlock(cardId, {
        type,
        position: insertPosition,
        payload,
      });

      set((state) => {
        const existing = state.cardData[cardId] ?? emptyCardSubState();
        return {
          cardData: {
            ...state.cardData,
            [cardId]: {
              ...existing,
              blocks: [...existing.blocks, block].sort((a, b) => a.position - b.position),
              draftSaved: false,
              redoStack: [], // Clear redo on new action
            },
          },
        };
      });
      
      // Trigger autosave after adding block
      get().triggerAutosave(cardId);

      return block;
    } catch (err) {
      throw err;
    }
  },

  async updateBlock(blockId: string, updates) {
    const cardData = Object.values(get().cardData).find(d => d.blocks.some(b => b.id === blockId));
    if (!cardData) return;
    
    const cardId = cardData.blocks.find(b => b.id === blockId)!.card_id;
    const previousBlocks = cardData.blocks;

    // Optimistic update
    set((state) => {
      const existing = state.cardData[cardId];
      return {
        cardData: {
          ...state.cardData,
          [cardId]: {
            ...existing,
            blocks: existing.blocks.map((b) => 
              b.id === blockId 
                ? { ...b, ...updates, state: { ...b.state, ...updates.state } } as BlockRow 
                : b
            ),
            draftSaved: false,
          },
        },
      };
    });

    try {
      await db.updateBlock(blockId, updates);
      // Trigger autosave after successful block update
      get().triggerAutosave(cardId);
    } catch (err) {
      // Rollback
      set((state) => {
        const existing = state.cardData[cardId];
        return {
          cardData: {
            ...state.cardData,
            [cardId]: { ...existing, blocks: previousBlocks },
          },
        };
      });
      throw err;
    }
  },

  async toggleBlockState(blockId: string, cardId: string, key: keyof BlockState) {
    const cardData = get().cardData[cardId];
    if (!cardData) return;

    const block = cardData.blocks.find(b => b.id === blockId);
    if (!block) return;

    const newState = { ...block.state, [key]: !block.state[key] };
    await get().updateBlock(blockId, { state: newState });
  },

  async deleteBlock(blockId: string, cardId: string) {
    await db.deleteBlock(blockId);

    set((state) => {
      const existing = state.cardData[cardId] ?? emptyCardSubState();
      return {
        cardData: {
          ...state.cardData,
          [cardId]: {
            ...existing,
            blocks: existing.blocks.filter((b) => b.id !== blockId),
            draftSaved: false,
          },
        },
      };
    });
    
    // Trigger autosave after deleting block
    get().triggerAutosave(cardId);
  },

  async reorderBlocks(cardId: string, orderedIds: string[]) {
    const reordered = await db.reorderBlocksInCard(cardId, orderedIds);

    set((state) => {
      const existing = state.cardData[cardId] ?? emptyCardSubState();
      return {
        cardData: {
          ...state.cardData,
          [cardId]: {
            ...existing,
            blocks: reordered.sort((a, b) => a.position - b.position),
            draftSaved: false,
          },
        },
      };
    });
    
    // Trigger autosave after reordering blocks
    get().triggerAutosave(cardId);
  },

  async moveBlock(blockId: string, fromCardId: string, toCardId: string, toIndex: number) {
    // Find the block
    const fromBlocks = get().cardData[fromCardId]?.blocks ?? [];
    const block = fromBlocks.find((b) => b.id === blockId);
    if (!block) return;

    // Delete from source card
    await db.deleteBlock(blockId);

    // Recreate in target card at new position
    const newBlock = await db.createBlock(toCardId, {
      type: block.type,
      position: toIndex,
      payload: block.payload,
      state: block.state,
    });

    set((state) => {
      const fromExisting = state.cardData[fromCardId] ?? emptyCardSubState();
      const toExisting = state.cardData[toCardId] ?? emptyCardSubState();

      return {
        cardData: {
          ...state.cardData,
          [fromCardId]: {
            ...fromExisting,
            blocks: fromExisting.blocks.filter((b) => b.id !== blockId),
            draftSaved: false,
          },
          [toCardId]: {
            ...toExisting,
            blocks: [...toExisting.blocks, newBlock].sort((a, b) => a.position - b.position),
            draftSaved: false,
          },
        },
      };
    });
    
    // Trigger autosave for both cards
    get().triggerAutosave(fromCardId);
    get().triggerAutosave(toCardId);
  },

  // ── Draft / Version / Undo ─────────────────────────────────

  async loadDraft(cardId: string) {
    const draft = await db.getDraft(cardId);

    if (draft) {
      // Parse blocks from JSONB draft
      const draftBlocks = parseBlocksFromJson(draft.blocks);
      // Save draft blocks as the current working blocks for this card
      set((state) => {
        const existing = state.cardData[cardId] ?? emptyCardSubState();
        return {
          cardData: {
            ...state.cardData,
            [cardId]: { ...existing, blocks: draftBlocks, draftSaved: true },
          },
        };
      });
    }
  },

  async saveDraftToDb(cardId: string) {
    const blocks = get().cardData[cardId]?.blocks ?? [];
    
    
    set((state) => {
      const existing = state.cardData[cardId] ?? emptyCardSubState();
      return {
        cardData: {
          ...state.cardData,
          [cardId]: { ...existing, isAutosaving: true, autosaveError: null },
        },
      };
    });
    
    try {
      const result = await db.saveDraft(cardId, blocks as unknown as Record<string, unknown>[]);

      set((state) => {
        const existing = state.cardData[cardId] ?? emptyCardSubState();
        return {
          cardData: {
            ...state.cardData,
            [cardId]: { ...existing, draftSaved: true, isAutosaving: false },
          },
        };
      });
    } catch (err) {
      console.error('saveDraftToDb error:', err);
      set((state) => {
        const existing = state.cardData[cardId] ?? emptyCardSubState();
        return {
          cardData: {
            ...state.cardData,
            [cardId]: { ...existing, isAutosaving: false, autosaveError: (err as Error).message },
          },
        };
      });
      throw err;
    }
  },

  pushUndo(cardId: string) {
    set((state) => {
      const existing = state.cardData[cardId] ?? emptyCardSubState();
      const newUndoStack = [...existing.undoStack, existing.blocks];
      // Cap at MAX_UNDO_DEPTH
      if (newUndoStack.length > MAX_UNDO_DEPTH) {
        newUndoStack.shift();
      }
      return {
        cardData: {
          ...state.cardData,
          [cardId]: { 
            ...existing, 
            undoStack: newUndoStack,
            redoStack: [], // Clear redo on any new action that pushes to undo
          },
        },
      };
    });
  },

  undo(cardId: string) {
    set((state) => {
      const existing = state.cardData[cardId] ?? emptyCardSubState();
      if (existing.undoStack.length === 0) return state;

      const newUndoStack = [...existing.undoStack];
      const previousBlocks = newUndoStack.pop()!;
      const newRedoStack = [...existing.redoStack, existing.blocks];

      return {
        cardData: {
          ...state.cardData,
          [cardId]: {
            ...existing,
            blocks: previousBlocks,
            undoStack: newUndoStack,
            redoStack: newRedoStack,
            draftSaved: false,
          },
        },
      };
    });
  },

  redo(cardId: string) {
    set((state) => {
      const existing = state.cardData[cardId] ?? emptyCardSubState();
      if (existing.redoStack.length === 0) return state;

      const newRedoStack = [...existing.redoStack];
      const nextBlocks = newRedoStack.pop()!;
      const newUndoStack = [...existing.undoStack, existing.blocks];

      return {
        cardData: {
          ...state.cardData,
          [cardId]: {
            ...existing,
            blocks: nextBlocks,
            undoStack: newUndoStack,
            redoStack: newRedoStack,
            draftSaved: false,
          },
        },
      };
    });
  },

  async createVersion(cardId: string) {
    const cardData = get().cardData[cardId];
    if (!cardData) return;

    const blocks = cardData.blocks;
    const newVersionIndex = cardData.versions.length; // Append at end

    // Save to DB
    const version = await db.createVersion(
      cardId,
      newVersionIndex,
      blocks as unknown as Record<string, unknown>[]
    );

    set((state) => {
      const existing = state.cardData[cardId] ?? emptyCardSubState();
      return {
        cardData: {
          ...state.cardData,
          [cardId]: {
            ...existing,
            versions: [...existing.versions, version].sort((a, b) => a.version_index - b.version_index),
            currentVersionIndex: newVersionIndex,
            undoStack: [], 
            redoStack: [],
            draftSaved: true,
          },
        },
      };
    });
  },

  async navigateVersion(cardId: string, direction: -1 | 1) {
    const cardData = get().cardData[cardId];
    if (!cardData) return;

    const targetIndex = cardData.currentVersionIndex + direction;
    if (targetIndex < 0 || targetIndex >= cardData.versions.length) return;

    // 1. Persist current draft to DB so it's not lost
    const currentBlocks = cardData.blocks;
    await db.saveDraft(cardId, currentBlocks as unknown as Record<string, unknown>[]);

    // 2. Load target version's blocks
    const targetVersion = cardData.versions[targetIndex];
    const targetBlocks = parseBlocksFromJson(targetVersion.blocks);

    // 3. Update working blocks in DB (the draft) to match target version
    await db.saveDraft(cardId, targetBlocks as unknown as Record<string, unknown>[]);

    set((state) => {
      const existing = state.cardData[cardId] ?? emptyCardSubState();
      return {
        cardData: {
          ...state.cardData,
          [cardId]: {
            ...existing,
            blocks: targetBlocks,
            currentVersionIndex: targetIndex,
            undoStack: [], 
            redoStack: [],
            draftSaved: true,
          },
        },
      };
    });
  },

  clearUndoStack(cardId: string) {
    set((state) => {
      const existing = state.cardData[cardId] ?? emptyCardSubState();
      return {
        cardData: {
          ...state.cardData,
          [cardId]: { ...existing, undoStack: [] },
        },
      };
    });
  },

  // ── Helpers ────────────────────────────────────────────────

  getCardBlocks(cardId: string) {
    return get().cardData[cardId]?.blocks ?? [];
  },

  getCardVersions(cardId: string) {
    return get().cardData[cardId]?.versions ?? [];
  },

  // ── Autosave implementation ───────────────────────────────────

  enableAutosave(cardId: string) {
    // Clear any existing timer and subscription
    const existing = get().cardData[cardId];
    if (existing?.autosaveTimer) {
      clearTimeout(existing.autosaveTimer);
    }
    if (existing?.subscriptionCleanup) {
      existing.subscriptionCleanup();
    }

    // Skip WebSocket subscriptions in development to prevent console errors
    if (process.env.NODE_ENV === 'development') {
            
      // Store a no-op cleanup function
      set((state) => {
        const existing = state.cardData[cardId] ?? emptyCardSubState();
        return {
          cardData: {
            ...state.cardData,
            [cardId]: {
              ...existing,
              subscriptionCleanup: () => {
                              },
            },
          },
        };
      });
      return;
    }

    // Set up real-time subscription for blocks (production only)
    const blockSubscription = db.subscribeToCardBlocks(cardId, (payload) => {
      const state = get();
      const cardData = state.cardData[cardId];
      if (!cardData) return;

      let updatedBlocks = [...cardData.blocks];
      
      switch (payload.eventType) {
        case 'INSERT':
          if (payload.new) {
            updatedBlocks.push(payload.new);
          }
          break;
        case 'UPDATE':
          if (payload.new) {
            updatedBlocks = updatedBlocks.map(b => 
              b.id === payload.new!.id ? payload.new! : b
            );
          }
          break;
        case 'DELETE':
          if (payload.old) {
            updatedBlocks = updatedBlocks.filter(b => b.id !== payload.old!.id);
          }
          break;
      }

      // Sort by position and update state
      updatedBlocks.sort((a, b) => a.position - b.position);
      
      set((prevState) => ({
        cardData: {
          ...prevState.cardData,
          [cardId]: {
            ...prevState.cardData[cardId]!,
            blocks: updatedBlocks,
          },
        },
      }));
    });

    // Set up real-time subscription for drafts (production only)
    const draftSubscription = db.subscribeToCardDraft(cardId, (draft) => {
      if (draft) {
        const draftBlocks = parseBlocksFromJson(draft.blocks);
        set((prevState) => ({
          cardData: {
            ...prevState.cardData,
            [cardId]: {
              ...prevState.cardData[cardId]!,
              blocks: draftBlocks,
              draftSaved: true,
            },
          },
        }));
      }
    });

    // Store subscription cleanup function
    set((state) => {
      const existing = state.cardData[cardId] ?? emptyCardSubState();
      return {
        cardData: {
          ...state.cardData,
          [cardId]: {
            ...existing,
            subscriptionCleanup: () => {
              blockSubscription();
              draftSubscription();
            },
          },
        },
      };
    });
  },

  disableAutosave(cardId: string) {
    const existing = get().cardData[cardId];
    if (existing?.autosaveTimer) {
      clearTimeout(existing.autosaveTimer);
    }
    if (existing?.subscriptionCleanup) {
      existing.subscriptionCleanup();
    }

    set((state) => {
      const existing = state.cardData[cardId] ?? emptyCardSubState();
      return {
        cardData: {
          ...state.cardData,
          [cardId]: {
            ...existing,
            autosaveTimer: null,
            subscriptionCleanup: null,
          },
        },
      };
    });
  },

  async triggerAutosave(cardId: string) {
    const existing = get().cardData[cardId];
    if (!existing) return;

    // Clear existing timer
    if (existing.autosaveTimer) {
      clearTimeout(existing.autosaveTimer);
    }

    // Set new debounced timer
    const timer = setTimeout(async () => {
      try {
        await get().saveDraftToDb(cardId);
      } catch (err) {
        console.error('Autosave failed:', err);
        // Optionally implement retry logic here
      }
    }, AUTOSAVE_DEBOUNCE_MS);

    set((state) => {
      const existing = state.cardData[cardId] ?? emptyCardSubState();
      return {
        cardData: {
          ...state.cardData,
          [cardId]: {
            ...existing,
            autosaveTimer: timer,
          },
        },
      };
    });
  },

  getVersionInfo(cardId: string) {
    const cardData = get().cardData[cardId];
    if (!cardData) {
      return { totalVersions: 0, currentVersion: 0, isOffLatest: false, canGoBack: false, canGoForward: false };
    }

    const totalVersions = cardData.versions.length;
    const currentVersion = cardData.currentVersionIndex + 1; // 1-based for display
    const isOffLatest = cardData.currentVersionIndex < totalVersions - 1;
    const canGoBack = cardData.currentVersionIndex > 0;
    const canGoForward = cardData.currentVersionIndex < totalVersions - 1;

    return { totalVersions, currentVersion, isOffLatest, canGoBack, canGoForward };
  },
}));

/* ── Utility functions ──────────────────────────────────────── */

/**
 * Parse a JSONB blocks array from the database into typed BlockRow[].
 * The DB stores blocks as JsonValue[], which we need to cast back to BlockRow.
 */
function parseBlocksFromJson(blocks: unknown[]): BlockRow[] {
  
  if (!Array.isArray(blocks)) {
    console.warn('parseBlocksFromJson: blocks is not an array:', blocks);
    return [];
  }
  
  const parsed = blocks.map((b) => {
    const obj = b as Record<string, unknown>;
    return {
      id: obj.id as string,
      user_id: (obj.user_id as string) || '',
      card_id: (obj.card_id as string) || '',
      type: obj.type as string,
      position: obj.position as number,
      payload: (obj.payload ?? {}) as BlockRow['payload'],
      state: (obj.state ?? { locked: false, hidden: false, folded: false }) as BlockState,
      created_at: (obj.created_at as string) || '',
      updated_at: (obj.updated_at as string) || '',
    };
  });
  
  return parsed;
}
