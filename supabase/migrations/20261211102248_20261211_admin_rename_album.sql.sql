/*
# Add admin_rename_album function

1. New functions
   - `admin_rename_album(p_album_id uuid, p_name text, p_admin_password text)` — SECURITY DEFINER; renames a family folder after verifying the admin password.

2. Security
   - EXECUTE granted to anon + authenticated, revoked from PUBLIC (all other direct table writes were already removed; this completes the admin surface).
*/

CREATE OR REPLACE FUNCTION admin_rename_album(p_album_id uuid, p_name text, p_admin_password text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
BEGIN
  IF NOT verify_admin_password(p_admin_password) THEN
    RAISE EXCEPTION 'ACCESO_DENEGADO';
  END IF;
  UPDATE albums SET name = p_name WHERE id = p_album_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION admin_rename_album(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION admin_rename_album(uuid, text, text) TO anon, authenticated;
