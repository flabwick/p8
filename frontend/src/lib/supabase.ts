/**
 * Supabase browser client + typed database helper functions.
 *
 * Uses @supabase/ssr's createBrowserClient for cookie-aware auth.
 * Types are applied at the function boundary via clean row interfaces
 * from @/types/database — no manual casting, no generic mismatches.
 *
 * Once the migration is applied, auto-generate types with:
 *   npx supabase gen types typescript --project-id YOUR_ID > src/types/database.ts
 * Then pass the generated Database generic to createBrowserClient<Database>().
 */

import { createBrowserClient } from '@supabase/ssr';
import type {
  BlockRow,
  CanvasRow,
  CardRow,
  DraftRow,
  FileRow,
  RoleRow,
  VersionRow,
} from '@/types/database';

// ── Environment validation ─────────────────────────────────────────────────

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing Supabase environment variables. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local'
  );
}

// ── Client factory ──────────────────────────────────────────────────────────

/**
 * Create a Supabase browser client with cookie-based auth support.
 * Types are applied at the helper function level, not on the client itself,
 * because hand-written types can't satisfy Supabase's internal generic requirements.
 * After auto-generating types, pass the Database generic here.
 */
export function createClient() {
  return createBrowserClient(supabaseUrl!, supabaseAnonKey!);
}

// ── Canvas helpers ──────────────────────────────────────────────────────────

export async function getCanvas(id: string): Promise<CanvasRow> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('canvases')
    .select('*')
    .eq('id', id)
    .single();
  if (error) throw error;
  return data as CanvasRow;
}

export async function listCanvases(): Promise<CanvasRow[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('canvases')
    .select('*')
    .order('updated_at', { ascending: false });
  if (error) throw error;
  return data as CanvasRow[];
}

export async function createCanvas(title: string): Promise<CanvasRow> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('canvases')
    .insert({ title })
    .select()
    .single();
  if (error) throw error;
  return data as CanvasRow;
}

export async function updateCanvas(
  id: string,
  updates: { title?: string }
): Promise<CanvasRow> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('canvases')
    .update(updates)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data as CanvasRow;
}

export async function deleteCanvas(id: string) {
  const supabase = createClient();
  const { error } = await supabase
    .from('canvases')
    .delete()
    .eq('id', id);
  if (error) throw error;
}

// ── Card helpers ────────────────────────────────────────────────────────────

export async function getCards(canvasId: string): Promise<CardRow[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('cards')
    .select('*')
    .eq('canvas_id', canvasId)
    .order('position', { ascending: true });
  if (error) throw error;
  return data as CardRow[];
}

export async function createCard(
  canvasId: string,
  position: number,
  options?: { role?: string; model?: string }
): Promise<CardRow> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('cards')
    .insert({
      canvas_id: canvasId,
      position,
      role: options?.role ?? null,
      model: options?.model ?? null,
    })
    .select()
    .single();
  if (error) throw error;
  return data as CardRow;
}

export async function updateCard(
  id: string,
  updates: {
    position?: number;
    role?: string | null;
    model?: string | null;
    context_selection?: Record<string, unknown> | null;
  }
): Promise<CardRow> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('cards')
    .update(updates)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data as CardRow;
}

export async function deleteCard(id: string) {
  const supabase = createClient();
  const { error } = await supabase
    .from('cards')
    .delete()
    .eq('id', id);
  if (error) throw error;
}

/**
 * Reorder cards within a canvas.
 * `orderedIds` is the full list of card IDs in their new order.
 */
export async function reorderCards(
  canvasId: string,
  orderedIds: string[]
): Promise<CardRow[]> {
  const supabase = createClient();
  const updates = orderedIds.map((id, index) => ({
    id,
    position: index,
  }));

  const { data, error } = await supabase
    .from('cards')
    .upsert(updates)
    .select()
    .order('position', { ascending: true });
  if (error) throw error;
  return data as CardRow[];
}

// ── Block helpers ───────────────────────────────────────────────────────────

export async function getBlocks(cardId: string): Promise<BlockRow[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('blocks')
    .select('*')
    .eq('card_id', cardId)
    .order('position', { ascending: true });
  if (error) throw error;
  return data as BlockRow[];
}

export async function createBlock(
  cardId: string,
  block: {
    type: string;
    position: number;
    payload: Record<string, unknown>;
    state?: Record<string, unknown>;
  }
): Promise<BlockRow> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('blocks')
    .insert({
      card_id: cardId,
      type: block.type,
      position: block.position,
      payload: block.payload,
      state: block.state ?? {
        locked: false,
        hidden: false,
        folded: false,
      },
    })
    .select()
    .single();
  if (error) throw error;
  return data as BlockRow;
}

