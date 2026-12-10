import { useState } from 'react';
import { X, Upload, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import BeforeAfterSlider from './BeforeAfterSlider';

type Props = {
  albumId: string;
  albumName: string;
  onClose: () => void;
  onUploaded: () => void;
};

export default function UploadPhotoModal({ albumId, albumName, onClose, onUploaded }: Props) {
  const [title, setTitle] = useState('');
  const [year, setYear] = useState('');
  const [notes, setNotes] = useState('');
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [restoredFile, setRestoredFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!originalFile) {
      setError('Selecciona la foto original.');
      return;
    }
    setSaving(true);
    try {
      const slug = crypto.randomUUID();
      const originalPath = `original/${slug}-${originalFile.name.replace(/[^\w.-]/g, '_')}`;
      const up1 = await supabase.storage.from('family-photos').upload(originalPath, originalFile);
      if (up1.error) throw up1.error;

      let restoredPath: string | null = null;
      if (restoredFile) {
        restoredPath = `restored/${slug}-${restoredFile.name.replace(/[^\w.-]/g, '_')}`;
        const up2 = await supabase.storage.from('family-photos').upload(restoredPath, restoredFile);
        if (up2.error) throw up2.error;
      }

      const ins = await supabase.from('photos').insert({
        album_id: albumId,
        title: title.trim() || 'Sin título',
        original_path: originalPath,
        restored_path: restoredPath,
        year: year ? Number(year) : null,
        notes: notes.trim() || null,
      });
      if (ins.error) throw ins.error;

      onUploaded();
      onClose();
    } catch (err) {
      console.error(err);
      setError('No se pudo subir la foto. Inténtalo de nuevo.');
    } finally {
      setSaving(false);
    }
  };

  const previewUrl = (file: File | null) => (file ? URL.createObjectURL(file) : null);

  const originalPreview = previewUrl(originalFile);
  const restoredPreview = previewUrl(restoredFile);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 p-4" onClick={onClose}>
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-start justify-between">
          <div>
            <h2 className="text-xl font-semibold text-stone-900">Añadir foto</h2>
            <p className="text-sm text-stone-500">Carpeta: {albumName}</p>
          </div>
          <button onClick={onClose} className="rounded-full p-2 text-stone-400 hover:bg-stone-100 hover:text-stone-700" aria-label="Cerrar">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-stone-700">Título de la foto</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej.: Abuelo José en el pueblo, 1932"
              className="w-full rounded-lg border border-stone-300 px-3 py-2 focus:border-amber-600 focus:outline-none focus:ring-1 focus:ring-amber-600"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-stone-700">Foto original (escaneada)</label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setOriginalFile(e.target.files?.[0] ?? null)}
                className="w-full text-sm text-stone-600 file:mr-3 file:rounded-lg file:border-0 file:bg-stone-800 file:px-4 file:py-2 file:text-sm file:text-white hover:file:bg-stone-700"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-stone-700">
                Versión restaurada <span className="font-normal text-stone-400">(opcional)</span>
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setRestoredFile(e.target.files?.[0] ?? null)}
                className="w-full text-sm text-stone-600 file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-700 file:px-4 file:py-2 file:text-sm file:text-white hover:file:bg-emerald-600"
              />
            </div>
          </div>

          {originalPreview && (
            <div className="rounded-lg border border-stone-200 bg-stone-50 p-3">
              <p className="mb-2 text-xs font-medium uppercase tracking-wide text-stone-500">Vista previa del comparador</p>
              <BeforeAfterSlider
                originalUrl={originalPreview}
                restoredUrl={restoredPreview ?? originalPreview}
                title={title}
              />
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-stone-700">Año <span className="font-normal text-stone-400">(opcional)</span></label>
              <input
                type="number"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                placeholder="1932"
                min={1800}
                max={2100}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 focus:border-amber-600 focus:outline-none focus:ring-1 focus:ring-amber-600"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-stone-700">Notas <span className="font-normal text-stone-400">(opcional)</span></label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Quiénes aparecen, dónde…"
                className="w-full rounded-lg border border-stone-300 px-3 py-2 focus:border-amber-600 focus:outline-none focus:ring-1 focus:ring-amber-600"
              />
            </div>
          </div>

          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="rounded-lg px-4 py-2 text-sm font-medium text-stone-600 hover:bg-stone-100">
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 rounded-lg bg-amber-700 px-4 py-2 text-sm font-medium text-white hover:bg-amber-800 disabled:opacity-50"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              {saving ? 'Subiendo…' : 'Subir foto'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
