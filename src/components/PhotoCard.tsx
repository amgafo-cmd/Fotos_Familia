import { useState } from 'react';
import { X, Trash2, ZoomIn, ImageIcon } from 'lucide-react';
import type { Photo } from '@/lib/supabase';
import {
  supabase,
  publicPhotoUrl,
  adminDeletePhoto,
  adminSetCover,
  getStoredAdminPassword,
} from '@/lib/supabase';
import BeforeAfterSlider from './BeforeAfterSlider';

type Props = {
  photo: Photo;
  albumId: string;
  isAdmin: boolean;
  isCover: boolean;
  onChanged: () => void;
  onCoverChanged: () => void;
};

export default function PhotoCard({ photo, albumId, isAdmin, isCover, onChanged, onCoverChanged }: Props) {
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [settingCover, setSettingCover] = useState(false);
  const hasRestored = Boolean(photo.restored_path);

  const handleDelete = async () => {
    const adminPassword = getStoredAdminPassword();
    if (!adminPassword) return;
    if (!window.confirm(`¿Eliminar la foto "${photo.title}"? Esta acción no se puede deshacer.`)) return;
    setDeleting(true);
    try {
      const paths = [photo.original_path, photo.restored_path].filter(Boolean) as string[];
      if (paths.length) {
        await supabase.storage.from('family-photos').remove(paths);
      }
      await adminDeletePhoto(photo.id, adminPassword);
      onChanged();
    } catch (err) {
      console.error(err);
      window.alert('No se pudo eliminar la foto.');
    } finally {
      setDeleting(false);
    }
  };

  const handleSetCover = async () => {
    const adminPassword = getStoredAdminPassword();
    if (!adminPassword) return;
    setSettingCover(true);
    try {
      await adminSetCover(albumId, photo.id, adminPassword);
      onCoverChanged();
    } catch (err) {
      console.error(err);
      window.alert('No se pudo poner la foto como portada.');
    } finally {
      setSettingCover(false);
    }
  };

  return (
    <>
      <div className="group overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm transition hover:shadow-md">
        <button
          className="relative block h-48 w-full overflow-hidden bg-stone-200"
          onClick={() => setOpen(true)}
          aria-label={`Abrir ${photo.title}`}
        >
          <img
            src={publicPhotoUrl(hasRestored ? photo.restored_path! : photo.original_path)}
            alt={photo.title}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
            loading="lazy"
          />
          {isCover && (
            <span className="absolute left-2 top-2 rounded-full bg-amber-600/90 px-2 py-0.5 text-[11px] font-medium text-white">
              Portada
            </span>
          )}
          {hasRestored && (
            <span className="absolute right-2 top-2 flex items-center gap-1 rounded-full bg-emerald-800/85 px-2 py-0.5 text-[11px] text-emerald-50">
              <ZoomIn className="h-3 w-3" />
              Comparar
            </span>
          )}
        </button>
        <div className="p-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="truncate font-medium text-stone-900">{photo.title}</h3>
              <p className="text-sm text-stone-500">
                {photo.year ?? 'Año desconocido'}
                {photo.notes ? ` · ${photo.notes}` : ''}
              </p>
            </div>
            {isAdmin && (
              <div className="flex shrink-0 items-center gap-1">
                {!isCover && (
                  <button
                    onClick={handleSetCover}
                    disabled={settingCover}
                    className="rounded-full p-1.5 text-stone-400 transition hover:bg-amber-50 hover:text-amber-700 disabled:opacity-50"
                    aria-label="Usar como portada de la carpeta"
                    title="Usar como portada de la carpeta"
                  >
                    <ImageIcon className="h-4 w-4" />
                  </button>
                )}
                <button
                  onClick={handleDelete}
                  disabled={deleting}
                  className="rounded-full p-1.5 text-stone-300 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                  aria-label="Eliminar foto"
                  title="Eliminar foto"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/80 p-4" onClick={() => setOpen(false)}>
          <div
            className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-xl bg-white p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between">
              <div>
                <h2 className="text-xl font-semibold text-stone-900">{photo.title}</h2>
                <p className="text-sm text-stone-500">
                  {photo.year ?? 'Año desconocido'}
                  {photo.notes ? ` · ${photo.notes}` : ''}
                </p>
              </div>
              <button onClick={() => setOpen(false)} className="rounded-full p-2 text-stone-400 hover:bg-stone-100 hover:text-stone-700" aria-label="Cerrar">
                <X className="h-5 w-5" />
              </button>
            </div>

            {hasRestored ? (
              <BeforeAfterSlider
                originalUrl={publicPhotoUrl(photo.original_path)}
                restoredUrl={publicPhotoUrl(photo.restored_path!)}
                title={photo.title}
              />
            ) : (
              <img
                src={publicPhotoUrl(photo.original_path)}
                alt={photo.title}
                className="max-h-[70vh] w-full rounded-lg object-contain"
              />
            )}
          </div>
        </div>
      )}
    </>
  );
}
