import { Check, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { deleteProduct, updateProduct } from '../../services/merchantService';
import type { Product } from '../../types/database';
import { formatPrice } from '../../utils/format';

interface MerchantProductsTabProps {
  products: Product[];
  onRefresh: () => Promise<void>;
  onEdit: (product: Product) => void;
}

export function MerchantProductsTab({
  products,
  onRefresh,
  onEdit,
}: MerchantProductsTabProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});

  const handleToggleStock = async (product: Product) => {
    setBusyId(product.id);
    try {
      await updateProduct(product.id, { in_stock: !product.in_stock });
      await onRefresh();
    } finally {
      setBusyId(null);
    }
  };

  const handleSavePrice = async (product: Product) => {
    const raw = priceDrafts[product.id];
    if (raw === undefined) return;
    const parsed = Number.parseInt(raw.replace(/\D/g, ''), 10);
    if (!Number.isFinite(parsed) || parsed < 0) return;

    setBusyId(product.id);
    try {
      await updateProduct(product.id, { price: parsed });
      setPriceDrafts((prev) => {
        const next = { ...prev };
        delete next[product.id];
        return next;
      });
      await onRefresh();
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (product: Product) => {
    if (!window.confirm(`"${product.name}" tovarini o'chirishni tasdiqlaysizmi?`)) return;
    setBusyId(product.id);
    try {
      await deleteProduct(product.id);
      await onRefresh();
    } finally {
      setBusyId(null);
    }
  };

  if (products.length === 0) {
    return (
      <div className="rounded-3xl app-surface p-8 text-center text-xs app-text-muted">
        Hozircha tovarlar yo'q. "Tovar qo'shish" bo'limidan birinchi tovarni kiriting.
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {products.map((product) => {
        const draft = priceDrafts[product.id];
        const busy = busyId === product.id;

        return (
          <div key={product.id} className="rounded-2xl app-surface p-3 space-y-2.5">
            <div className="flex items-start gap-3">
              {product.image_url ? (
                <img
                  src={product.image_url}
                  alt={product.name}
                  className="h-14 w-14 shrink-0 rounded-xl object-cover app-muted-surface"
                />
              ) : (
                <div className="h-14 w-14 shrink-0 rounded-xl app-muted-surface" />
              )}

              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <h4 className="truncate text-sm font-bold">{product.name}</h4>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleToggleStock(product)}
                    className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                      product.in_stock
                        ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-400'
                        : 'border-rose-500/35 bg-rose-500/15 text-rose-400'
                    }`}
                  >
                    {product.in_stock ? 'Bor' : 'Tugadi'}
                  </button>
                </div>
                <p className="mt-0.5 text-[11px] app-text-muted">
                  {product.category} • {formatPrice(product.price)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="number"
                min={0}
                step={500}
                value={draft ?? String(product.price)}
                onChange={(e) =>
                  setPriceDrafts((prev) => ({ ...prev, [product.id]: e.target.value }))
                }
                aria-label="Narx"
                className="h-9 flex-1 rounded-xl border app-border bg-[var(--bg-secondary)] px-3 text-xs outline-none focus:border-orange-500"
              />
              {draft !== undefined && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleSavePrice(product)}
                  className="flex h-9 items-center gap-1 rounded-xl bg-emerald-500 px-3 text-xs font-bold text-white"
                >
                  <Check className="h-3.5 w-3.5" />
                  Saqlash
                </button>
              )}
              <button
                type="button"
                onClick={() => onEdit(product)}
                aria-label="Tahrirlash"
                className="flex h-9 w-9 items-center justify-center rounded-xl border app-border app-muted-surface"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleDelete(product)}
                aria-label="O'chirish"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-rose-500/25 bg-rose-500/10 text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
