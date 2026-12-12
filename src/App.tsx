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
  ShieldCheck,
  LogOut,
  KeyRound,
  Pencil,
} from 'lucide-react';
import type { Album, Photo } from '@/lib/supabase';
import {
  supabase,
  publicPhotoUrl,
  incrementAlbumViews,
  incrementSiteViews,
  fetchAlbums,
  fetchPhotos,
  adminCreateAlbum,
  adminDeleteAlbum,
  adminRenameAlbum,
  adminChangePassword,
  verifyAdminPassword,
  getStoredAdminPassword,
  setStoredAdminPassword,
  isEntryUnlocked,
  markEntryUnlocked,
  getStoredEntryPassword,
  clearSession,
  dbErrorMessage,
} from '@/lib/supabase';
import EntryGate from '@/components/EntryGate';
import PhotoCard from '@/components/PhotoCard';
import UploadPhotoModal from '@/components/UploadPhotoModal';
import CoverEditor from '@/components/CoverEditor';
import { buildCoverUrl } from '@/lib/covers';

export default function App() {
  const [entryOk, setEntryOk] = useState(isEntryUnlocked());
  const [showDisclaimer, setShowDisclaimer] = useState(false);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [allPhotos, setAllPhotos] = useState<Photo[]>([]);
  const [selectedAlbum, setSelectedAlbum] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showUpload, setShowUpload] = useState(false);
  const [showNewAlbum, setShowNewAlbum] = useState(false);
  const [newAlbumName, setNewAlbumName] = useState('');
  const [siteViews, setSiteViews] = useState<number | null>(null);
  const [covers, setCovers] = useState<Record<string, string>>({});
  const [isAdmin, setIsAdmin] = useState(false);
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [adminError, setAdminError] = useState<string | null>(null);
  const [adminPassInput, setAdminPassInput] = useState('');
  const [renameAlbum, setRenameAlbum] = useState<Album | null>(null);
  const [renameName, setRenameName] = useState('');
  const [confirmDeleteAlbum, setConfirmDeleteAlbum] = useState<Album | null>(null);
  const [photoCount, setPhotoCount] = useState(0);
  const [coverEditor, setCoverEditor] = useState<{ albumId: string; photo: Photo } | null>(null);
  const [changePwKind, setChangePwKind] = useState<'entry' | 'admin' | null>(null);
  const [newPw, setNewPw] = useState('');
  const [pwMessage, setPwMessage] = useState<string | null>(null);

  const adminPassword = getStoredAdminPassword();

  const refreshAll = async (entryPassword: string | null) => {
    if (!entryPassword) return;
    try {
      const [albumList, photoList] = await Promise.all([
        fetchAlbums(entryPassword),
        fetchPhotos(null, entryPassword),
      ]);
      setAlbums(albumList);
      setAllPhotos(photoList);
      buildCovers(albumList, photoList);
    } catch (err) {
      console.error(err);
    }
  };

  const buildCovers = (albumList: Album[], photoList: Photo[]) => {
    const map: Record<string, string> = {};
    for (const a of albumList) {
      const url = buildCoverUrl(a, photoList);
      if (url) map[a.id] = url;
    }
    setCovers(map);
  };

  useEffect(() => {
    if (!entryOk) {
      setLoading(false);
      return;
    }
    (async () => {
      const entryPassword = getStoredEntryPassword() ?? 'familia2026';
      try {
        const [albumList, photoList] = await Promise.all([
          fetchAlbums(entryPassword),
          fetchPhotos(null, entryPassword),
        ]);
        setAlbums(albumList);
        setAllPhotos(photoList);
        buildCovers(albumList, photoList);
      } catch (err) {
        console.error(err);
        setError('No se pudo cargar el archivo. Vuelve a entrar.');
        clearSession();
        setEntryOk(false);
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entryOk]);

  useEffect(() => {
    if (selectedAlbum) {
      setPhotos(allPhotos.filter((p) => p.album_id === selectedAlbum));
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
      if (albums.length) buildCovers(albums, allPhotos);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedAlbum, allPhotos]);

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

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminError(null);
    try {
      const ok = await verifyAdminPassword(adminPassInput);
      if (ok) {
        setStoredAdminPassword(adminPassInput);
        setIsAdmin(true);
        setShowAdminLogin(false);
        setAdminPassInput('');
      } else {
        setAdminError('Contraseña de administrador incorrecta.');
      }
    } catch (err) {
      console.error(err);
      setAdminError('No se pudo verificar. Inténtalo de nuevo.');
    }
  };

  const handleAdminLogout = () => {
    setStoredAdminPassword(null);
    setIsAdmin(false);
    setShowAdminPanel(false);
  };

  const handleCreateAlbum = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = newAlbumName.trim();
    if (!name) return;
    if (!adminPassword) {
      setShowAdminLogin(true);
      return;
    }
    try {
      const created = await adminCreateAlbum(name, albums.length, adminPassword);
      setAlbums((prev) => [...prev, ...created]);
      setNewAlbumName('');
      setShowNewAlbum(false);
    } catch (err) {
      console.error(err);
      setAdminError(dbErrorMessage(err));
      setShowNewAlbum(false);
      setShowAdminLogin(true);
    }
  };

  const handleRenameAlbum = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameAlbum || !adminPassword) return;
    const name = renameName.trim();
    if (!name) return;
    try {
      await adminRenameAlbum(renameAlbum.id, name, adminPassword);
      setAlbums((prev) => prev.map((a) => (a.id === renameAlbum.id ? { ...a, name } : a)));
      setRenameAlbum(null);
    } catch (err) {
      console.error(err);
      window.alert(dbErrorMessage(err));
    }
  };

  const handleConfirmDeleteAlbum = async () => {
    if (!confirmDeleteAlbum || !adminPassword) return;
    try {
      const photoList = allPhotos.filter((p) => p.album_id === confirmDeleteAlbum.id);
      const paths = photoList.flatMap((p) =>
        [p.original_path, p.restored_path].filter(Boolean)
      );
      if (paths.length) {
        await supabase.storage.from('family-photos').remove(paths as string[]);
      }
      await adminDeleteAlbum(confirmDeleteAlbum.id, adminPassword);
      if (selectedAlbum === confirmDeleteAlbum.id) setSelectedAlbum(null);
      setConfirmDeleteAlbum(null);
      await refreshAll(getStoredEntryPassword() ?? 'familia2026');
    } catch (err) {
      console.error(err);
      window.alert(dbErrorMessage(err));
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!changePwKind || !adminPassword) return;
    try {
      await adminChangePassword(changePwKind, newPw, adminPassword);
      if (changePwKind === 'admin') {
        setStoredAdminPassword(newPw);
        setIsAdmin(true);
      }
      setPwMessage('Contraseña actualizada correctamente.');
      setNewPw('');
      setChangePwKind(null);
    } catch (err) {
      console.error(err);
      window.alert(dbErrorMessage(err));
    }
  };

  const formatViews = (n: number) => new Intl.NumberFormat('es-ES').format(n);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-amber-700" />
      </div>
    );
  }

  if (!entryOk) {
    return (
      <EntryGate
        onUnlocked={(password) => {
          markEntryUnlocked(password);
          setEntryOk(true);
          setShowDisclaimer(true);
        }}
      />
    );
  }

  return (
    <>
      {showDisclaimer && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-stone-950/75 px-4 py-6">
          <div
            className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl sm:p-8"
            role="dialog"
            aria-modal="true"
            aria-labelledby="disclaimer-title"
          >
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-amber-700">
              Antes de entrar
            </p>
            <h2 id="disclaimer-title" className="font-display text-2xl font-semibold text-stone-900">
              Sobre la restauración de las fotografías
            </h2>
            <p className="mt-4 text-base leading-7 text-stone-600">
              Se han intentado mejorar las fotos retocándolas una a una. Es posible que en las fotos menos nítidas el retoque haya sido excesivo y cambie los gestos de algunas personas. Aquellos que detectéis me indicáis a{' '}
              <a
                href="mailto:amgafo@hotmail.com"
                className="font-semibold text-amber-800 underline decoration-amber-300 underline-offset-2 hover:text-amber-900"
              >
                amgafo@hotmail.com
              </a>{' '}
              e intentaré darle un enfoque más preciso si es posible.
            </p>
            <button
              onClick={() => setShowDisclaimer(false)}
              className="mt-6 w-full rounded-lg bg-amber-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-amber-800"
            >
              Entrar al álbum
            </button>
          </div>
        </div>
      )}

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
          <div className="flex items-center gap-2">
            {siteViews !== null && (
              <div className="hidden items-center gap-1.5 rounded-full bg-stone-800 px-3 py-1.5 text-sm text-stone-200 sm:flex">
                <Eye className="h-4 w-4 text-amber-500" />
                <span className="font-medium">{formatViews(siteViews)}</span>
                <span className="hidden text-xs text-stone-400 md:inline">visitas</span>
              </div>
            )}
            {isAdmin ? (
              <>
                <button
                  onClick={() => setShowAdminPanel(true)}
                  className="flex items-center gap-1.5 rounded-full bg-amber-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-amber-600"
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span className="hidden sm:inline">Administración</span>
                </button>
                <button
                  onClick={handleAdminLogout}
                  className="flex items-center gap-1.5 rounded-full bg-stone-800 px-3 py-1.5 text-sm text-stone-200 hover:bg-stone-700"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="hidden sm:inline">Salir admin</span>
                </button>
              </>
            ) : (
              <button
                onClick={() => {
                  setAdminError(null);
                  setAdminPassInput('');
                  setShowAdminLogin(true);
                }}
                className="flex items-center gap-1.5 rounded-full bg-stone-800 px-3 py-1.5 text-sm text-stone-200 hover:bg-stone-700"
              >
                <KeyRound className="h-4 w-4" />
                <span className="hidden sm:inline">Admin</span>
              </button>
            )}
          </div>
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
                {albums.map((album) => {
                  const albumPhotoCount = allPhotos.filter((p) => p.album_id === album.id).length;
                  const hasCover = Boolean(covers[album.id]);

                  return (
                    <div
                      key={album.id}
                      className="group cursor-pointer overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                      onClick={() => setSelectedAlbum(album.id)}
                    >
                      <div className="relative aspect-[4/3] overflow-hidden bg-gradient-to-br from-stone-100 to-stone-200">
                        {hasCover ? (
                          <>
                            <img
                              src={covers[album.id]}
                              alt={album.name}
                              className="absolute inset-0 h-full w-full object-cover transition-transform duration-300"
                              style={{
                                transform: `translate(${album.cover_offset_x ?? 0}%, ${album.cover_offset_y ?? 0}%) scale(${Math.max(1, album.cover_scale ?? 1)})`,
                                transformOrigin: 'center center',
                              }}
                              loading="lazy"
                            />
                            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-stone-950/85 via-stone-900/20 to-transparent" />
                            <div className="absolute inset-x-0 bottom-0 px-4 pb-4 pt-12">
                              <h3 className="truncate font-display text-lg font-semibold leading-tight text-white drop-shadow-md">
                                {album.name}
                              </h3>
                            </div>
                          </>
                        ) : (
                          <FolderOpen className="absolute left-1/2 top-1/2 h-10 w-10 -translate-x-1/2 -translate-y-1/2 text-amber-700/70 transition group-hover:scale-110" />
                        )}
                        <span className="absolute bottom-3 right-3 flex items-center gap-1 rounded-full bg-stone-900/75 px-2 py-0.5 text-[11px] font-medium text-stone-100">
                          <Eye className="h-3 w-3" />
                          {formatViews(album.views)}
                        </span>
                      </div>
                      <div className="flex min-h-[68px] items-center justify-between gap-3 p-4">
                        <div className="min-w-0">
                          {!hasCover && <h3 className="truncate font-medium text-stone-900">{album.name}</h3>}
                          <p className="text-sm text-stone-500">
                            {albumPhotoCount} {albumPhotoCount === 1 ? 'foto' : 'fotos'}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          {isAdmin && (
                            <>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setRenameAlbum(album);
                                  setRenameName(album.name);
                                }}
                                className="rounded-full p-1.5 text-stone-300 transition hover:bg-amber-50 hover:text-amber-700"
                                aria-label={`Renombrar carpeta ${album.name}`}
                                title="Renombrar carpeta"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setConfirmDeleteAlbum(album);
                                  setPhotoCount(albumPhotoCount);
                                }}
                                className="rounded-full p-1.5 text-stone-300 transition hover:bg-red-50 hover:text-red-600"
                                aria-label={`Eliminar carpeta ${album.name}`}
                                title="Eliminar carpeta"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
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
                  <div className="flex items-center gap-3 text-sm text-stone-500">
                    <span>
                      {photos.length} {photos.length === 1 ? 'foto' : 'fotos'}
                    </span>
                    <span className="flex items-center gap-1">
                      <Eye className="h-3.5 w-3.5" />
                      {formatViews(currentAlbum?.views ?? 0)} visitas
                    </span>
                  </div>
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
                  <PhotoCard
                    key={photo.id}
                    photo={photo}
                    albumId={selectedAlbum}
                    isAdmin={isAdmin}
                    isCover={currentAlbum?.cover_photo_id === photo.id}
                    onChanged={() => refreshAll(getStoredEntryPassword() ?? '')}
                    onEditCover={() => setCoverEditor({ albumId: selectedAlbum, photo })}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </main>

      <footer className="border-t border-stone-200 py-6 text-center text-xs text-stone-400">
        Archivo Familiar · Las fotos se guardan de forma segura
      </footer>

      {coverEditor && currentAlbum && (
        <CoverEditor
          albumId={coverEditor.albumId}
          photoId={coverEditor.photo.id}
          imageUrl={publicPhotoUrl(
            coverEditor.photo.restored_path ?? coverEditor.photo.original_path
          )}
          title={coverEditor.photo.title}
          onClose={() => setCoverEditor(null)}
          onSaved={() => refreshAll(getStoredEntryPassword() ?? '')}
        />
      )}

      {showUpload && selectedAlbum && currentAlbum && (
        <UploadPhotoModal
          albumId={selectedAlbum}
          albumName={currentAlbum.name}
          onClose={() => setShowUpload(false)}
          onUploaded={() => refreshAll(getStoredEntryPassword() ?? '')}
        />
      )}

      {showNewAlbum && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 p-4" onClick={() => setShowNewAlbum(false)}>
          <div
            className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="mb-4 text-xl font-semibold text-stone-900">Nueva carpeta de familia</h2>
            {!isAdmin && (
              <p className="mb-3 text-sm text-amber-700">
                Solo un administrador puede crear carpetas. Te pedirá la contraseña de administrador.
              </p>
            )}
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

      {showAdminLogin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 p-4" onClick={() => setShowAdminLogin(false)}>
          <div
            className="w-full max-w-sm rounded-xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="mb-4 text-xl font-semibold text-stone-900">Acceso de administrador</h2>
            <form onSubmit={handleAdminLogin} className="space-y-4">
              <input
                type="password"
                value={adminPassInput}
                onChange={(e) => setAdminPassInput(e.target.value)}
                placeholder="Contraseña de administrador"
                autoFocus
                className="w-full rounded-lg border border-stone-300 px-3 py-2 focus:border-amber-600 focus:outline-none focus:ring-1 focus:ring-amber-600"
              />
              {adminError && <p className="text-sm text-red-600">{adminError}</p>}
              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setShowAdminLogin(false)} className="rounded-lg px-4 py-2 text-sm font-medium text-stone-600 hover:bg-stone-100">
                  Cancelar
                </button>
                <button type="submit" className="rounded-lg bg-amber-700 px-4 py-2 text-sm font-medium text-white hover:bg-amber-800">
                  Entrar como admin
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {renameAlbum && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 p-4" onClick={() => setRenameAlbum(null)}>
          <div
            className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="mb-4 text-xl font-semibold text-stone-900">Renombrar carpeta</h2>
            <form onSubmit={handleRenameAlbum} className="space-y-4">
              <input
                type="text"
                value={renameName}
                onChange={(e) => setRenameName(e.target.value)}
                autoFocus
                className="w-full rounded-lg border border-stone-300 px-3 py-2 focus:border-amber-600 focus:outline-none focus:ring-1 focus:ring-amber-600"
              />
              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setRenameAlbum(null)} className="rounded-lg px-4 py-2 text-sm font-medium text-stone-600 hover:bg-stone-100">
                  Cancelar
                </button>
                <button type="submit" className="rounded-lg bg-amber-700 px-4 py-2 text-sm font-medium text-white hover:bg-amber-800">
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {confirmDeleteAlbum && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 p-4" onClick={() => setConfirmDeleteAlbum(null)}>
          <div
            className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="mb-2 text-xl font-semibold text-stone-900">Eliminar carpeta</h2>
            <p className="mb-4 text-sm text-stone-500">
              {photoCount > 0
                ? `La carpeta "${confirmDeleteAlbum.name}" tiene ${photoCount} foto(s). Se eliminarán también. Esta acción no se puede deshacer.`
                : `¿Eliminar la carpeta "${confirmDeleteAlbum.name}"? Esta acción no se puede deshacer.`}
            </p>
            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => setConfirmDeleteAlbum(null)} className="rounded-lg px-4 py-2 text-sm font-medium text-stone-600 hover:bg-stone-100">
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteAlbum}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
              >
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}

      {showAdminPanel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 p-4" onClick={() => setShowAdminPanel(false)}>
          <div
            className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="mb-4 text-xl font-semibold text-stone-900">Administración</h2>
            {pwMessage && <p className="mb-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{pwMessage}</p>}
            <p className="mb-4 text-sm text-stone-500">
              Desde aquí puedes cambiar las contraseñas de entrada y de administrador.
            </p>
            <div className="space-y-3">
              <button
                onClick={() => { setChangePwKind('entry'); setNewPw(''); }}
                className="w-full rounded-lg border border-stone-300 px-4 py-2 text-left text-sm font-medium text-stone-700 hover:bg-stone-50"
              >
                Cambiar la contraseña de entrada
              </button>
              <button
                onClick={() => { setChangePwKind('admin'); setNewPw(''); }}
                className="w-full rounded-lg border border-stone-300 px-4 py-2 text-left text-sm font-medium text-stone-700 hover:bg-stone-50"
              >
                Cambiar la contraseña de administrador
              </button>
            </div>
            {changePwKind && (
              <form onSubmit={handleChangePassword} className="mt-4 space-y-3">
                <p className="text-sm font-medium text-stone-700">
                  {changePwKind === 'entry' ? 'Nueva contraseña de entrada' : 'Nueva contraseña de administrador'}
                </p>
                <input
                  type="password"
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  autoFocus
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 focus:border-amber-600 focus:outline-none focus:ring-1 focus:ring-amber-600"
                />
                <div className="flex justify-end gap-3">
                  <button type="button" onClick={() => setChangePwKind(null)} className="rounded-lg px-4 py-2 text-sm font-medium text-stone-600 hover:bg-stone-100">
                    Cancelar
                  </button>
                  <button type="submit" className="rounded-lg bg-amber-700 px-4 py-2 text-sm font-medium text-white hover:bg-amber-800">
                    Guardar
                  </button>
                </div>
              </form>
            )}
            <div className="mt-6 flex justify-end">
              <button onClick={() => setShowAdminPanel(false)} className="rounded-lg px-4 py-2 text-sm font-medium text-stone-600 hover:bg-stone-100">
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
    </>
  );
}
