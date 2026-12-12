import { useEffect, useRef, useState } from 'react';
import { Loader2, Move, ZoomIn, ZoomOut, Check, X } from 'lucide-react';
import { adminSetCover, dbErrorMessage, getStoredAdminPassword } from '@/lib/supabase';

type Props = {
  albumId: string;
  photoId: string;
  imageUrl: string;
  title: string;
  onClose: () => void;
  onSaved: () => void;
};

const MIN_SCALE = 1;
const MAX_SCALE = 3;

export default function CoverEditor({ albumId, photoId, imageUrl, title, onClose, onSaved }: Props) {
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef<{ px: number; py: number; ox: number; oy: number } | null>(null);
  const frameRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prevent = (e: WheelEvent) => e.preventDefault();
    document.addEventListener('wheel', prevent, { passive: false });
    return () => document.removeEventListener('wheel', prevent);
  }, []);

  const clampOffset = (x: number, y: number, s: number) => {
    const limit = (s - 1) * 50;
    return {
      x: Math.min(limit, Math.max(-limit, x)),
      y: Math.min(limit, Math.max(-limit, y)),
    };
  };

  const applyScale = (next: number) => {
    const clamped = Math.min(MAX_SCALE, Math.max(MIN_SCALE, next));
    setScale(clamped);
    setOffset((prev) => clampOffset(prev.x, prev.y, clamped));
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (scale <= MIN_SCALE) return;
    setDragging(true);
    dragStart.current = { px: e.clientX, py: e.clientY, ox: offset.x, oy: offset.y };
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || !dragStart.current || !frameRef.current) return;
    const rect = frameRef.current.getBoundingClientRect();
    const dx = ((e.clientX - dragStart.current.px) / rect.width) * 100;
    const dy = ((e.clientY - dragStart.current.py) / rect.height) * 100;
    setOffset(clampOffset(dragStart.current.ox + dx, dragStart.current.oy + dy, scale));
  };

  const endDrag = () => {
    setDragging(false);
    dragStart.current = null;
  };

  const handleSave = async () => {
    const adminPassword = getStoredAdminPassword();
    if (!adminPassword) {
      onClose();
      return;
    }
    setSaveError(null);
    setSaving(true);
    try {
      await adminSetCover(albumId, photoId, offset.x, offset.y, scale, adminPassword);
      onSaved();
      onClose();
    } catch (err) {
      console.error(err);
      setSaveError(dbErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-stone-900/80 p-4" onClick={onClose}>
      <div
        className="w-full max-w-lg rounded-xl bg-white p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="mb-1 text-lg font-semibold text-stone-900">Ajustar portada</h2>
        <p className="mb-4 text-sm text-stone-500">
          Arrastra la imagen para centrarla y usa el zoom para ampliarla o reducirla. Foto: {title}
        </p>

        <div
          ref={frameRef}
          className={`relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-stone-200 ${scale > MIN_SCALE ? (dragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-default'}`}
          style={{ touchAction: scale > MIN_SCALE ? 'none' : 'pan-y' }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerLeave={endDrag}
        >
          <img
            src={imageUrl}
            alt={title}
            draggable={false}
            className="absolute inset-0 h-full w-full object-cover"
            style={{
              transform: `translate(${offset.x}%, ${offset.y}%) scale(${scale})`,
              transition: dragging ? 'none' : 'transform 0.15s ease-out',
            }}
          />
        </div>

        <div className="mt-4 flex items-center gap-3">
          <button
            onClick={() => applyScale(scale - 0.25)}
            disabled={scale <= MIN_SCALE}
            className="rounded-full p-2 text-stone-600 hover:bg-stone-100 disabled:opacity-40"
            aria-label="Reducir"
          >
            <ZoomOut className="h-5 w-5" />
          </button>
          <input
            type="range"
            min={MIN_SCALE}
            max={MAX_SCALE}
            step={0.05}
            value={scale}
            onChange={(e) => applyScale(Number(e.target.value))}
            className="h-2 w-full accent-amber-700"
            aria-label="Zoom de la portada"
          />
          <button
            onClick={() => applyScale(scale + 0.25)}
            disabled={scale >= MAX_SCALE}
            className="rounded-full p-2 text-stone-600 hover:bg-stone-100 disabled:opacity-40"
            aria-label="Ampliar"
          >
            <ZoomIn className="h-5 w-5" />
          </button>
        </div>

        {saveError && (
          <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {saveError}
          </p>
        )}

        <div className="mt-4 flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-xs text-stone-400">
            <Move className="h-3.5 w-3.5" />
            {scale > MIN_SCALE ? 'Arrastra para mover' : 'Amplía para poder mover'}
          </span>
          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium text-stone-600 hover:bg-stone-100"
            >
              <X className="h-4 w-4" />
              Cancelar
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-1.5 rounded-lg bg-amber-700 px-4 py-2 text-sm font-medium text-white hover:bg-amber-800 disabled:opacity-50"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
              Guardar portada
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