export async function updateBlock(
  id: string,
  updates: {
    type?: string;
    position?: number;
    payload?: Record<string, unknown>;
    state?: Record<string, unknown>;
  }
): Promise<BlockRow> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('blocks')
    .update(updates)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data as BlockRow;
}

export async function deleteBlock(id: string) {
  const supabase = createClient();
  const { error } = await supabase
    .from('blocks')
    .delete()
    .eq('id', id);
  if (error) throw error;
}

/**
 * Reorder blocks within a card.
 * `orderedIds` is the full list of block IDs in their new order.
 */
export async function reorderBlocksInCard(
  cardId: string,
  orderedIds: string[]
): Promise<BlockRow[]> {
  const supabase = createClient();
  const updates = orderedIds.map((id, index) => ({
    id,
    position: index,
  }));

  const { data, error } = await supabase
    .from('blocks')
    .upsert(updates)
    .select()
    .order('position', { ascending: true });
  if (error) throw error;
  return data as BlockRow[];
}

// ── Version helpers ─────────────────────────────────────────────────────────

export async function getVersions(cardId: string): Promise<VersionRow[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('versions')
    .select('*')
    .eq('card_id', cardId)
    .order('version_index', { ascending: true });
  if (error) throw error;
  return data as VersionRow[];
}

export async function getVersion(
  cardId: string,
  versionIndex: number
): Promise<VersionRow> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('versions')
    .select('*')
    .eq('card_id', cardId)
    .eq('version_index', versionIndex)
    .single();
  if (error) throw error;
  return data as VersionRow;
}

export async function createVersion(
  cardId: string,
  versionIndex: number,
  blocks: Record<string, unknown>[]
): Promise<VersionRow> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('versions')
    .insert({
      card_id: cardId,
      version_index: versionIndex,
      blocks,
    })
    .select()
    .single();
  if (error) throw error;
  return data as VersionRow;
}

/**
 * Delete all versions at or above a given index
 * (used when refresh truncates future versions).
 */
export async function deleteVersionsFrom(cardId: string, fromIndex: number) {
  const supabase = createClient();
  const { error } = await supabase
    .from('versions')
    .delete()
    .eq('card_id', cardId)
    .gte('version_index', fromIndex);
  if (error) throw error;
}

// ── Draft helpers ───────────────────────────────────────────────────────────

export async function getDraft(cardId: string): Promise<DraftRow | null> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('drafts')
    .select('*')
    .eq('card_id', cardId)
    .single();
  if (error && error.code !== 'PGRST116') throw error; // PGRST116 = not found
  return data as DraftRow | null;
}

export async function saveDraft(
  cardId: string,
  blocks: Record<string, unknown>[]
): Promise<DraftRow> {
  const supabase = createClient();
  
  // First try to update existing draft
  const { data: updateData, error: updateError } = await supabase
    .from('drafts')
    .update({
      blocks,
      updated_at: new Date().toISOString()
    })
    .eq('card_id', cardId)
    .select()
    .single();
    
  // If update succeeded, return the data
  if (!updateError && updateData) {
    return updateData as DraftRow;
  }
  
  // If no existing draft, insert new one
  const { data: insertData, error: insertError } = await supabase
    .from('drafts')
    .insert({
      card_id: cardId,
      blocks,
    })
    .select()
    .single();
    
  if (insertError) throw insertError;
  return insertData as DraftRow;
}

export async function deleteDraft(cardId: string) {
  const supabase = createClient();
  const { error } = await supabase
    .from('drafts')
    .delete()
    .eq('card_id', cardId);
  if (error) throw error;
}

// ── File helpers ────────────────────────────────────────────────────────────

export async function getShelfFiles(): Promise<FileRow[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('files')
    .select('*')
    .eq('location', 'shelf')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data as FileRow[];
}

/**
 * Get the entire library as a flat list.
 * Folder tree structure is built client-side.
 */
export async function getLibraryFiles(): Promise<FileRow[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('files')
    .select('*')
    .neq('location', 'shelf')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data as FileRow[];
}

export async function createFile(file: {
  id?: string;
  name: string;
  type: string;
  location?: string;
  content?: string | null;
  storagePath?: string | null;
  mimeType?: string | null;
}): Promise<FileRow> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('files')
    .insert({
      id: file.id,
      name: file.name,
      type: file.type,
      location: file.location ?? 'shelf',
      content: file.content ?? null,
      storage_path: file.storagePath ?? null,
      mime_type: file.mimeType ?? null,
    })
    .select()
    .single();
  if (error) throw error;
  return data as FileRow;
}

