-- ============================================================
-- Phase 1: Initial Schema — Canvases, Cards, Blocks,
--           Versions, Drafts, Files, Roles
--           Relaxed RLS for Development (No Auth)
-- ============================================================

-- ── Canvases ────────────────────────────────────────────────

CREATE TABLE canvases (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID REFERENCES auth.users(id), -- Optional for now
  title      TEXT NOT NULL DEFAULT 'Untitled Canvas',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE canvases ENABLE ROW LEVEL SECURITY;

CREATE POLICY "anon_all_canvases" ON canvases FOR ALL TO anon, authenticated
  USING (true)
  WITH CHECK (true);

CREATE INDEX idx_canvases_user_id ON canvases(user_id);

-- ── Cards ───────────────────────────────────────────────────

CREATE TABLE cards (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID REFERENCES auth.users(id),
  canvas_id           UUID NOT NULL REFERENCES canvases(id) ON DELETE CASCADE,
  title               TEXT,
  position            INTEGER NOT NULL DEFAULT 0,
  role                TEXT,
  model               TEXT,
  context_selection   JSONB,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE cards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "anon_all_cards" ON cards FOR ALL TO anon, authenticated
  USING (true)
  WITH CHECK (true);

CREATE INDEX idx_cards_user_id ON cards(user_id);
CREATE INDEX idx_cards_canvas_id ON cards(canvas_id);
CREATE INDEX idx_cards_canvas_position ON cards(canvas_id, position);

-- ── Blocks ──────────────────────────────────────────────────

CREATE TABLE blocks (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID REFERENCES auth.users(id),
  card_id    UUID NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
  type       TEXT NOT NULL,
  position   INTEGER NOT NULL DEFAULT 0,
  payload    JSONB NOT NULL DEFAULT '{}'::jsonb,
  state      JSONB NOT NULL DEFAULT '{"locked": false, "hidden": false, "folded": false}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE blocks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "anon_all_blocks" ON blocks FOR ALL TO anon, authenticated
  USING (true)
  WITH CHECK (true);

CREATE INDEX idx_blocks_user_id ON blocks(user_id);
CREATE INDEX idx_blocks_card_id ON blocks(card_id);
CREATE INDEX idx_blocks_card_position ON blocks(card_id, position);

-- ── Versions (immutable snapshots) ─────────────────────────

CREATE TABLE versions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID REFERENCES auth.users(id),
  card_id         UUID NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
  version_index   INTEGER NOT NULL,
  blocks          JSONB NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT uq_versions_card_version UNIQUE (card_id, version_index)
);

ALTER TABLE versions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "anon_all_versions" ON versions FOR ALL TO anon, authenticated
  USING (true)
  WITH CHECK (true);

CREATE INDEX idx_versions_user_id ON versions(user_id);
CREATE INDEX idx_versions_card_id ON versions(card_id);

-- ── Drafts (ephemeral edit buffer, 1:1 with card) ──────────

CREATE TABLE drafts (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID REFERENCES auth.users(id),
  card_id    UUID NOT NULL UNIQUE REFERENCES cards(id) ON DELETE CASCADE,
  blocks     JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE drafts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "anon_all_drafts" ON drafts FOR ALL TO anon, authenticated
  USING (true)
  WITH CHECK (true);

CREATE INDEX idx_drafts_user_id ON drafts(user_id);
CREATE INDEX idx_drafts_card_id ON drafts(card_id);

-- ── Files (Shelf / Library) ────────────────────────────────

CREATE TABLE files (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID REFERENCES auth.users(id),
  name         TEXT NOT NULL,
  type         TEXT NOT NULL,
  location     TEXT NOT NULL DEFAULT 'shelf',
  content      TEXT,
  storage_path TEXT,
  mime_type    TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE files ENABLE ROW LEVEL SECURITY;

CREATE POLICY "anon_all_files" ON files FOR ALL TO anon, authenticated
  USING (true)
  WITH CHECK (true);

CREATE INDEX idx_files_user_id ON files(user_id);
CREATE INDEX idx_files_location ON files(location);
CREATE INDEX idx_files_type ON files(type);

-- ── Roles (reusable prompt instructions) ───────────────────

CREATE TABLE roles (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID REFERENCES auth.users(id),
  name       TEXT NOT NULL,
  content    TEXT NOT NULL,
  position   INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE roles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "anon_all_roles" ON roles FOR ALL TO anon, authenticated
  USING (true)
  WITH CHECK (true);

CREATE INDEX idx_roles_user_id ON roles(user_id);
CREATE INDEX idx_roles_position ON roles(position);

-- ============================================================
-- Triggers: auto-update updated_at
-- ============================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_updated_at_canvases
  BEFORE UPDATE ON canvases
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER set_updated_at_cards
  BEFORE UPDATE ON cards
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER set_updated_at_blocks
  BEFORE UPDATE ON blocks
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER set_updated_at_versions
  BEFORE UPDATE ON versions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER set_updated_at_drafts
  BEFORE UPDATE ON drafts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER set_updated_at_files
  BEFORE UPDATE ON files
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER set_updated_at_roles
  BEFORE UPDATE ON roles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
