import { useCallback, useRef, useState } from 'react';
import { MoveHorizontal, Image as ImageIcon, Sparkles } from 'lucide-react';

type Props = {
  originalUrl: string;
  restoredUrl: string;
  title?: string;
};

export default function BeforeAfterSlider({ originalUrl, restoredUrl, title }: Props) {
  const [position, setPosition] = useState(50);
  const containerRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  const updateFromClientX = useCallback((clientX: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setPosition(Math.min(100, Math.max(0, pct)));
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    updateFromClientX(e.clientX);
  };
  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingRef.current) updateFromClientX(e.clientX);
  };
  const handlePointerUp = () => {
    draggingRef.current = false;
  };

  return (
    <div className="w-full">
      <div
        ref={containerRef}
        className="relative w-full select-none overflow-hidden rounded-lg bg-stone-200 shadow-inner"
        style={{ aspectRatio: '4 / 3' }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        {/* Restaurada (fondo, se ve a la derecha) */}
        <img
          src={restoredUrl}
          alt={title ? `${title} — restaurada` : 'Restaurada'}
          className="absolute inset-0 h-full w-full object-contain"
          draggable={false}
        />
        {/* Original (encima, recortada a la izquierda) */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
        >
          <img
            src={originalUrl}
            alt={title ? `${title} — original` : 'Original'}
            className="absolute inset-0 h-full w-full object-contain"
            draggable={false}
          />
        </div>

        {/* Barra vertical */}
        <div
          className="pointer-events-none absolute inset-y-0 w-1 -translate-x-1/2 bg-white shadow-[0_0_10px_rgba(0,0,0,0.5)]"
          style={{ left: `${position}%` }}
        >
          <div className="absolute left-1/2 top-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-stone-800/90 text-white shadow-lg">
            <MoveHorizontal className="h-5 w-5" />
          </div>
        </div>

        {/* Etiquetas */}
        <span className="pointer-events-none absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-stone-900/70 px-3 py-1 text-xs font-medium text-stone-100">
          <ImageIcon className="h-3.5 w-3.5" />
          Original
        </span>
        <span className="pointer-events-none absolute right-3 top-3 flex items-center gap-1.5 rounded-full bg-emerald-900/70 px-3 py-1 text-xs font-medium text-emerald-50">
          <Sparkles className="h-3.5 w-3.5" />
          Restaurada
        </span>
      </div>

      {/* Barra de control accesible */}
      <div className="mt-3 flex items-center gap-3 px-1">
        <span className="text-xs text-stone-500">Original</span>
        <input
          type="range"
          min={0}
          max={100}
          step={0.5}
          value={position}
          onChange={(e) => setPosition(Number(e.target.value))}
          className="before-after-range h-6 w-full"
          aria-label="Deslizar entre original y restaurada"
        />
        <span className="text-xs text-stone-500">Restaurada</span>
      </div>
    </div>
  );
}
