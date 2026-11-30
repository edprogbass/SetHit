/*
# SetHit — Groups schema revision (Paso 1)
Drops old tables with CASCADE to remove dependent policies.
*/
DROP TABLE IF EXISTS live_session CASCADE;
DROP TABLE IF EXISTS group_members CASCADE;
DROP TABLE IF EXISTS groups CASCADE;

CREATE TABLE groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  code text UNIQUE NOT NULL,
  leader_id text NOT NULL,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE group_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  user_id text NOT NULL,
  name text NOT NULL DEFAULT 'Member',
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('leader','member')),
  instrument text DEFAULT '',
  joined_at timestamptz DEFAULT now(),
  UNIQUE (group_id, user_id)
);

CREATE TABLE live_session (
  group_id uuid PRIMARY KEY REFERENCES groups(id) ON DELETE CASCADE,
  current_song_index int NOT NULL DEFAULT 0,
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE live_session ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON groups TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON group_members TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON live_session TO anon, authenticated;

DROP POLICY IF EXISTS "groups_all" ON groups;
CREATE POLICY "groups_all" ON groups FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "groups_ins" ON groups;
CREATE POLICY "groups_ins" ON groups FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "groups_upd" ON groups;
CREATE POLICY "groups_upd" ON groups FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "groups_del" ON groups;
CREATE POLICY "groups_del" ON groups FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "members_all" ON group_members;
CREATE POLICY "members_all" ON group_members FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "members_ins" ON group_members;
CREATE POLICY "members_ins" ON group_members FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "members_upd" ON group_members;
CREATE POLICY "members_upd" ON group_members FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "members_del" ON group_members;
CREATE POLICY "members_del" ON group_members FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "live_sel" ON live_session;
CREATE POLICY "live_sel" ON live_session FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "live_ins" ON live_session;
CREATE POLICY "live_ins" ON live_session FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "live_upd" ON live_session;
CREATE POLICY "live_upd" ON live_session FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname='supabase_realtime' AND schemaname='public' AND tablename='live_session') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.live_session;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname='supabase_realtime' AND schemaname='public' AND tablename='group_members') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.group_members;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname='supabase_realtime' AND schemaname='public' AND tablename='groups') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.groups;
  END IF;
END $$;
