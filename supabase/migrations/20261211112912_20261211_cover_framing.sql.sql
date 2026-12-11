/*
# Cover framing: store zoom and pan per album cover

1. Modified tables
   - `albums`: three new columns describing how the cover photo is framed:
     - `cover_offset_x` (numeric, default 0) — horizontal pan of the cover image, in % of the container width (-50..50).
     - `cover_offset_y` (numeric, default 0) — vertical pan, in % of the container height (-50..50).
     - `cover_scale` (numeric, default 1) — zoom factor of the cover image (1..3).

2. Modified functions
   - `admin_set_cover` now takes the framing values (p_offset_x, p_offset_y, p_scale) in addition to album, photo and admin password, and clamps them to valid ranges. The old 3-argument version is dropped so only the new signature exists.

3. Security
   - Same as before: EXECUTE granted to anon + authenticated, revoked from PUBLIC; admin password verified inside the function.
*/

ALTER TABLE albums
  ADD COLUMN IF NOT EXISTS cover_offset_x numeric NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS cover_offset_y numeric NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS cover_scale numeric NOT NULL DEFAULT 1;

DROP FUNCTION IF EXISTS admin_set_cover(uuid, uuid, text);

CREATE OR REPLACE FUNCTION admin_set_cover(
  p_album_id uuid,
  p_photo_id uuid,
  p_offset_x numeric,
  p_offset_y numeric,
  p_scale numeric,
  p_admin_password text
) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
BEGIN
  IF NOT verify_admin_password(p_admin_password) THEN
    RAISE EXCEPTION 'ACCESO_DENEGADO';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM photos WHERE id = p_photo_id AND album_id = p_album_id) THEN
    RAISE EXCEPTION 'FOTO_NO_ENCARPETA';
  END IF;
  UPDATE albums
  SET cover_photo_id = p_photo_id,
      cover_offset_x = least(50, greatest(-50, p_offset_x)),
      cover_offset_y = least(50, greatest(-50, p_offset_y)),
      cover_scale = least(3, greatest(1, p_scale))
  WHERE id = p_album_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION admin_set_cover(uuid, uuid, numeric, numeric, numeric, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION admin_set_cover(uuid, uuid, numeric, numeric, numeric, text) TO anon, authenticated;
