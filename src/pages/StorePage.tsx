import { Clock, MapPin, RefreshCw, Store as StoreIcon } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CustomerLayout } from '../components/CustomerLayout';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { OpenStatusBanner } from '../components/OpenStatusBanner';
import { ProductCard } from '../components/ProductCard';
import { useCart } from '../hooks/useCart';
import { useTelegram } from '../hooks/useTelegram';
import { fetchProducts, fetchStoreBySlug } from '../services/catalogService';
import type { Product, Store } from '../types/database';
import { storeTypeLabels } from '../utils/format';

export function StorePage() {
  const { slug } = useParams<{ slug: string }>();
  const { addItem, decrementItem, getItemQty } = useCart();
  const { hapticImpact } = useTelegram();

  const [store, setStore] = useState<Store | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('Barchasi');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [reloadKey, setReloadKey] = useState(0);

  const retryLoad = useCallback(() => {
    setReloadKey((k) => k + 1);
  }, []);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetchStoreBySlug(slug)
      .then(async ({ store: loadedStore }) => {
        if (cancelled) return;
        setStore(loadedStore);
        if (!loadedStore) {
          setProducts([]);
          return;
        }
        const { products: loadedProducts } = await fetchProducts(loadedStore.id);
        if (!cancelled) {
          setProducts(loadedProducts);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error && err.message
              ? err.message
              : "Do'kon ma'lumotlarini yuklab bo'lmadi.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [slug, reloadKey]);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(products.map((p) => p.category).filter(Boolean)));
    return ['Barchasi', ...unique];
  }, [products]);

  const visibleProducts = useMemo(() => {
    if (selectedCategory === 'Barchasi') return products;
    return products.filter((p) => p.category === selectedCategory);
  }, [products, selectedCategory]);

  if (loading) {
    return (
      <CustomerLayout showBack title="Do'kon">
        <LoadingSpinner label="Do'kon yuklanmoqda..." />
      </CustomerLayout>
    );
  }

  if (error || !store) {
    return (
      <CustomerLayout showBack title="Topilmadi">
        <div className="mt-8 rounded-3xl app-surface p-6 text-center">
          <StoreIcon className="mx-auto h-10 w-10 app-text-muted opacity-60" />
          <h2 className="mt-3 text-base font-bold">
            {error || "Do'kon topilmadi"}
          </h2>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {error && (
              <button
                type="button"
                onClick={retryLoad}
                className="app-accent-btn inline-flex h-10 items-center justify-center gap-1.5 rounded-xl px-5 text-xs font-semibold"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Qayta urinish
              </button>
            )}
            <Link
              to="/"
              className="inline-flex h-10 items-center justify-center rounded-xl border app-border app-muted-surface px-5 text-xs font-semibold"
            >
              Bosh sahifaga qaytish
            </Link>
          </div>
        </div>
      </CustomerLayout>
    );
  }

  return (
    <CustomerLayout showBack title={store.name}>
      <div className="space-y-4 animate-fade-in-up">
        <OpenStatusBanner />

        {/* Do'kon haqida */}
        <section className="overflow-hidden rounded-3xl app-surface">
          {store.cover_url && (
            <div className="relative h-36 w-full overflow-hidden app-muted-surface">
              <img
                src={store.cover_url}
                alt={store.name}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />
              <div className="absolute left-3 top-3 flex gap-1.5">
                <span className="rounded-full bg-black/55 px-2.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm">
                  {storeTypeLabels[store.type]}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                    store.is_open ? 'bg-emerald-500 text-white' : 'bg-zinc-700 text-zinc-100'
                  }`}
                >
                  {store.is_open ? 'Ochiq' : 'Hozir yopiq'}
                </span>
              </div>
            </div>
          )}

          <div className="p-4">
            <h1 className="text-lg font-extrabold">{store.name}</h1>
            {store.description && (
              <p className="mt-1 text-xs app-text-muted">{store.description}</p>
            )}
            <div className="mt-3 flex flex-wrap gap-3 text-[11px] app-text-muted">
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-orange-400" />
                {store.open_time} – {store.close_time}
              </span>
              {store.landmark && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-orange-400" />
                  {store.landmark}
                </span>
              )}
            </div>
          </div>
        </section>

        {/* Do'kon kategoriyalari */}
        {categories.length > 2 && (
          <div className="flex gap-2 overflow-x-auto pb-1 hide-scrollbar">
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    hapticImpact('light');
                    setSelectedCategory(cat);
                  }}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    active ? 'bg-orange-500 text-white' : 'app-surface app-text-muted'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        )}

        {/* Tovarlar ro'yxati */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold">Menyu / Tovarlar</h2>
            <span className="text-[11px] app-text-muted">{visibleProducts.length} ta</span>
          </div>

          {visibleProducts.length === 0 ? (
            <div className="rounded-2xl app-surface p-6 text-center text-xs app-text-muted">
              Bu do'konda hozircha tovarlar qo'shilmagan.
            </div>
          ) : (
            <div className="space-y-2.5">
              {visibleProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  store={store}
                  qty={getItemQty(product.id)}
                  onAdd={() => {
                    hapticImpact('light');
                    addItem(product, store);
                  }}
                  onDecrement={() => {
                    hapticImpact('light');
                    decrementItem(product.id);
                  }}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </CustomerLayout>
  );
}
