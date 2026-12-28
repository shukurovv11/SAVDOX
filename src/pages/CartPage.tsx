import { Minus, Plus, ShoppingBag, Store as StoreIcon, Trash2 } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { CustomerLayout } from '../components/CustomerLayout';
import { useAppSettings } from '../hooks/useAppSettings';
import { useCart } from '../hooks/useCart';
import { useTelegram } from '../hooks/useTelegram';
import type { CartItem } from '../types/database';
import { calculateDeliveryFee, formatPrice } from '../utils/format';

export function CartPage() {
  const { settings } = useAppSettings();
  const { items, subtotal, addItem, decrementItem, removeItem, clearCart } = useCart();
  const { hapticImpact } = useTelegram();

  const groupedByStore = useMemo(() => {
    const map = new Map<string, { storeName: string; storeSlug: string; items: CartItem[] }>();
    for (const item of items) {
      const existing = map.get(item.storeId);
      if (existing) {
        existing.items.push(item);
      } else {
        map.set(item.storeId, {
          storeName: item.storeName,
          storeSlug: item.storeSlug,
          items: [item],
        });
      }
    }
    return Array.from(map.entries());
  }, [items]);

  const deliveryFee = calculateDeliveryFee(
    subtotal,
    settings.deliveryFee,
    settings.freeThreshold,
  );
  const total = subtotal + deliveryFee;
  const remainingForFree = Math.max(0, settings.freeThreshold - subtotal + 1);

  if (items.length === 0) {
    return (
      <CustomerLayout showBack title="Savat" hideFloatingCart>
        <div className="mt-10 rounded-3xl app-surface p-8 text-center animate-fade-in-up">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-500/12 text-orange-400">
            <ShoppingBag className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-base font-bold">Savatingiz hozircha bo'sh</h2>
          <p className="mt-1 text-xs app-text-muted">
            Issiq ovqat yoki kerakli oziq-ovqatlarni tanlab qo'shing — bitta yetkazish bilan olib boramiz.
          </p>
          <Link
            to="/"
            className="app-accent-btn mt-5 inline-flex h-11 items-center justify-center rounded-2xl px-6 text-sm font-semibold"
          >
            Do'konlarni ko'rish
          </Link>
        </div>
      </CustomerLayout>
    );
  }

  return (
    <CustomerLayout showBack title="Yig'ma savat" hideFloatingCart>
      <div className="space-y-4 pb-24 animate-fade-in-up">
        <div className="flex items-center justify-between">
          <p className="text-xs app-text-muted">
            {groupedByStore.length > 1
              ? `${groupedByStore.length} ta do'kondan bitta yig'ma yetkazish`
              : "Bitta yetkazish bilan uyga olib boramiz"}
          </p>
          <button
            type="button"
            onClick={() => {
              hapticImpact('medium');
              clearCart();
            }}
            className="inline-flex items-center gap-1 text-xs font-medium text-rose-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Tozalash
          </button>
        </div>

        {/* Do'konlar bo'yicha guruhlangan tovarlar */}
        {groupedByStore.map(([storeId, group]) => (
          <section key={storeId} className="overflow-hidden rounded-3xl app-surface">
            <div className="flex items-center justify-between border-b app-border px-4 py-2.5">
              <Link
                to={`/store/${group.storeSlug}`}
                className="flex items-center gap-2 text-xs font-bold text-orange-400"
              >
                <StoreIcon className="h-3.5 w-3.5" />
                <span>{group.storeName}</span>
              </Link>
              <span className="text-[11px] app-text-muted">
                {group.items.reduce((s, i) => s + i.qty, 0)} dona
              </span>
            </div>

            <div className="divide-y divide-[var(--border)]">
              {group.items.map((item) => (
                <div key={item.productId} className="flex items-center gap-3 p-3.5">
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl app-muted-surface">
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center app-text-muted">
                        <ShoppingBag className="h-4 w-4 opacity-50" />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <h4 className="truncate text-sm font-semibold">{item.name}</h4>
                    <p className="mt-0.5 text-xs app-text-muted">
                      {formatPrice(item.price)} × {item.qty}
                    </p>
                    <p className="text-xs font-bold">{formatPrice(item.price * item.qty)}</p>
                  </div>

                  <div className="flex flex-col items-end gap-1.5">
                    <div className="flex items-center gap-1 rounded-xl border app-border app-muted-surface p-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          hapticImpact('light');
                          decrementItem(item.productId);
                        }}
                        aria-label="Kamaytirish"
                        className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--card)]"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="min-w-5 text-center text-xs font-bold">{item.qty}</span>
                      <button
                        type="button"
                        onClick={() => {
                          hapticImpact('light');
                          addItem(
                            {
                              id: item.productId,
                              store_id: item.storeId,
                              name: item.name,
                              description: null,
                              price: item.price,
                              category: '',
                              image_url: item.imageUrl,
                              in_stock: true,
                              is_combo: false,
                              sort_order: 0,
                              created_at: '',
                            },
                            {
                              id: item.storeId,
                              name: item.storeName,
                              slug: item.storeSlug,
                            },
                          );
                        }}
                        aria-label="Ko'paytirish"
                        className="flex h-7 w-7 items-center justify-center rounded-lg bg-orange-500 text-white"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.productId)}
                      className="text-[10px] app-text-muted hover:text-rose-400"
                    >
                      Olib tashlash
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}

        {/* Bepul yetkazib berish eslatmasi */}
        {deliveryFee > 0 ? (
          <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-300">
            Yana <strong>{formatPrice(remainingForFree)}</strong> qo'shsangiz, yetkazib berish{' '}
            <strong>bepul</strong> bo'ladi!
          </div>
        ) : (
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/12 px-3.5 py-2.5 text-xs font-semibold text-emerald-400">
            Tabriklaymiz! Buyurtmangiz bepul yetkazib beriladi.
          </div>
        )}

        {/* Hisob-kitob */}
        <section className="rounded-3xl app-surface p-4 space-y-2 text-sm">
          <div className="flex justify-between app-text-muted text-xs">
            <span>Tovarlar jami</span>
            <span>{formatPrice(subtotal)}</span>
          </div>
          <div className="flex justify-between app-text-muted text-xs">
            <span>Yetkazib berish (bitta narx)</span>
            <span className={deliveryFee === 0 ? 'font-semibold text-emerald-400' : ''}>
              {deliveryFee === 0 ? 'Bepul' : formatPrice(deliveryFee)}
            </span>
          </div>
          <div className="border-t app-border pt-2 flex justify-between text-base font-extrabold">
            <span>Jami</span>
            <span>{formatPrice(total)}</span>
          </div>
        </section>
      </div>

      {/* Pastki tasdiqlash tugmasi */}
      <div className="fixed inset-x-0 bottom-0 z-40 px-4 pb-[calc(1rem+var(--safe-bottom))] pt-2">
        <div className="mx-auto max-w-lg">
          <Link
            to="/checkout"
            className="app-accent-btn flex h-14 w-full items-center justify-between rounded-2xl px-5 shadow-lg shadow-orange-500/25"
          >
            <span className="text-sm font-bold">Rasmiylashtirish</span>
            <span className="text-sm font-extrabold">{formatPrice(total)}</span>
          </Link>
        </div>
      </div>
    </CustomerLayout>
  );
}
