-- ===========================================================================
-- The Last Beacon - Supabase schema
-- Run in Supabase -> SQL Editor. Safe to run more than once: it creates the
-- tables on a fresh project and upgrades an existing project in place
-- (adds columns, never drops data).
-- ===========================================================================

-- Sessions: one row per workshop run, keyed by the 4-digit host ID.
CREATE TABLE IF NOT EXISTS sessions (
  host_id    TEXT PRIMARY KEY,
  status     TEXT DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Teams: created by the host when the session starts, then updated by boards
-- (cloud sync) and dashboards (USB serial sync). team_key is what students put
-- in TEAM_KEY, e.g. VAJRA_VANGUARD.
CREATE TABLE IF NOT EXISTS teams (
  team_key   TEXT,
  session_id TEXT,
  progress   INT DEFAULT 0,
  PRIMARY KEY (team_key, session_id)
);

-- v1.2 upgrade: human-readable name, and a real Mission 7 authorization flag
-- (replaces the old "progress = 77" magic number).
ALTER TABLE teams ADD COLUMN IF NOT EXISTS display_name TEXT;
ALTER TABLE teams ADD COLUMN IF NOT EXISTS authorized   BOOLEAN DEFAULT FALSE;

-- Legacy rows left at the old sentinel value become "authorized at mission 6".
UPDATE teams SET authorized = TRUE, progress = 6 WHERE progress = 77;

-- Telemetry & mission log (append-only).
CREATE TABLE IF NOT EXISTS sync_logs (
  id           UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  team_key     TEXT,
  session_id   TEXT,
  mission_id   INT,
  data_payload JSONB,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS sync_logs_session_idx ON sync_logs (session_id, created_at);

-- Realtime: the dashboard listens for changes on these tables.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'teams') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE teams;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'sync_logs') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE sync_logs;
  END IF;
END $$;

-- ---------------------------------------------------------------------------
-- SECURITY NOTE
-- These tables are readable and writable with the project's public anon key,
-- which every dashboard and board uses. That keeps classroom setup simple but
-- means anyone with the key can edit or delete session data. Use a dedicated
-- Supabase project for workshops and do not store personal data beyond first
-- names. Row Level Security with per-team tokens and an instructor login is
-- planned for the backend v2 milestone (docs/ROADMAP.md, Phase 1).
-- ---------------------------------------------------------------------------
