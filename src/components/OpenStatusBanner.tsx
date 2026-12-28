import { Clock } from 'lucide-react';
import { useAppSettings } from '../hooks/useAppSettings';

export function OpenStatusBanner() {
  const { settings, isOpenNow } = useAppSettings();

  if (isOpenNow) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2.5 text-xs">
        <div className="flex items-center gap-2 font-medium text-emerald-400">
          <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse-soft" />
          <span>Hozir ochiq — tezkor yetkazib beramiz</span>
        </div>
        <span className="flex shrink-0 items-center gap-1 app-text-muted">
          <Clock className="h-3.5 w-3.5" />
          {settings.openTime}–{settings.closeTime}
        </span>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-2.5 rounded-2xl border border-amber-500/30 bg-amber-500/12 px-3.5 py-2.5 text-xs text-amber-300">
      <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
      <div>
        <p className="font-semibold text-amber-300">
          Hozir yopiq, zakaslar navbatga olinadi
        </p>
        <p className="mt-0.5 text-[11px] opacity-85">
          Ish vaqti: {settings.openTime} – {settings.closeTime}. Zakasingizni qoldirishingiz mumkin.
        </p>
      </div>
    </div>
  );
}
