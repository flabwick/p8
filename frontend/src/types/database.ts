/**
 * Clean TypeScript interfaces for database rows.
 * These mirror the tables in supabase/migrations/001_initial_schema.sql.
 *
 * HAND-WRITTEN — replace with auto-generated types once the migration is applied:
 *   npx supabase gen types typescript --project-id YOUR_PROJECT_ID > src/types/database.ts
 *
 * After auto-generation, the `Database` generic will flow through the client
 * and these manual interfaces can be removed.
 */

/* ── Shared building blocks ──────────────────────────────────── */

export type JsonValue =
  | string
  | number
  | boolean
  | null
  | { [key: string]: JsonValue | undefined }
  | JsonValue[];

export type BlockState = {
  locked: boolean;
  hidden: boolean;
  folded: boolean;
  height?: number;
};

export type BlockPayload = Record<string, JsonValue>;

/* ── Table row interfaces ─────────────────────────────────────── */

export interface CanvasRow {
  id: string;
  user_id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface CardRow {
  id: string;
  user_id: string;
  canvas_id: string;
  title: string | null;
  position: number;
  role: string | null;
  model: string | null;
  context_selection: JsonValue | null;
  created_at: string;
  updated_at: string;
}

export interface BlockRow {
  id: string;
  user_id: string;
  card_id: string;
  type: string;
  position: number;
  payload: BlockPayload;
  state: BlockState;
  created_at: string;
  updated_at: string;
}

export interface VersionRow {
  id: string;
  user_id: string;
  card_id: string;
  version_index: number;
  blocks: JsonValue[];
  created_at: string;
}

export interface DraftRow {
  id: string;
  user_id: string;
  card_id: string;
  blocks: JsonValue[];
  updated_at: string;
}

export interface FileRow {
  id: string;
  user_id: string;
  name: string;
  type: string;
  location: string;
  content: string | null;
  storage_path: string | null;
  mime_type: string | null;
  created_at: string;
  updated_at: string;
}

export interface RoleRow {
  id: string;
  user_id: string;
  name: string;
  content: string;
  position: number;
  created_at: string;
  updated_at: string;
}

/* ── Insert types (all fields optional except required ones) ── */

export interface InsertCanvas {
  id?: string;
  user_id?: string;
  title?: string;
}

export interface InsertCard {
  id?: string;
  user_id?: string;
  canvas_id: string;
  title?: string | null;
  position?: number;
  role?: string | null;
  model?: string | null;
  context_selection?: JsonValue | null;
}

export interface InsertBlock {
  id?: string;
  user_id?: string;
  card_id: string;
  type: string;
  position?: number;
  payload?: BlockPayload;
  state?: BlockState;
}

export interface InsertVersion {
  id?: string;
  user_id?: string;
  card_id: string;
  version_index: number;
  blocks: JsonValue[];
}

export interface InsertDraft {
  id?: string;
  user_id?: string;
  card_id: string;
  blocks?: JsonValue[];
}

export interface InsertFile {
  id?: string;
  user_id?: string;
  name: string;
  type: string;
  location?: string;
  content?: string | null;
  storage_path?: string | null;
  mime_type?: string | null;
}

export interface InsertRole {
  id?: string;
  user_id?: string;
  name: string;
  content: string;
  position?: number;
}

/* ── Placeholder Database generic for future auto-generated types ── */
/**
 * Once the migration is applied and you run:
 *   npx supabase gen types typescript --project-id YOUR_ID > src/types/database.ts
 *
 * Replace this entire file with the auto-generated output.
 * The `Database` export below is a minimal stub that satisfies
 * `createBrowserClient<Database>()` until then.
 */

// Minimal stub — satisfies Supabase's internal type requirements.
// Auto-generated types will replace this entirely.
export interface Database {
  public: {
    Tables: {
      canvases: { Row: CanvasRow; Insert: InsertCanvas; Update: Partial<InsertCanvas> };
      cards: { Row: CardRow; Insert: InsertCard; Update: Partial<InsertCard> };
      blocks: { Row: BlockRow; Insert: InsertBlock; Update: Partial<InsertBlock> };
      versions: { Row: VersionRow; Insert: InsertVersion; Update: Partial<InsertVersion> };
      drafts: { Row: DraftRow; Insert: InsertDraft; Update: Partial<InsertDraft> };
      files: { Row: FileRow; Insert: InsertFile; Update: Partial<InsertFile> };
      roles: { Row: RoleRow; Insert: InsertRole; Update: Partial<InsertRole> };
    };
    Views: Record<never, never>;
    Functions: Record<never, never>;
    Enums: Record<never, never>;
  };
}
