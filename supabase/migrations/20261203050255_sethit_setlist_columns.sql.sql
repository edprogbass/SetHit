/*
# SetHit: Setlist support (Step 2)

1. Modified Tables
- `sethit_rehearsal_songs`: two new columns for Setlist membership and ordering.
  - `in_setlist` (boolean, not null, default false) - true when the song was added to the Setlist from Rehearsal (only possible when status is Ready).
  - `setlist_position` (bigint) - zero-based position in the Setlist ordering; null when not in the Setlist.
2. Security
- No changes: the existing RLS policies and grants on `sethit_rehearsal_songs` already cover anon + authenticated CRUD for all columns.
- Non-destructive: columns are added with safe defaults; no data is modified or removed.
*/

ALTER TABLE sethit_rehearsal_songs ADD COLUMN IF NOT EXISTS in_setlist boolean NOT NULL DEFAULT false;
ALTER TABLE sethit_rehearsal_songs ADD COLUMN IF NOT EXISTS setlist_position bigint;
