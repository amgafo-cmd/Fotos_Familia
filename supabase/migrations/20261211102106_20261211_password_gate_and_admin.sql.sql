/*
# Password gate + admin functions

1. New tables
   - `app_settings` (single row, id = 1):
     - `entry_password_hash` — bcrypt hash of the site entry password.
     - `admin_password_hash` — bcrypt hash of the admin password.
   - Initial passwords: entry = "familia2026", admin = "admin2026" (admin can change them from the app).

2. Modified tables
   - `albums`: new column `cover_photo_id` (uuid, references `photos`, null on photo delete) — admin-chosen folder cover photo.

3. New functions (all SECURITY DEFINER)
   - `verify_entry_password(p_password)` returns boolean — used by the entry gate.
   - `verify_admin_password(p_password)` returns boolean — used to log in as admin.
   - `get_albums(p_entry_password)` returns SETOF albums — reads require the entry password.
   - `get_photos(p_album_id, p_entry_password)` returns SETOF photos — null album id returns all photos (for covers).
   - `admin_create_album(p_name, p_position, p_admin_password)` returns SETOF albums.
   - `admin_delete_album(p_album_id, p_admin_password)` — deletes a folder (photos cascade).
   - `admin_delete_photo(p_photo_id, p_admin_password)` — deletes one photo row.
   - `admin_set_cover(p_album_id, p_photo_id, p_admin_password)` — sets the folder cover.
   - `admin_change_password(p_kind, p_new_password, p_admin_password)` — kind is 'entry' or 'admin'.

4. Security changes
   - RLS enabled on `app_settings`; NO public SELECT policy (hashes stay server-side; service_role only).
   - Client-facing read/write on `albums` revoked: everything now goes through password-checked RPCs.
   - `photos`: SELECT/UPDATE/DELETE revoked from anon+authenticated; INSERT kept open (anyone may add photos).
   - EXECUTE on all functions granted to anon + authenticated, revoked from PUBLIC.
   - Admin RPCs raise ACCESO_DENEGADO when the admin password does not verify.
*/

