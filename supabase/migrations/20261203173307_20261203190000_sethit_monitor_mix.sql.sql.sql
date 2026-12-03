/*
# Global monitor mix (one mix for the whole show)

1. New Tables
- `sethit_monitor_mix`
  - `id` (uuid, primary key, default gen_random_uuid)
  - `gtr`, `bass`, `keys`, `vox`, `drums`, `click` (integer, not null, default 0) — per-member mix levels
  - `created_at` (timestamptz, default now())
  Single-row table: the app reads the first row (or creates it) and shows one
  shared mix for the whole show, not per song.

2. Security
- Enable RLS on `sethit_monitor_mix`.
- Grant SELECT, INSERT, UPDATE, DELETE to `anon` + `authenticated` (no sign-in in this app).
- Four separate policies (select/insert/update/delete) `TO anon, authenticated` —
  the mix is intentionally shared band data, single-tenant, no owner scoping.
*/

CREATE TABLE IF NOT EXISTS sethit_monitor_mix (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  gtr int NOT NULL DEFAULT 0,
  bass int NOT NULL DEFAULT 0,
  keys int NOT NULL DEFAULT 0,
  vox int NOT NULL DEFAULT 0,
  drums int NOT NULL DEFAULT 0,
  click int NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE sethit_monitor_mix ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON sethit_monitor_mix TO anon, authenticated;

DROP POLICY IF EXISTS "monitor_mix_select" ON sethit_monitor_mix;
CREATE POLICY "monitor_mix_select"
ON sethit_monitor_mix FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "monitor_mix_insert" ON sethit_monitor_mix;
CREATE POLICY "monitor_mix_insert"
ON sethit_monitor_mix FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "monitor_mix_update" ON sethit_monitor_mix;
CREATE POLICY "monitor_mix_update"
ON sethit_monitor_mix FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "monitor_mix_delete" ON sethit_monitor_mix;
CREATE POLICY "monitor_mix_delete"
ON sethit_monitor_mix FOR DELETE
TO anon, authenticated USING (true);
