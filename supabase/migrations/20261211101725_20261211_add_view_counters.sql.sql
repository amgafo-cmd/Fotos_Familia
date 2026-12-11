/*
# Add visit counters (global + per album)

1. Modified tables
- `albums`: new column `views` (integer, not null, default 0) — counts how many times each family folder has been opened.

2. New tables
- `site_stats`: single-row table holding the global visit counter.
  - `id` (smallint, primary key, always 1)
  - `total_views` (integer, not null, default 0)
  - `updated_at` (timestamptz)

3. New functions
- `increment_site_views()` — SECURITY DEFINER, increments the global counter and returns the new value.
- `increment_album_views(p_album_id uuid)` — SECURITY DEFINER, increments the given album's counter and the global counter.

4. Security
- RLS enabled on `site_stats`; public SELECT policy (single-tenant, no-auth app, intentionally shared counter).
- GRANT SELECT on `site_stats` to `anon` + `authenticated`.
- EXECUTE on both functions granted to `anon` + `authenticated`, revoked from PUBLIC (they only increment counters).
*/

ALTER TABLE albums ADD COLUMN IF NOT EXISTS views integer NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS site_stats (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  total_views integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO site_stats (id) VALUES (1) ON CONFLICT DO NOTHING;

ALTER TABLE site_stats ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON site_stats TO anon, authenticated;

DROP POLICY IF EXISTS "Public read site stats" ON site_stats;
CREATE POLICY "Public read site stats"
ON site_stats FOR SELECT
TO anon, authenticated
USING (true);

CREATE OR REPLACE FUNCTION increment_site_views() RETURNS integer
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE site_stats
  SET total_views = total_views + 1, updated_at = now()
  WHERE id = 1
  RETURNING total_views;
$$;

CREATE OR REPLACE FUNCTION increment_album_views(p_album_id uuid) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE albums SET views = views + 1 WHERE id = p_album_id;
  UPDATE site_stats SET total_views = total_views + 1, updated_at = now() WHERE id = 1;
$$;

REVOKE EXECUTE ON FUNCTION increment_site_views() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION increment_site_views() TO anon, authenticated;
REVOKE EXECUTE ON FUNCTION increment_album_views(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION increment_album_views(uuid) TO anon, authenticated;
