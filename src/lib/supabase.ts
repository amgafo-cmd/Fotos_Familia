import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Album = {
  id: string;
  name: string;
  description: string | null;
  position: number;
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

export function publicPhotoUrl(path: string): string {
  return `${supabaseUrl}/storage/v1/object/public/family-photos/${path}`;
}
