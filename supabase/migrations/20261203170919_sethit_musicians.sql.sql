/*
# Create musicians table for the Com (community) tab

1. New Tables
- `musicians`
  - `id` (uuid, primary key)
  - `name` (text, not null) - musician display name.
  - `band` (text, nullable) - band name; empty/null means "looking for a band".
  - `genre` (text, not null, default 'All') - genre filter tag (Rock, Pop, Jazz, ...).
  - `created_at` (timestamptz, default now()) - insertion order for the list.
2. Security
- Enable RLS on `musicians`.
- Grant SELECT, INSERT, UPDATE, DELETE to anon + authenticated (single-tenant app, no sign-in; the list is intentionally shared).
- Four separate CRUD policies, all TO anon, authenticated.
3. Notes
- Idempotent: CREATE TABLE IF NOT EXISTS; policies dropped first.
*/

CREATE TABLE IF NOT EXISTS musicians (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  band text,
  genre text NOT NULL DEFAULT 'All',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE musicians ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON musicians TO anon, authenticated;

DROP POLICY IF EXISTS "musicians_select" ON musicians;
CREATE POLICY "musicians_select" ON musicians FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "musicians_insert" ON musicians;
CREATE POLICY "musicians_insert" ON musicians FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "musicians_update" ON musicians;
CREATE POLICY "musicians_update" ON musicians FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "musicians_delete" ON musicians;
CREATE POLICY "musicians_delete" ON musicians FOR DELETE
TO anon, authenticated USING (true);
