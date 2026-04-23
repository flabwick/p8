/**
 * UI store — sidebar, modals, reorder, loading toasts.
 * Pure client state — no Supabase persistence.
 */

import { create } from 'zustand';
import { ReorderScope, ReorderItem } from './reorderStore';

interface ToastMessage {
  id: string;
  text: string;
  type: 'info' | 'error' | 'success';
}

interface ModalState {
  type: 'confirm-refresh' | 'chained-refresh' | 'delete-card' | 'delete-block' | null;
  title: string;
  message: string;
  onConfirm: () => void;
  confirmLabel?: string;
}

interface UIStore {
  // Sidebar
  sidebarOpen: boolean;
  sidebarActiveTab: 'shelf' | 'library' | 'roles';
  sidebarCollapsed: boolean;

  // Reorder
  reorderScope: ReorderScope;
  reorderSource: ReorderItem | null;

  // Toasts
  toasts: ToastMessage[];

  // Modal
  modal: ModalState | null;

  // Actions
  toggleSidebar: () => void;
  setSidebarTab: (tab: 'shelf' | 'library' | 'roles') => void;
  toggleSidebarCollapsed: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;

  startReorder: (item: ReorderItem, scope: ReorderScope) => void;
  cancelReorder: () => void;
  completeReorder: () => void;

  addToast: (text: string, type?: 'info' | 'error' | 'success') => void;
  removeToast: (id: string) => void;

  openModal: (modal: ModalState) => void;
  closeModal: () => void;
}

export const useUIStore = create<UIStore>((set) => ({
  sidebarOpen: false,
  sidebarActiveTab: 'shelf',
  sidebarCollapsed: false,

  reorderScope: null,
  reorderSource: null,

  toasts: [],

  modal: null,

  toggleSidebar() {
    set((state) => ({ sidebarOpen: !state.sidebarOpen }));
  },

  setSidebarTab(tab) {
    set({ sidebarActiveTab: tab });
  },

  toggleSidebarCollapsed() {
    set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed }));
  },

  setSidebarCollapsed(collapsed) {
    set({ sidebarCollapsed: collapsed });
  },

  startReorder(item, scope) {
    set({ reorderScope: scope, reorderSource: item });
  },

  cancelReorder() {
    set({ reorderScope: null, reorderSource: null });
  },

  completeReorder() {
    set({ reorderScope: null, reorderSource: null });
  },

  addToast(text, type = 'info') {
    const id = Date.now().toString();
    set((state) => ({ toasts: [...state.toasts, { id, text, type }] }));

    // Auto-dismiss after 4s
    setTimeout(() => {
      set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
    }, 4000);
  },

  removeToast(id) {
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
  },

  openModal(modal) {
    set({ modal });
  },

  closeModal() {
    set({ modal: null });
  },
}));