CREATE TABLE IF NOT EXISTS app_settings (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  entry_password_hash text NOT NULL,
  admin_password_hash text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO app_settings (id, entry_password_hash, admin_password_hash)
VALUES (1, crypt('familia2026', gen_salt('bf')), crypt('admin2026', gen_salt('bf')))
ON CONFLICT (id) DO NOTHING;

ALTER TABLE app_settings ENABLE ROW LEVEL SECURITY;

ALTER TABLE albums ADD COLUMN IF NOT EXISTS cover_photo_id uuid REFERENCES photos(id) ON DELETE SET NULL;

CREATE OR REPLACE FUNCTION verify_entry_password(p_password text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, extensions AS $$
  SELECT EXISTS (
    SELECT 1 FROM app_settings s
    WHERE s.id = 1 AND s.entry_password_hash = crypt(p_password, s.entry_password_hash)
  );
$$;

CREATE OR REPLACE FUNCTION verify_admin_password(p_password text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, extensions AS $$
  SELECT EXISTS (
    SELECT 1 FROM app_settings s
    WHERE s.id = 1 AND s.admin_password_hash = crypt(p_password, s.admin_password_hash)
  );
$$;

CREATE OR REPLACE FUNCTION get_albums(p_entry_password text) RETURNS SETOF albums
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
BEGIN
  IF NOT verify_entry_password(p_entry_password) THEN
    RAISE EXCEPTION 'ACCESO_DENEGADO';
  END IF;
  RETURN QUERY SELECT * FROM albums ORDER BY position ASC;
END;
$$;

CREATE OR REPLACE FUNCTION get_photos(p_album_id uuid, p_entry_password text) RETURNS SETOF photos
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
BEGIN
  IF NOT verify_entry_password(p_entry_password) THEN
    RAISE EXCEPTION 'ACCESO_DENEGADO';
  END IF;
  IF p_album_id IS NULL THEN
    RETURN QUERY SELECT * FROM photos;
  ELSE
    RETURN QUERY SELECT * FROM photos WHERE album_id = p_album_id ORDER BY created_at DESC;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION admin_create_album(p_name text, p_position integer, p_admin_password text) RETURNS SETOF albums
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE
  v_new albums;
BEGIN
  IF NOT verify_admin_password(p_admin_password) THEN
    RAISE EXCEPTION 'ACCESO_DENEGADO';
  END IF;
  INSERT INTO albums (name, position) VALUES (p_name, p_position) RETURNING * INTO v_new;
  RETURN QUERY SELECT v_new;
END;
$$;

CREATE OR REPLACE FUNCTION admin_delete_album(p_album_id uuid, p_admin_password text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
BEGIN
  IF NOT verify_admin_password(p_admin_password) THEN
    RAISE EXCEPTION 'ACCESO_DENEGADO';
  END IF;
  DELETE FROM albums WHERE id = p_album_id;
END;
$$;

CREATE OR REPLACE FUNCTION admin_delete_photo(p_photo_id uuid, p_admin_password text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
BEGIN
  IF NOT verify_admin_password(p_admin_password) THEN
    RAISE EXCEPTION 'ACCESO_DENEGADO';
  END IF;
  DELETE FROM photos WHERE id = p_photo_id;
END;
$$;

CREATE OR REPLACE FUNCTION admin_set_cover(p_album_id uuid, p_photo_id uuid, p_admin_password text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
BEGIN
  IF NOT verify_admin_password(p_admin_password) THEN
    RAISE EXCEPTION 'ACCESO_DENEGADO';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM photos WHERE id = p_photo_id AND album_id = p_album_id) THEN
    RAISE EXCEPTION 'FOTO_NO_ENCARPETA';
  END IF;
  UPDATE albums SET cover_photo_id = p_photo_id WHERE id = p_album_id;
END;
$$;

CREATE OR REPLACE FUNCTION admin_change_password(p_kind text, p_new_password text, p_admin_password text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
BEGIN
  IF NOT verify_admin_password(p_admin_password) THEN
    RAISE EXCEPTION 'ACCESO_DENEGADO';
  END IF;
  IF p_new_password IS NULL OR length(p_new_password) < 6 THEN
    RAISE EXCEPTION 'CONTRASENA_CORTA';
  END IF;
  IF p_kind = 'entry' THEN
    UPDATE app_settings SET entry_password_hash = crypt(p_new_password, gen_salt('bf')), updated_at = now() WHERE id = 1;
  ELSIF p_kind = 'admin' THEN
    UPDATE app_settings SET admin_password_hash = crypt(p_new_password, gen_salt('bf')), updated_at = now() WHERE id = 1;
  ELSE
    RAISE EXCEPTION 'TIPO_INVALIDO';
  END IF;
END;
$$;

REVOKE ALL ON albums FROM anon, authenticated;
REVOKE SELECT, UPDATE, DELETE ON photos FROM anon, authenticated;
REVOKE ALL ON app_settings FROM anon, authenticated;

REVOKE EXECUTE ON FUNCTION verify_entry_password(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION verify_entry_password(text) TO anon, authenticated;
REVOKE EXECUTE ON FUNCTION verify_admin_password(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION verify_admin_password(text) TO anon, authenticated;
REVOKE EXECUTE ON FUNCTION get_albums(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION get_albums(text) TO anon, authenticated;
REVOKE EXECUTE ON FUNCTION get_photos(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION get_photos(uuid, text) TO anon, authenticated;
REVOKE EXECUTE ON FUNCTION admin_create_album(text, integer, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION admin_create_album(text, integer, text) TO anon, authenticated;
REVOKE EXECUTE ON FUNCTION admin_delete_album(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION admin_delete_album(uuid, text) TO anon, authenticated;
REVOKE EXECUTE ON FUNCTION admin_delete_photo(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION admin_delete_photo(uuid, text) TO anon, authenticated;
REVOKE EXECUTE ON FUNCTION admin_set_cover(uuid, uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION admin_set_cover(uuid, uuid, text) TO anon, authenticated;
REVOKE EXECUTE ON FUNCTION admin_change_password(text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION admin_change_password(text, text, text) TO anon, authenticated;
