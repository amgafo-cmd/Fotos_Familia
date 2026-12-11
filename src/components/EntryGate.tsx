import { useState } from 'react';
import { Loader2, Lock } from 'lucide-react';
import { verifyEntryPassword } from '@/lib/supabase';

type Props = {
  onUnlocked: (password: string) => void;
};

export default function EntryGate({ onUnlocked }: Props) {
  const [password, setPassword] = useState('');
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) return;
    setError(null);
    setChecking(true);
    try {
      const ok = await verifyEntryPassword(password);
      if (ok) {
        onUnlocked(password);
      } else {
        setError('La contraseña no es correcta.');
      }
    } catch (err) {
      console.error(err);
      setError('No se pudo verificar la contraseña. Inténtalo de nuevo.');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-stone-900 px-4">
      <div className="w-full max-w-sm rounded-xl bg-white p-8 shadow-2xl">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-amber-700">
            <Lock className="h-6 w-6 text-white" />
          </div>
          <h1 className="font-display text-xl font-semibold text-stone-900">
            Archivo Fotográfico Familiar
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Introduce la contraseña familiar para entrar
          </p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Contraseña"
            autoFocus
            className="w-full rounded-lg border border-stone-300 px-3 py-2 focus:border-amber-600 focus:outline-none focus:ring-1 focus:ring-amber-600"
          />
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={checking || !password}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-amber-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-amber-800 disabled:opacity-50"
          >
            {checking && <Loader2 className="h-4 w-4 animate-spin" />}
            Entrar
          </button>
        </form>
      </div>
    </div>
  );
}
