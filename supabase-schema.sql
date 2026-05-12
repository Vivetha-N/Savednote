CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$
BEGIN
  IF to_regclass('public.users') IS NULL THEN
    RAISE EXCEPTION 'Expected a public.users table before configuring user_notes.';
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS user_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid()
);

ALTER TABLE user_notes
  ADD COLUMN IF NOT EXISTS user_id UUID,
  ADD COLUMN IF NOT EXISTS subject TEXT,
  ADD COLUMN IF NOT EXISTS summary TEXT,
  ADD COLUMN IF NOT EXISTS content_html TEXT,
  ADD COLUMN IF NOT EXISTS date DATE,
  ADD COLUMN IF NOT EXISTS color_key TEXT,
  ADD COLUMN IF NOT EXISTS pinned BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'notes_user_id_fkey'
  ) THEN
    ALTER TABLE user_notes
      ADD CONSTRAINT notes_user_id_fkey
      FOREIGN KEY (user_id) REFERENCES public.users(id);
  END IF;
END $$;

DO $$
DECLARE
  fallback_user_id UUID;
BEGIN
  IF EXISTS (SELECT 1 FROM user_notes WHERE user_id IS NULL) THEN
    SELECT id
    INTO fallback_user_id
    FROM public.users
    ORDER BY id
    LIMIT 1;

    IF fallback_user_id IS NULL THEN
      RAISE EXCEPTION 'At least one public.users row is required before backfilling user_notes.user_id values.';
    END IF;
  END IF;

  UPDATE user_notes
  SET
    user_id = COALESCE(user_id, fallback_user_id),
    subject = COALESCE(NULLIF(subject, ''), 'Untitled Note'),
    summary = COALESCE(summary, ''),
    content_html = COALESCE(content_html, '<p></p>'),
    date = COALESCE(date, CURRENT_DATE),
    color_key = COALESCE(color_key, 'white'),
    pinned = COALESCE(pinned, false),
    created_at = COALESCE(created_at, NOW()),
    updated_at = COALESCE(updated_at, NOW());
END $$;

ALTER TABLE user_notes
  ALTER COLUMN user_id SET NOT NULL,
  ALTER COLUMN subject SET NOT NULL,
  ALTER COLUMN summary SET NOT NULL,
  ALTER COLUMN content_html SET NOT NULL,
  ALTER COLUMN date SET NOT NULL,
  ALTER COLUMN date SET DEFAULT CURRENT_DATE,
  ALTER COLUMN color_key SET NOT NULL,
  ALTER COLUMN color_key SET DEFAULT 'white',
  ALTER COLUMN pinned SET DEFAULT false,
  ALTER COLUMN created_at SET DEFAULT NOW(),
  ALTER COLUMN updated_at SET DEFAULT NOW();

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'user_notes_color_key_check'
  ) THEN
    ALTER TABLE user_notes
      DROP CONSTRAINT user_notes_color_key_check;
  END IF;

  ALTER TABLE user_notes
    ADD CONSTRAINT user_notes_color_key_check
    CHECK (color_key IN ('white', 'sky', 'pink', 'yellow', 'green', 'stone', 'lavender', 'peach'));
END $$;

CREATE INDEX IF NOT EXISTS idx_user_notes_user_id ON user_notes(user_id);
CREATE INDEX IF NOT EXISTS idx_user_notes_created_at ON user_notes(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_notes_pinned ON user_notes(pinned) WHERE pinned = true;

ALTER TABLE user_notes ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  DROP POLICY IF EXISTS "Fixed initial user can access notes" ON user_notes;
  DROP POLICY IF EXISTS "Configured notes user can access notes" ON user_notes;
  DROP POLICY IF EXISTS "Any valid user can access notes" ON user_notes;

  CREATE POLICY "Any valid user can access notes" ON user_notes
    FOR ALL
    USING (true)
    WITH CHECK (user_id IS NOT NULL);
END $$;

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_trigger
    WHERE tgname = 'update_user_notes_updated_at'
  ) THEN
    CREATE TRIGGER update_user_notes_updated_at
      BEFORE UPDATE ON user_notes
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  END IF;
END $$;