export async function updateFile(
  id: string,
  updates: {
    name?: string;
    location?: string;
    content?: string | null;
    mimeType?: string | null;
  }
): Promise<FileRow> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('files')
    .update(updates)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data as FileRow;
}

export async function deleteFile(id: string) {
  const supabase = createClient();
  const { error } = await supabase
    .from('files')
    .delete()
    .eq('id', id);
  if (error) throw error;
}

/**
 * Move multiple files to a new location (shelf or library path).
 */
export async function moveFiles(
  ids: string[],
  newLocation: string
): Promise<FileRow[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('files')
    .update({ location: newLocation })
    .in('id', ids)
    .select();
  if (error) throw error;
  return data as FileRow[];
}

// ── Role helpers ────────────────────────────────────────────────────────────

export async function getRoles(): Promise<RoleRow[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('roles')
    .select('*')
    .order('position', { ascending: true });
  if (error) throw error;
  return data as RoleRow[];
}

export async function createRole(
  name: string,
  content: string,
  position?: number
): Promise<RoleRow> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('roles')
    .insert({ name, content, position: position ?? 0 })
    .select()
    .single();
  if (error) throw error;
  return data as RoleRow;
}

export async function updateRole(
  id: string,
  updates: { name?: string; content?: string; position?: number }
): Promise<RoleRow> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('roles')
    .update(updates)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data as RoleRow;
}

export async function deleteRole(id: string) {
  const supabase = createClient();
  const { error } = await supabase
    .from('roles')
    .delete()
    .eq('id', id);
  if (error) throw error;
}

// ── Storage helpers ─────────────────────────────────────────────────────────

/**
 * Upload a binary file to the "files" storage bucket.
 * Files are stored under `<userId>/<fileName>` to enforce RLS.
 */
export async function uploadFile(
  fileName: string,
  fileBody: File | Blob | ArrayBuffer | FormData
) {
  const supabase = createClient();

  const { data, error } = await supabase.storage
    .from('files')
    .upload(fileName, fileBody, { upsert: false });
  if (error) throw error;
  return data;
}

/**
 * Get a signed URL for a stored file (valid for 1 hour by default).
 */
export async function getFileUrl(path: string, expiresIn = 3600) {
  const supabase = createClient();
  const { data, error } = await supabase.storage
    .from('files')
    .createSignedUrl(path, expiresIn);
  if (error) throw error;
  return data.signedUrl;
}

/**
 * Delete a file from the "files" storage bucket.
 */
export async function deleteStorageFile(path: string) {
  const supabase = createClient();
  const { error } = await supabase.storage
    .from('files')
    .remove([path]);
  if (error) throw error;
}

// ── Real-time subscription helpers ──────────────────────────────────────────

/**
 * Subscribe to changes on a specific card's blocks.
 * Returns an unsubscribe function.
 */
export function subscribeToCardBlocks(
  cardId: string,
  callback: (payload: {
    eventType: 'INSERT' | 'UPDATE' | 'DELETE';
    new: BlockRow | null;
    old: BlockRow | null;
  }) => void
) {
  const supabase = createClient();
  const channel = supabase
    .channel(`blocks:${cardId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'blocks',
        filter: `card_id=eq.${cardId}`,
      },
      (payload) => {
        callback({
          eventType: payload.eventType as 'INSERT' | 'UPDATE' | 'DELETE',
          new: (payload.new ?? null) as BlockRow | null,
          old: (payload.old ?? null) as BlockRow | null,
        });
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

/**
 * Subscribe to changes on a specific card's draft.
 */
export function subscribeToCardDraft(
  cardId: string,
  callback: (draft: DraftRow | null) => void
) {
  const supabase = createClient();
  const channel = supabase
    .channel(`draft:${cardId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'drafts',
        filter: `card_id=eq.${cardId}`,
      },
      (payload) => {
        callback((payload.new ?? null) as DraftRow | null);
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

/**
 * Subscribe to changes on files table.
 * Returns an unsubscribe function.
 */
export function subscribeToFiles(
  callback: (payload: {
    eventType: 'INSERT' | 'UPDATE' | 'DELETE';
    old: FileRow | null;
    new: FileRow | null;
  }) => void
) {
  const supabase = createClient();
  const channel = supabase
    .channel('files:all')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'files',
      },
      (payload) => {
        callback({
          eventType: payload.eventType as 'INSERT' | 'UPDATE' | 'DELETE',
          old: payload.old as FileRow | null,
          new: payload.new as FileRow | null,
        });
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
