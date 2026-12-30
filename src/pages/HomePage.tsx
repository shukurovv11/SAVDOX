import { MessageCircle, RefreshCw, Search, Snowflake, Sparkles, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { CustomerLayout } from '../components/CustomerLayout';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { OpenStatusBanner } from '../components/OpenStatusBanner';
import { ProductCard } from '../components/ProductCard';
import { StoreCard } from '../components/StoreCard';
import { appConfig, type HomeFilterKey } from '../config/appConfig';
import { useAppSettings } from '../hooks/useAppSettings';
import { useCart } from '../hooks/useCart';
import { useTelegram } from '../hooks/useTelegram';
import { fetchProducts, fetchStores } from '../services/catalogService';
import type { Product, Store } from '../types/database';
import { formatPrice } from '../utils/format';

export function HomePage() {
  const { settings } = useAppSettings();
  const { addItem, decrementItem, getItemQty } = useCart();
  const { hapticImpact, openTelegramLink } = useTelegram();

  const [stores, setStores] = useState<Store[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isDemo, setIsDemo] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<HomeFilterKey>('all');

  const [reloadKey, setReloadKey] = useState(0);

  const retryLoad = useCallback(() => {
    setReloadKey((k) => k + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    Promise.all([fetchStores(), fetchProducts()])
      .then(([storesRes, productsRes]) => {
        if (cancelled) return;
        setStores(storesRes.stores);
        setProducts(productsRes.products);
        setIsDemo(storesRes.isDemo || productsRes.isDemo);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err instanceof Error && err.message
            ? err.message
            : "Katalogni yuklab bo'lmadi. Qayta urinib ko'ring.",
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const storeMap = useMemo(() => {
    const map = new Map<string, Store>();
    for (const store of stores) map.set(store.id, store);
    return map;
  }, [stores]);

  const query = search.trim().toLowerCase();

  const filteredStores = useMemo(() => {
    return stores.filter((store) => {
      if (activeFilter === 'food' && store.type !== 'food') return false;
      if (activeFilter === 'grocery' && store.type !== 'grocery') return false;
      if (activeFilter === 'combo') {
        return products.some((p) => p.store_id === store.id && p.is_combo);
      }
      if (!query) return true;
      const storeMatches =
        store.name.toLowerCase().includes(query) ||
        (store.description?.toLowerCase().includes(query) ?? false) ||
        (store.landmark?.toLowerCase().includes(query) ?? false);
      const productMatches = products.some(
        (p) => p.store_id === store.id && p.name.toLowerCase().includes(query),
      );
      return storeMatches || productMatches;
    });
  }, [stores, products, activeFilter, query]);

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const store = storeMap.get(product.store_id);
      if (activeFilter === 'food' && store?.type !== 'food') return false;
      if (activeFilter === 'grocery' && store?.type !== 'grocery') return false;
      if (activeFilter === 'combo' && !product.is_combo) return false;
      if (!query) return true;
      return (
        product.name.toLowerCase().includes(query) ||
        (product.description?.toLowerCase().includes(query) ?? false) ||
        product.category.toLowerCase().includes(query)
      );
    });
  }, [products, storeMap, activeFilter, query]);

  return (
    <CustomerLayout>
      <div className="space-y-4 animate-fade-in-up">
        {/* Ochiq/yopiq banner */}
        <OpenStatusBanner />

        {isDemo && (
          <div className="rounded-2xl border border-sky-500/25 bg-sky-500/10 px-3.5 py-2 text-[11px] text-sky-300">
            Demo rejim: Supabase env kalitlari ulanmagan, namuna katalog ko'rsatilmoqda.
          </div>
        )}

        {/* Qisqa qishki hero */}
        <section className="relative overflow-hidden rounded-3xl border border-orange-500/20 bg-gradient-to-br from-orange-500/18 via-[var(--card)] to-[var(--card)] p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1 rounded-full bg-orange-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-orange-400">
                <Snowflake className="h-3 w-3" />
                <span>{appConfig.regionName} bo'ylab</span>
              </div>
              <h1 className="mt-2 text-lg font-extrabold leading-snug tracking-tight">
                {appConfig.tagline}
              </h1>
              <p className="mt-1 text-xs app-text-muted">
                Yetkazish {formatPrice(settings.deliveryFee)} •{' '}
                {formatPrice(settings.freeThreshold)} dan oshsa <strong className="text-emerald-400">bepul</strong>
              </p>
            </div>
          </div>
        </section>

        {/* Qidiruv */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 app-text-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Ovqat, non, choy yoki do'kon qidiring..."
            className="h-11 w-full rounded-2xl border app-border bg-[var(--card)] pl-10 pr-9 text-sm outline-none transition focus:border-orange-500"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Tozalash"
              className="absolute right-2.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full app-muted-surface app-text-muted"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Kategoriya filtrlari (clothing hozircha ko'rinmaydi) */}
        <div className="flex gap-2 overflow-x-auto pb-1 hide-scrollbar">
          {appConfig.visibleStoreFilters.map((filter) => {
            const active = activeFilter === filter.key;
            return (
              <button
                key={filter.key}
                type="button"
                onClick={() => {
                  hapticImpact('light');
                  setActiveFilter(filter.key);
                }}
                className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-semibold transition active:scale-95 ${
                  active
                    ? 'bg-orange-500 text-white shadow-sm shadow-orange-500/30'
                    : 'app-surface app-text-muted'
                }`}
              >
                {filter.key === 'combo' ? (
                  <span className="inline-flex items-center gap-1">
                    <Sparkles className="h-3 w-3" />
                    {filter.label}
                  </span>
                ) : (
                  filter.label
                )}
              </button>
            );
          })}
        </div>

        {loading ? (
          <LoadingSpinner label="Katalog yuklanmoqda..." />
        ) : error ? (
          <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-center space-y-3">
            <p className="text-xs text-rose-400 break-words">{error}</p>
            <button
              type="button"
              onClick={retryLoad}
              className="app-accent-btn inline-flex h-10 items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-semibold"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Qayta urinish
            </button>
          </div>
        ) : (
          <>
            {/* Do'konlar */}
            {filteredStores.length > 0 && (
              <section className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold">Do'konlar</h2>
                  <span className="text-[11px] app-text-muted">
                    {filteredStores.length} ta
                  </span>
                </div>
                <div className="space-y-3">
                  {filteredStores.map((store) => (
                    <StoreCard key={store.id} store={store} />
                  ))}
                </div>
              </section>
            )}

            {/* Ommabop tovarlar */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold">
                  {activeFilter === 'combo' ? 'Qishki komplektlar' : 'Ommabop tovarlar'}
                </h2>
                <span className="text-[11px] app-text-muted">
                  {filteredProducts.length} ta
                </span>
              </div>

              {filteredProducts.length === 0 ? (
                <div className="rounded-2xl app-surface p-6 text-center text-xs app-text-muted">
                  Qidiruvingiz bo'yicha tovar topilmadi.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredProducts.map((product) => {
                    const store = storeMap.get(product.store_id);
                    return (
                      <ProductCard
                        key={product.id}
                        product={product}
                        store={store}
                        showStoreName
                        qty={getItemQty(product.id)}
                        onAdd={() => {
                          if (!store) return;
                          hapticImpact('light');
                          addItem(product, store);
                        }}
                        onDecrement={() => {
                          hapticImpact('light');
                          decrementItem(product.id);
                        }}
                      />
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}

        {/* Ovozli / ro'yxatli buyurtma Telegram tugmasi */}
        <section className="pt-2">
          <div className="rounded-3xl app-surface p-4 text-center">
            <h3 className="text-sm font-bold">Ro'yxat yoki ovozli zakas berasizmi?</h3>
            <p className="mt-1 text-xs app-text-muted">
              Kerakli mahsulotlarni ovozli xabar yoki matn qilib operatorimizga yuboring — tezda yig'ib yetkazamiz.
            </p>
            <button
              type="button"
              onClick={() => openTelegramLink(appConfig.operatorTelegramUrl)}
              className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-sky-500 px-4 text-xs font-bold text-white transition hover:bg-sky-600 active:scale-[0.98]"
            >
              <MessageCircle className="h-4 w-4" />
              <span>Ro'yxat / ovozli zakas berish</span>
            </button>
          </div>
        </section>
      </div>
    </CustomerLayout>
  );
}
