/*
# SetHit: rehearsal songs (Step 1 - Search + Rehearsal)

1. New Tables
- `sethit_rehearsal_songs`: one row per song added from the Search screen to the Rehearsal screen.
  - `id` (uuid, primary key, default gen_random_uuid())
  - `title` (text, not null) - song title from iTunes
  - `artist` (text, not null) - artist name from iTunes
  - `artwork_url` (text) - album cover from iTunes
  - `itunes_track_id` (text) - stable iTunes track identifier, used as the natural key
  - `status` (text, not null, default 'Not Started') - one of 'Not Started' | 'Learning' | 'Ready'
  - `version_link` (text) - optional URL to the band's reference version of the song
  - `in_rehearsal` (boolean, not null, default true) - false when removed with X (goes to Available pool), true when on the rehearsal list
  - `rank` (bigint) - Deezer popularity rank, kept for ordering info
  - `created_at` (timestamptz, default now())
2. Security
- Enable RLS on `sethit_rehearsal_songs`.
- Grant SELECT, INSERT, UPDATE, DELETE to `anon` and `authenticated` (the app has no sign-in; the band shares one data set).
- Four separate policies (select/insert/update/delete) allowing anon + authenticated CRUD because this is a single shared band workspace by design.
*/

CREATE TABLE IF NOT EXISTS sethit_rehearsal_songs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  artist text NOT NULL DEFAULT '',
  artwork_url text,
  itunes_track_id text UNIQUE,
  status text NOT NULL DEFAULT 'Not Started',
  version_link text,
  in_rehearsal boolean NOT NULL DEFAULT true,
  rank bigint,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE sethit_rehearsal_songs ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON sethit_rehearsal_songs TO anon, authenticated;

DROP POLICY IF EXISTS "sethit_rehearsal_select" ON sethit_rehearsal_songs;
CREATE POLICY "sethit_rehearsal_select"
ON sethit_rehearsal_songs FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "sethit_rehearsal_insert" ON sethit_rehearsal_songs;
CREATE POLICY "sethit_rehearsal_insert"
ON sethit_rehearsal_songs FOR INSERT
TO anon, authenticated
WITH CHECK (true);

DROP POLICY IF EXISTS "sethit_rehearsal_update" ON sethit_rehearsal_songs;
CREATE POLICY "sethit_rehearsal_update"
ON sethit_rehearsal_songs FOR UPDATE
TO anon, authenticated
USING (true)
WITH CHECK (true);

DROP POLICY IF EXISTS "sethit_rehearsal_delete" ON sethit_rehearsal_songs;
CREATE POLICY "sethit_rehearsal_delete"
ON sethit_rehearsal_songs FOR DELETE
TO anon, authenticated
USING (true);
