/*
# Rehearsal info (date, place, attendance response)

1. New Tables
- `sethit_rehearsal_info`
  - `id` (uuid, primary key, default gen_random_uuid)
  - `rehearsal_date` (text, nullable) — date shown in the Rehearsal box (yyyy-mm-dd)
  - `place` (text, nullable) — place/venue shown in the Rehearsal box
  - `response` (text, nullable) — 'going' after Save Rehearsal, 'cant' after Can't make it
  - `created_at` (timestamptz, default now())

2. Security
- Enable RLS on `sethit_rehearsal_info`.
- Grant SELECT, INSERT, UPDATE, DELETE to `anon` + `authenticated` (no sign-in in this app).
- Four separate policies (select/insert/update/delete) `TO anon, authenticated` — the info
  box is intentionally shared band data, single-tenant, no owner scoping.
*/

CREATE TABLE IF NOT EXISTS sethit_rehearsal_info (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rehearsal_date text,
  place text,
  response text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE sethit_rehearsal_info ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON sethit_rehearsal_info TO anon, authenticated;

DROP POLICY IF EXISTS "rehearsal_info_select" ON sethit_rehearsal_info;
CREATE POLICY "rehearsal_info_select"
ON sethit_rehearsal_info FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "rehearsal_info_insert" ON sethit_rehearsal_info;
CREATE POLICY "rehearsal_info_insert"
ON sethit_rehearsal_info FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "rehearsal_info_update" ON sethit_rehearsal_info;
CREATE POLICY "rehearsal_info_update"
ON sethit_rehearsal_info FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "rehearsal_info_delete" ON sethit_rehearsal_info;
CREATE POLICY "rehearsal_info_delete"
ON sethit_rehearsal_info FOR DELETE
TO anon, authenticated USING (true);
