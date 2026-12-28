import { Lock, LogIn } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { appConfig } from '../config/appConfig';
import { isSupabaseConfigured } from '../services/supabaseClient';

interface AuthLoginCardProps {
  title: string;
  subtitle: string;
  onLogin: (email: string, password: string) => Promise<void>;
}

export function AuthLoginCard({ title, subtitle, onLogin }: AuthLoginCardProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await onLogin(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kirishda xatolik yuz berdi.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-4 py-10">
      <div className="rounded-3xl app-surface p-6 animate-fade-in-up">
        <div className="mb-5 flex flex-col items-center text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-500/15 text-orange-400">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-bold">{title}</h1>
          <p className="mt-1 text-xs app-text-muted">{subtitle}</p>
        </div>

        {!isSupabaseConfigured && (
          <div className="mb-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-300">
            Supabase hali ulanmagan. `.env` fayliga `VITE_SUPABASE_URL` va `VITE_SUPABASE_ANON_KEY`
            qiymatlarini kiriting.
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-medium app-text-muted">
              Email
            </label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="dokon@jalago.uz"
              className="h-11 w-full rounded-xl border app-border bg-[var(--bg-secondary)] px-3.5 text-sm outline-none focus:border-orange-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium app-text-muted">
              Parol
            </label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="h-11 w-full rounded-xl border app-border bg-[var(--bg-secondary)] px-3.5 text-sm outline-none focus:border-orange-500"
            />
          </div>

          {error && (
            <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-400">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || !isSupabaseConfigured}
            className="app-accent-btn flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold"
          >
            <LogIn className="h-4 w-4" />
            <span>{submitting ? 'Kirilmoqda...' : 'Kirish'}</span>
          </button>
        </form>

        <div className="mt-5 text-center">
          <Link to="/" className="text-xs font-medium text-orange-400 hover:underline">
            ← {appConfig.brandName} bosh sahifasiga qaytish
          </Link>
        </div>
      </div>
    </div>
  );
}
