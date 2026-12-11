import type { Album, Photo } from './supabase';
import { publicPhotoUrl } from './supabase';

export function buildCoverUrl(album: Album, photoList: Photo[]): string | null {
  if (album.cover_photo_id) {
    const chosen = photoList.find((p) => p.id === album.cover_photo_id);
    if (chosen) return publicPhotoUrl(chosen.restored_path ?? chosen.original_path);
  }
  const albumPhotos = photoList
    .filter((p) => p.album_id === album.id)
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
  if (albumPhotos[0]) return publicPhotoUrl(albumPhotos[0].restored_path ?? albumPhotos[0].original_path);
  return null;
}
