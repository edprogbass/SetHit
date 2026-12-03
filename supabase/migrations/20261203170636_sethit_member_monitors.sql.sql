/*
# Add per-member monitor counters to rehearsal songs

1. Modified Tables
- `sethit_rehearsal_songs`: new column `monitors` (jsonb, not null, default '{}'::jsonb).
  - Stores per-member counts for the Mon screen, e.g. {"gtr":2,"bass":0,"keys":1,"vox":0,"drums":0,"click":1}.
  - jsonb keeps a single column per song; unknown keys are ignored by the UI.
2. Security
- No change: RLS policies and grants already cover UPDATE on the table.
3. Notes
- Idempotent (ADD COLUMN IF NOT EXISTS). Existing rows get an empty object.
*/

ALTER TABLE sethit_rehearsal_songs ADD COLUMN IF NOT EXISTS monitors jsonb NOT NULL DEFAULT '{}'::jsonb;
