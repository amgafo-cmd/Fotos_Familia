import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Album = {
  id: string;
  name: string;
  description: string | null;
  position: number;
  views: number;
  cover_photo_id: string | null;
  cover_offset_x: number;
  cover_offset_y: number;
  cover_scale: number;
  created_at: string;
};

export type Photo = {
  id: string;
  album_id: string;
  title: string;
  original_path: string;
  restored_path: string | null;
  year: number | null;
  notes: string | null;
  created_at: string;
};

export async function verifyEntryPassword(password: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('verify_entry_password', { p_password: password });
  if (error) throw error;
  return Boolean(data);
}

export async function verifyAdminPassword(password: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('verify_admin_password', { p_password: password });
  if (error) throw error;
  return Boolean(data);
}

const ENTRY_KEY = 'archivo_entry_ok';
const ENTRY_PASS_KEY = 'archivo_entry_pass';
const ADMIN_KEY = 'archivo_admin_pass';

export function isEntryUnlocked(): boolean {
  return sessionStorage.getItem(ENTRY_KEY) === '1';
}

export function markEntryUnlocked(password: string): void {
  sessionStorage.setItem(ENTRY_KEY, '1');
  sessionStorage.setItem(ENTRY_PASS_KEY, password);
}

export function getStoredEntryPassword(): string | null {
  return sessionStorage.getItem(ENTRY_PASS_KEY);
}

export function getStoredAdminPassword(): string | null {
  return sessionStorage.getItem(ADMIN_KEY);
}

export function setStoredAdminPassword(password: string | null): void {
  if (password === null) sessionStorage.removeItem(ADMIN_KEY);
  else sessionStorage.setItem(ADMIN_KEY, password);
}

export function clearSession(): void {
  sessionStorage.removeItem(ENTRY_KEY);
  sessionStorage.removeItem(ENTRY_PASS_KEY);
  setStoredAdminPassword(null);
}

export function publicPhotoUrl(path: string): string {
  return `${supabaseUrl}/storage/v1/object/public/family-photos/${path}`;
}

export async function incrementSiteViews(): Promise<void> {
  const { error } = await supabase.rpc('increment_site_views');
  if (error) console.error(error);
}

export async function incrementAlbumViews(albumId: string): Promise<void> {
  const { error } = await supabase.rpc('increment_album_views', { p_album_id: albumId });
  if (error) console.error(error);
}

export async function fetchAlbums(entryPassword: string): Promise<Album[]> {
  const { data, error } = await supabase.rpc('get_albums', {
    p_entry_password: entryPassword,
  });
  if (error) throw error;
  return (data ?? []) as Album[];
}

export async function fetchPhotos(albumId: string | null, entryPassword: string): Promise<Photo[]> {
  const { data, error } = await supabase.rpc('get_photos', {
    p_album_id: albumId,
    p_entry_password: entryPassword,
  });
  if (error) throw error;
  return (data ?? []) as Photo[];
}

export async function adminCreateAlbum(name: string, position: number, adminPassword: string): Promise<Album[]> {
  const { data, error } = await supabase.rpc('admin_create_album', {
    p_name: name,
    p_position: position,
    p_admin_password: adminPassword,
  });
  if (error) throw error;
  return (data ?? []) as Album[];
}

export async function adminDeleteAlbum(albumId: string, adminPassword: string): Promise<void> {
  const { error } = await supabase.rpc('admin_delete_album', {
    p_album_id: albumId,
    p_admin_password: adminPassword,
  });
  if (error) throw error;
}

export async function adminRenameAlbum(albumId: string, name: string, adminPassword: string): Promise<void> {
  const { error } = await supabase.rpc('admin_rename_album', {
    p_album_id: albumId,
    p_name: name,
    p_admin_password: adminPassword,
  });
  if (error) throw error;
}

export async function adminDeletePhoto(photoId: string, adminPassword: string): Promise<void> {
  const { error } = await supabase.rpc('admin_delete_photo', {
    p_photo_id: photoId,
    p_admin_password: adminPassword,
  });
  if (error) throw error;
}

export async function adminSetCover(
  albumId: string,
  photoId: string,
  offsetX: number,
  offsetY: number,
  scale: number,
  adminPassword: string
): Promise<void> {
  const { error } = await supabase.rpc('admin_set_cover', {
    p_album_id: albumId,
    p_photo_id: photoId,
    p_offset_x: offsetX,
    p_offset_y: offsetY,
    p_scale: scale,
    p_admin_password: adminPassword,
  });
  if (error) throw error;
}

export async function adminChangePassword(kind: 'entry' | 'admin', newPassword: string, adminPassword: string): Promise<void> {
  const { error } = await supabase.rpc('admin_change_password', {
    p_kind: kind,
    p_new_password: newPassword,
    p_admin_password: adminPassword,
  });
  if (error) throw error;
}

export const DB_ERRORS: Record<string, string> = {
  ACCESO_DENEGADO: 'La contraseña no es correcta.',
  CONTRASENA_CORTA: 'La nueva contraseña debe tener al menos 6 caracteres.',
  FOTO_NO_ENCARPETA: 'Esa foto no pertenece a la carpeta indicada.',
  TIPO_INVALIDO: 'Tipo de contraseña no válido.',
};

export function dbErrorMessage(error: unknown): string {
  const raw =
    typeof error === 'object' && error !== null && 'message' in error
      ? String((error as { message: unknown }).message)
      : String(error);
  const code = Object.keys(DB_ERRORS).find((k) => raw.includes(k));
  return (code ? DB_ERRORS[code] : null) ?? 'No se pudo completar la operación. Inténtalo de nuevo.';
}
