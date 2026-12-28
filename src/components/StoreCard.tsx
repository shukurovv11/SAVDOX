import { ChevronRight, Clock, MapPin, Store as StoreIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Store } from '../types/database';
import { storeTypeLabels } from '../utils/format';

interface StoreCardProps {
  store: Store;
}

export function StoreCard({ store }: StoreCardProps) {
  return (
    <Link
      to={`/store/${store.slug}`}
      className="group block overflow-hidden rounded-2xl app-surface transition active:scale-[0.99]"
    >
      <div className="relative h-28 w-full overflow-hidden app-muted-surface">
        {store.cover_url ? (
          <img
            src={store.cover_url}
            alt={store.name}
            loading="lazy"
            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center app-text-muted">
            <StoreIcon className="h-8 w-8 opacity-60" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />

        <div className="absolute left-3 top-3 flex items-center gap-1.5">
          <span className="rounded-full bg-black/55 px-2.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm">
            {storeTypeLabels[store.type]}
          </span>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold backdrop-blur-sm ${
              store.is_open
                ? 'bg-emerald-500/85 text-white'
                : 'bg-zinc-700/85 text-zinc-100'
            }`}
          >
            {store.is_open ? 'Ochiq' : 'Yopiq'}
          </span>
        </div>

        <div className="absolute bottom-2.5 left-3 right-3 flex items-end justify-between gap-2 text-white">
          <h3 className="truncate text-base font-bold leading-tight">{store.name}</h3>
          <span className="flex shrink-0 items-center gap-1 rounded-full bg-black/45 px-2 py-0.5 text-[10px] backdrop-blur-sm">
            <Clock className="h-3 w-3" />
            {store.open_time}–{store.close_time}
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 p-3">
        <div className="min-w-0">
          {store.description && (
            <p className="line-clamp-1 text-xs app-text-muted">{store.description}</p>
          )}
          {store.landmark && (
            <p className="mt-1 flex items-center gap-1 text-[11px] text-orange-400">
              <MapPin className="h-3 w-3 shrink-0" />
              <span className="truncate">{store.landmark}</span>
            </p>
          )}
        </div>
        <ChevronRight className="h-4 w-4 shrink-0 app-text-muted transition group-hover:translate-x-0.5" />
      </div>
    </Link>
  );
}
