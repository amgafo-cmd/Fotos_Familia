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
};export function publicPhotoUrl(path: string): string {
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
