/**
 * Role store — reusable prompt instructions with Supabase persistence.
 */

import { create } from 'zustand';
import type { RoleRow } from '@/types/database';
import * as db from '@/lib/supabase';

interface RoleStore {
  roles: RoleRow[];
  loading: boolean;

  // Actions
  loadRoles: () => Promise<void>;
  createRole: (name: string, content: string) => Promise<RoleRow>;
  updateRole: (id: string, updates: { name?: string; content?: string }) => Promise<void>;
  deleteRole: (id: string) => Promise<void>;
  reorderRoles: (orderedIds: string[]) => Promise<void>;
}

export const useRoleStore = create<RoleStore>((set, get) => ({
  roles: [],
  loading: false,

  async loadRoles() {
    set({ loading: true });
    try {
      const roles = await db.getRoles();
      set({ roles, loading: false });
    } catch {
      set({ loading: false });
    }
  },

  async createRole(name, content) {
    const role = await db.createRole(name, content);
    set((state) => ({ roles: [...state.roles, role].sort((a, b) => a.position - b.position) }));
    return role;
  },

  async updateRole(id, updates) {
    const updated = await db.updateRole(id, updates);
    set((state) => ({
      roles: state.roles.map((r) => (r.id === id ? updated : r)),
    }));
  },

  async deleteRole(id) {
    await db.deleteRole(id);
    set((state) => ({ roles: state.roles.filter((r) => r.id !== id) }));
  },

  async reorderRoles(orderedIds) {
    // Update positions in DB
    for (let i = 0; i < orderedIds.length; i++) {
      await db.updateRole(orderedIds[i], { position: i });
    }

    // Reorder locally
    set((state) => {
      const ordered = orderedIds.map((id) => state.roles.find((r) => r.id === id)!).filter(Boolean);
      return { roles: ordered };
    });
  },
}));
