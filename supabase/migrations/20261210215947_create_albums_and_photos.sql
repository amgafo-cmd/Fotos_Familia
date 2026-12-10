/*
# Family photo archive: albums and photos

1. Plain-English summary
   This app stores scanned family photos organized into family "albums" (one
   per family branch). Each photo can have two versions: the original scan and
   a restored version, which the site shows side by side with a movable slider.

2. New Tables
   - `albums`
     - `id` (uuid, primary key)
     - `name` (text, not null) — family branch name shown as the folder title
     - `description` (text, nullable) — optional note about the branch
     - `position` (integer, not null, default 0) — sort order of folders
     - `created_at` (timestamp)
   - `photos`
     - `id` (uuid, primary key)
     - `album_id` (uuid, not null, references `albums`, deleted with its album)
     - `title` (text, not null) — caption for the photo
     - `original_path` (text, not null) — storage path of the original scan
     - `restored_path` (text, nullable) — storage path of the restored version
     - `year` (integer, nullable) — optional year the photo was taken
     - `notes` (text, nullable) — optional notes
     - `created_at` (timestamp)

3. Storage
   - Bucket `family-photos` (public read) with folders `original/` and `restored/`.

4. Security
   - Enable RLS on `albums` and `photos`.
   - Grant SELECT/INSERT/UPDATE/DELETE to `anon` + `authenticated`
     (single-tenant, no sign-in; the archive is intentionally shared).
   - Four separate policies per table, one per CRUD verb.
*/

CREATE TABLE IF NOT EXISTS albums (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  album_id uuid NOT NULL REFERENCES albums(id) ON DELETE CASCADE,
  title text NOT NULL,
  original_path text NOT NULL,
  restored_path text,
  year integer,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS photos_album_id_idx ON photos (album_id);

ALTER TABLE albums ENABLE ROW LEVEL SECURITY;
ALTER TABLE photos ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON albums TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON photos TO anon, authenticated;

DROP POLICY IF EXISTS "Public read albums" ON albums;
CREATE POLICY "Public read albums" ON albums
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public insert albums" ON albums;
CREATE POLICY "Public insert albums" ON albums
  FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Public update albums" ON albums;
CREATE POLICY "Public update albums" ON albums
  FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public delete albums" ON albums;
CREATE POLICY "Public delete albums" ON albums
  FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public read photos" ON photos;
CREATE POLICY "Public read photos" ON photos
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public insert photos" ON photos
  ;
CREATE POLICY "Public insert photos" ON photos
  FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Public update photos" ON photos;
CREATE POLICY "Public update photos" ON photos
  FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public delete photos" ON photos;
CREATE POLICY "Public delete photos" ON photos
  FOR DELETE TO anon, authenticated USING (true);