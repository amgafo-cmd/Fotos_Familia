/*
# Keep older cover button compatible

1. New function
- `admin_set_cover(p_album_id uuid, p_photo_id uuid, p_admin_password text)` — compatibility wrapper for older published clients that do not yet send framing values.
- It verifies the admin password and saves the selected photo with centered framing (offset 0, scale 1).

2. Security
- The wrapper delegates to the current six-argument admin function, so the same password verification and folder/photo ownership check apply.
- EXECUTE is revoked from PUBLIC and granted only to anon + authenticated, matching the existing admin RPCs.

3. Notes
- The current editor continues using the six-argument function and keeps zoom and position.
- This wrapper prevents an older cached or not-yet-published client from failing while the updated interface becomes active.
*/

CREATE OR REPLACE FUNCTION admin_set_cover(
  p_album_id uuid,
  p_photo_id uuid,
  p_admin_password text
) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = public, extensions AS $$
  SELECT admin_set_cover(p_album_id, p_photo_id, 0::numeric, 0::numeric, 1::numeric, p_admin_password);
$$;

REVOKE EXECUTE ON FUNCTION admin_set_cover(uuid, uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION admin_set_cover(uuid, uuid, text) TO anon, authenticated;
