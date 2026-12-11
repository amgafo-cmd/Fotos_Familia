import { useEffect, useMemo, useState } from 'react';
import {
  FolderOpen,
  Plus,
  ChevronLeft,
  Images,
  Loader2,
  Trash2,
  FolderPlus,
  Eye,
} from 'lucide-react';
import type { Album, Photo } from '@/lib/supabase';
import {
  supabase,
  incrementAlbumViews,
  incrementSiteViews,
  publicPhotoUrl,
} from '@/lib/supabase';
import PhotoCard from '@/components/PhotoCard';
import UploadPhotoModal from '@/components/UploadPhotoModal';

export default function App() {
  const [albums, setAlbums] = useState<Album[]>([]);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [selectedAlbum, setSelectedAlbum] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showUpload, setShowUpload] = useState(false);
  const [showNewAlbum, setShowNewAlbum] = useState(false);
  const [newAlbumName, setNewAlbumName] = useState('');
  const [siteViews, setSiteViews] = useState<number | null>(null);
  const [covers, setCovers] = useState<Record<string, string>>({});

  const loadAlbums = async (): Promise<Album[]> => {
    const { data, error: err } = await supabase
      .from('albums')
      .select('*')
      .order('position', { ascending: true });
    if (err) {
      console.error(err);
      setError('No se pudieron cargar las carpetas.');
      return [];
    }
    setAlbums(data ?? []);
    return data ?? [];
  };

  const loadPhotos = async (albumId: string) => {
    const { data, error: err } = await supabase
      .from('photos')
      .select('*')
      .eq('album_id', albumId)
      .order('created_at', { ascending: false });
    if (err) {
      console.error(err);
      setError('No se pudieron cargar las fotos.');
      return;
    }
    setPhotos(data ?? []);
  };

  const loadCovers = async (albumList: Album[]) => {
    if (albumList.length === 0) {
      setCovers({});
      return;
    }
    const { data, error: err } = await supabase
      .from('photos')
      .select('album_id, original_path, restored_path')
      .order('created_at', { ascending: false });
    if (err) {
      console.error(err);
      return;
    }
    const map: Record<string, string> = {};
    for (const p of data ?? []) {
      if (p.album_id && !map[p.album_id]) {
        map[p.album_id] = publicPhotoUrl(p.restored_path ?? p.original_path);
      }
    }
    setCovers(map);
  };

  useEffect(() => {
    (async () => {
      const loaded = await loadAlbums();
      await loadCovers(loaded);
      setLoading(false);
    })();
  }, []);

  useEffect(() => {
    if (selectedAlbum) {
      loadPhotos(selectedAlbum);
      const key = `viewed_album_${selectedAlbum}`;
      if (!sessionStorage.getItem(key)) {
        sessionStorage.setItem(key, '1');
        incrementAlbumViews(selectedAlbum);
        setAlbums((prev) =>
          prev.map((a) => (a.id === selectedAlbum ? { ...a, views: a.views + 1 } : a))
        );
      }
    } else {
      setPhotos([]);
      if (albums.length) loadCovers(albums);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedAlbum]);

  useEffect(() => {
    const key = 'viewed_site';
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, '1');
    (async () => {
      const { data, error: err } = await supabase.rpc('increment_site_views');
      if (err) {
        console.error(err);
        return;
      }
      if (typeof data === 'number') setSiteViews(data);
    })();
  }, []);

  const currentAlbum = useMemo(
    () => albums.find((a) => a.id === selectedAlbum) ?? null,
    [albums, selectedAlbum]
  );

  const handleCreateAlbum = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = newAlbumName.trim();
    if (!name) return;
    const { data, error: err } = await supabase
      .from('albums')
      .insert({ name, position: albums.length })
      .select()
      .single();
    if (err || !data) {
      console.error(err);
      window.alert('No se pudo crear la carpeta.');
      return;
    }
    setAlbums((prev) => [...prev, data]);
    loadCovers([data]);
    setNewAlbumName('');
    setShowNewAlbum(false);
  };

  const handleDeleteAlbum = async (album: Album) => {
    const { data: countData } = await supabase
      .from('photos')
      .select('id', { count: 'exact', head: true })
      .eq('album_id', album.id);
    const count = countData ? countData.length : 0;
    const msg =
      count > 0
        ? `La carpeta "${album.name}" tiene ${count} foto(s). Se eliminarán también. ¿Continuar?`
        : `¿Eliminar la carpeta "${album.name}"?`;
    if (!window.confirm(msg)) return;
    const { data: photosInAlbum } = await supabase
      .from('photos')
      .select('original_path, restored_path')
      .eq('album_id', album.id);
    const paths = (photosInAlbum ?? []).flatMap((p) =>
      [p.original_path, p.restored_path].filter(Boolean)
    );
    if (paths.length) {
      await supabase.storage.from('family-photos').remove(paths as string[]);
    }
    const del = await supabase.from('albums').delete().eq('id', album.id);
    if (del.error) {
      window.alert('No se pudo eliminar la carpeta.');
      return;
    }
    if (selectedAlbum === album.id) setSelectedAlbum(null);
    const remaining = await loadAlbums();
    loadCovers(remaining);
  };

  const formatViews = (n: number) => new Intl.NumberFormat('es-ES').format(n);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-amber-700" />
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {/* Cabecera */}
      <header className="border-b border-stone-300 bg-stone-900 text-stone-100">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-700">
              <Images className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-xl font-semibold">Archivo Fotográfico Familiar</h1>
              <p className="text-xs text-stone-400">Recuerdos de todas las ramas de la familia</p>
            </div>
          </div>
          {siteViews !== null && (
            <div className="flex items-center gap-1.5 rounded-full bg-stone-800 px-3 py-1.5 text-sm text-stone-200">
              <Eye className="h-4 w-4 text-amber-500" />
              <span className="font-medium">{formatViews(siteViews)}</span>
              <span className="hidden text-xs text-stone-400 sm:inline">visitas</span>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {error && (
          <p className="mb-6 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
        )}

        {!selectedAlbum ? (
          <>
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="font-display text-2xl font-semibold text-stone-900">Carpetas de familia</h2>
                <p className="text-sm text-stone-500">Elige una rama para ver sus fotografías</p>
              </div>
              <button
                onClick={() => setShowNewAlbum(true)}
                className="flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 shadow-sm hover:bg-stone-50"
              >
                <FolderPlus className="h-4 w-4" />
                <span className="hidden sm:inline">Nueva carpeta</span>
              </button>
            </div>

            {albums.length === 0 ? (
              <div className="rounded-xl border border-dashed border-stone-300 bg-white p-12 text-center">
                <FolderOpen className="mx-auto mb-3 h-10 w-10 text-stone-300" />
                <p className="text-stone-500">Todavía no hay carpetas. Crea la primera.</p>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {albums.map((album) => (
                  <div
                    key={album.id}
                    className="group cursor-pointer overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                    onClick={() => setSelectedAlbum(album.id)}
                  >
                    <div className="relative flex h-28 items-center justify-center bg-gradient-to-br from-stone-100 to-stone-200">
                      {covers[album.id] ? (
                        <>
                          <img
                            src={covers[album.id]}
                            alt={album.name}
                            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                            loading="lazy"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-stone-900/30 to-transparent" />
                        </>
                      ) : (
                        <FolderOpen className="h-10 w-10 text-amber-700/70 transition group-hover:scale-110" />
                      )}
                      <span className="absolute bottom-2 right-2 flex items-center gap-1 rounded-full bg-stone-900/70 px-2 py-0.5 text-[11px] font-medium text-stone-100">
                        <Eye className="h-3 w-3" />
                        {formatViews(album.views)}
                      </span>
                    </div>
                    <div className="flex items-start justify-between p-4">
                      <div className="min-w-0">
                        <h3 className="truncate font-medium text-stone-900">{album.name}</h3>
                        {album.description && (
                          <p className="truncate text-sm text-stone-500">{album.description}</p>
                        )}
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteAlbum(album);
                        }}
                        className="rounded-full p-1.5 text-stone-300 transition hover:bg-red-50 hover:text-red-600"
                        aria-label={`Eliminar carpeta ${album.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : (
          <>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setSelectedAlbum(null)}
                  className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-stone-600 hover:bg-stone-200"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Carpetas
                </button>
                <div>
                  <h2 className="font-display text-2xl font-semibold text-stone-900">{currentAlbum?.name}</h2>
                  <p className="text-sm text-stone-500">
                    {photos.length} {photos.length === 1 ? 'foto' : 'fotos'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowUpload(true)}
                className="flex items-center gap-2 rounded-lg bg-amber-700 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-amber-800"
              >
                <Plus className="h-4 w-4" />
                Añadir foto
              </button>
            </div>

            {photos.length === 0 ? (
              <div className="rounded-xl border border-dashed border-stone-300 bg-white p-12 text-center">
                <Images className="mx-auto mb-3 h-10 w-10 text-stone-300" />
                <p className="text-stone-500">Esta carpeta todavía no tiene fotos.</p>
                <button
                  onClick={() => setShowUpload(true)}
                  className="mt-4 inline-flex items-center gap-2 rounded-lg bg-amber-700 px-4 py-2 text-sm font-medium text-white hover:bg-amber-800"
                >
                  <Plus className="h-4 w-4" />
                  Subir la primera
                </button>
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {photos.map((photo) => (
                  <PhotoCard key={photo.id} photo={photo} onChanged={() => loadPhotos(selectedAlbum)} />
                ))}
              </div>
            )}
          </>
        )}
      </main>

      <footer className="border-t border-stone-200 py-6 text-center text-xs text-stone-400">
        Archivo Familiar · Las fotos se guardan de forma segura
      </footer>

      {showUpload && selectedAlbum && currentAlbum && (
        <UploadPhotoModal
          albumId={selectedAlbum}
          albumName={currentAlbum.name}
          onClose={() => setShowUpload(false)}
          onUploaded={() => loadPhotos(selectedAlbum)}
        />
      )}

      {showNewAlbum && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 p-4" onClick={() => setShowNewAlbum(false)}>
          <div
            className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="mb-4 text-xl font-semibold text-stone-900">Nueva carpeta de familia</h2>
            <form onSubmit={handleCreateAlbum} className="space-y-4">
              <input
                type="text"
                value={newAlbumName}
                onChange={(e) => setNewAlbumName(e.target.value)}
                placeholder="Nombre de la rama familiar, ej.: Rama Ramírez"
                autoFocus
                className="w-full rounded-lg border border-stone-300 px-3 py-2 focus:border-amber-600 focus:outline-none focus:ring-1 focus:ring-amber-600"
              />
              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setShowNewAlbum(false)} className="rounded-lg px-4 py-2 text-sm font-medium text-stone-600 hover:bg-stone-100">
                  Cancelar
                </button>
                <button type="submit" className="rounded-lg bg-amber-700 px-4 py-2 text-sm font-medium text-white hover:bg-amber-800">
                  Crear
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
