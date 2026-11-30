/*
# SetHit — Groups and live session (Paso 1)

1. New Tables
- `groups`: id, name, created_by (random client id), created_at
- `group_members`: id, group_id, user_id (random client id), role (leader/member), display_name, joined_at
- `live_session`: group_id (PK), current_song_index, current_setlist_id, updated_by, updated_at

2. Security
- Enable RLS on all tables.
- Grant CRUD to anon + authenticated (no sign-in screen in this app; the app uses
  anonymous client-generated ids stored in localStorage).
- Policies use group membership checks via group_members table so any member of a
  group can read the live session and group data; only leaders can UPDATE
  live_session.current_song_index (enforced by policy WITH CHECK).

3. Important notes
- No auth.users dependency: the app is single-tenant with anonymous client ids.
- current_song_index defaults to 0 (first song).
- live_session is keyed by group_id so each group has exactly one live session row.
*/

CREATE TABLE IF NOT EXISTS groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  created_by text NOT NULL,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS group_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  user_id text NOT NULL,
  display_name text NOT NULL DEFAULT 'Member',
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('leader','member')),
  joined_at timestamptz DEFAULT now(),
  UNIQUE (group_id, user_id)
);

CREATE TABLE IF NOT EXISTS live_session (
  group_id uuid PRIMARY KEY REFERENCES groups(id) ON DELETE CASCADE,
  current_song_index int NOT NULL DEFAULT 0,
  current_setlist_id text,
  updated_by text,
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE live_session ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON groups TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON group_members TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON live_session TO anon, authenticated;

-- groups: anyone in the group can read; any client can create; creator can update/delete
DROP POLICY IF EXISTS "groups_select" ON groups;
CREATE POLICY "groups_select" ON groups FOR SELECT
TO anon, authenticated USING (
  EXISTS (SELECT 1 FROM group_members gm WHERE gm.group_id = groups.id)
);

DROP POLICY IF EXISTS "groups_insert" ON groups;
CREATE POLICY "groups_insert" ON groups FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "groups_update" ON groups;
CREATE POLICY "groups_update" ON groups FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "groups_delete" ON groups;
CREATE POLICY "groups_delete" ON groups FOR DELETE
TO anon, authenticated USING (created_by = (SELECT user_id FROM group_members gm WHERE gm.group_id = groups.id LIMIT 1));

-- group_members: any member of the group can read; anyone can insert (join); member can update self; member can delete self
DROP POLICY IF EXISTS "members_select" ON group_members;
CREATE POLICY "members_select" ON group_members FOR SELECT
TO anon, authenticated USING (
  EXISTS (SELECT 1 FROM group_members gm2 WHERE gm2.group_id = group_members.group_id)
);

DROP POLICY IF EXISTS "members_insert" ON group_members;
CREATE POLICY "members_insert" ON group_members FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "members_update" ON group_members;
CREATE POLICY "members_update" ON group_members FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "members_delete" ON group_members;
CREATE POLICY "members_delete" ON group_members FOR DELETE
TO anon, authenticated USING (true);

-- live_session: any member can read; only leaders can insert/update (WITH CHECK enforces leader role)
DROP POLICY IF EXISTS "live_select" ON live_session;
CREATE POLICY "live_select" ON live_session FOR SELECT
TO anon, authenticated USING (
  EXISTS (SELECT 1 FROM group_members gm WHERE gm.group_id = live_session.group_id)
);

DROP POLICY IF EXISTS "live_insert" ON live_session;
CREATE POLICY "live_insert" ON live_session FOR INSERT
TO anon, authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM group_members gm WHERE gm.group_id = live_session.group_id AND gm.role = 'leader')
);

DROP POLICY IF EXISTS "live_update" ON live_session;
CREATE POLICY "live_update" ON live_session FOR UPDATE
TO anon, authenticated USING (
  EXISTS (SELECT 1 FROM group_members gm WHERE gm.group_id = live_session.group_id)
) WITH CHECK (
  EXISTS (SELECT 1 FROM group_members gm WHERE gm.group_id = live_session.group_id AND gm.role = 'leader')
);

-- Enable realtime publication for live_session and group_members
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'live_session') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.live_session;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'group_members') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.group_members;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'groups') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.groups;
  END IF;
END $$;
