import { Flame, Minus, Package, Plus } from 'lucide-react';
import type { Product, Store } from '../types/database';
import { formatPrice } from '../utils/format';

interface ProductCardProps {
  product: Product;
  store?: Pick<Store, 'id' | 'name' | 'slug'>;
  qty: number;
  onAdd: () => void;
  onDecrement: () => void;
  showStoreName?: boolean;
}

export function ProductCard({
  product,
  store,
  qty,
  onAdd,
  onDecrement,
  showStoreName = false,
}: ProductCardProps) {
  const unavailable = !product.in_stock;

  return (
    <div
      className={`flex gap-3 rounded-2xl app-surface p-2.5 transition ${
        unavailable ? 'opacity-65' : ''
      }`}
    >
      <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl app-muted-surface">
        {product.image_url ? (
          <img
            src={product.image_url}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center app-text-muted">
            <Package className="h-6 w-6 opacity-50" />
          </div>
        )}

        {product.is_combo && (
          <span className="absolute left-1.5 top-1.5 inline-flex items-center gap-0.5 rounded-full bg-orange-500 px-1.5 py-0.5 text-[9px] font-bold text-white shadow-sm">
            <Flame className="h-2.5 w-2.5" />
            Kombo
          </span>
        )}

        {unavailable && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/55 backdrop-blur-[1px]">
            <span className="rounded-full bg-rose-500/90 px-2 py-0.5 text-[10px] font-bold text-white">
              Tugadi
            </span>
          </div>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h4 className="line-clamp-2 text-sm font-semibold leading-snug">
              {product.name}
            </h4>
          </div>
          {showStoreName && store && (
            <p className="mt-0.5 truncate text-[11px] font-medium text-orange-400">
              {store.name}
            </p>
          )}
          {product.description && (
            <p className="mt-0.5 line-clamp-2 text-[11px] app-text-muted">
              {product.description}
            </p>
          )}
        </div>

        <div className="mt-2 flex items-center justify-between gap-2">
          <span className="text-sm font-bold">{formatPrice(product.price)}</span>

          {unavailable ? (
            <span className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-rose-400">
              Tugadi
            </span>
          ) : qty > 0 ? (
            <div className="flex items-center gap-1 rounded-xl bg-orange-500/15 p-0.5 border border-orange-500/30">
              <button
                type="button"
                onClick={onDecrement}
                aria-label="Kamaytirish"
                className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--card)] text-orange-400 active:scale-90 transition"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-6 text-center text-xs font-bold">{qty}</span>
              <button
                type="button"
                onClick={onAdd}
                aria-label="Ko'paytirish"
                className="flex h-7 w-7 items-center justify-center rounded-lg bg-orange-500 text-white active:scale-90 transition"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onAdd}
              className="app-accent-btn flex h-8 items-center gap-1 rounded-xl px-3 text-xs font-semibold"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Qo'shish</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
