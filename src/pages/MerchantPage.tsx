import {
  Bell,
  CheckCircle2,
  ClipboardList,
  LogOut,
  Package,
  PlusCircle,
  RefreshCw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthLoginCard } from '../components/AuthLoginCard';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { MerchantProductForm } from '../components/merchant/MerchantProductForm';
import { MerchantProductsTab } from '../components/merchant/MerchantProductsTab';
import { appConfig } from '../config/appConfig';
import { useAuth } from '../hooks/useAuth';
import {
  fetchMerchantOrders,
  fetchMerchantStores,
  fetchStoreProducts,
  toggleStoreOpen,
  updateOrderItemsStatus,
} from '../services/merchantService';
import { supabase } from '../services/supabaseClient';
import type { MerchantOrderGroup, OrderItemStatus, Product, Store } from '../types/database';
import {
  formatPhoneDisplay,
  formatPrice,
  formatShortTime,
  itemStatusLabels,
} from '../utils/format';
import { playNewOrderSound } from '../utils/sound';

type MerchantTab = 'orders' | 'products' | 'form';

export function MerchantPage() {
  const { user, loading: authLoading, isMerchant, isAdmin, signIn, signOut } = useAuth();

  const [activeTab, setActiveTab] = useState<MerchantTab>('orders');
  const [stores, setStores] = useState<Store[]>([]);
  const [selectedStoreId, setSelectedStoreId] = useState<string>('');
  const [orders, setOrders] = useState<MerchantOrderGroup[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const [loading, setLoading] = useState(true);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [newBadgeCount, setNewBadgeCount] = useState(0);

  const loadStores = useCallback(async () => {
    if (!user || !isMerchant) return;
    const list = await fetchMerchantStores(user.id, isAdmin);
    setStores(list);
    setSelectedStoreId((prev) => prev || list[0]?.id || '');
  }, [user, isMerchant, isAdmin]);

  const loadOrdersAndProducts = useCallback(async () => {
    if (!selectedStoreId) {
      setOrders([]);
      setProducts([]);
      return;
    }
    const [nextOrders, nextProducts] = await Promise.all([
      fetchMerchantOrders([selectedStoreId]),
      fetchStoreProducts(selectedStoreId),
    ]);
    setOrders(nextOrders);
    setProducts(nextProducts);
  }, [selectedStoreId]);

  useEffect(() => {
    if (!user || !isMerchant) {
      setLoading(false);
      return;
    }
    setLoading(true);
    loadStores()
      .catch(() => setStores([]))
      .finally(() => setLoading(false));
  }, [user, isMerchant, loadStores]);

  useEffect(() => {
    if (!selectedStoreId) return;
    void loadOrdersAndProducts();
  }, [selectedStoreId, loadOrdersAndProducts]);

  // Supabase Realtime: yangi buyurtma qismi tushganda badge + ovoz
  useEffect(() => {
    if (!supabase || !selectedStoreId) return;
    const channel = supabase
      .channel(`merchant-order-items-${selectedStoreId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'order_items',
          filter: `store_id=eq.${selectedStoreId}`,
        },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setNewBadgeCount((c) => c + 1);
            if (soundEnabled) playNewOrderSound();
          }
          void loadOrdersAndProducts();
        },
      )
      .subscribe();

    return () => {
      void supabase?.removeChannel(channel);
    };
  }, [selectedStoreId, soundEnabled, loadOrdersAndProducts]);

  if (authLoading) return <LoadingSpinner label="Tekshirilmoqda..." />;

  if (!user) {
    return (
      <AuthLoginCard
        title="Do'konchi kabineti"
        subtitle={`${appConfig.brandName} hamkor do'konlar uchun kirish`}
        onLogin={signIn}
      />
    );
  }

  if (!isMerchant) {
    return (
      <div className="mx-auto flex min-h-screen max-w-sm flex-col items-center justify-center px-4 text-center">
        <div className="rounded-3xl app-surface p-6 space-y-3">
          <h1 className="text-base font-bold">Ruxsat berilmagan</h1>
          <p className="text-xs app-text-muted">
            Bu hisobga `merchant` yoki `admin` roli biriktirilmagan.
          </p>
          <button
            type="button"
            onClick={signOut}
            className="app-accent-btn h-10 w-full rounded-xl text-xs font-semibold"
          >
            Chiqish
          </button>
        </div>
      </div>
    );
  }

  const activeStore = stores.find((s) => s.id === selectedStoreId) ?? null;

  const handleUpdateItemsStatus = async (
    orderId: string,
    itemIds: string[],
    status: OrderItemStatus,
  ) => {
    setBusyOrderId(orderId);
    try {
      await updateOrderItemsStatus(itemIds, status);
      await loadOrdersAndProducts();
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleToggleStoreOpen = async () => {
    if (!activeStore) return;
    await toggleStoreOpen(activeStore.id, !activeStore.is_open);
    await loadStores();
  };

  return (
    <div className="min-h-screen pb-24">
      <header className="app-safe-header sticky top-0 z-30 border-b app-border bg-[var(--bg)]/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-lg items-center justify-between gap-2 px-4">
          <div className="min-w-0">
            <h1 className="truncate text-sm font-extrabold">
              {activeStore ? activeStore.name : "Do'konchi kabineti"}
            </h1>
            <Link to="/" className="text-[10px] text-orange-400">
              {appConfig.brandName} saytiga o'tish
            </Link>
          </div>

          <div className="flex items-center gap-1.5">
            {activeStore && (
              <button
                type="button"
                onClick={handleToggleStoreOpen}
                className={`rounded-xl border px-2.5 py-1.5 text-[11px] font-bold ${
                  activeStore.is_open
                    ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-400'
                    : 'border-rose-500/35 bg-rose-500/15 text-rose-400'
                }`}
              >
                {activeStore.is_open ? 'Ochiq' : 'Yopiq'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              aria-label="Ovoz"
              className="flex h-8 w-8 items-center justify-center rounded-xl app-surface"
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4 text-emerald-400" />
              ) : (
                <VolumeX className="h-4 w-4 app-text-muted" />
              )}
            </button>
            <button
              type="button"
              onClick={() => void loadOrdersAndProducts()}
              aria-label="Yangilash"
              className="flex h-8 w-8 items-center justify-center rounded-xl app-surface"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={signOut}
              aria-label="Chiqish"
              className="flex h-8 w-8 items-center justify-center rounded-xl app-surface text-rose-400"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-lg px-4 pt-3 space-y-3">
        {stores.length > 1 && (
          <select
            value={selectedStoreId}
            onChange={(e) => setSelectedStoreId(e.target.value)}
            className="h-10 w-full rounded-xl border app-border bg-[var(--card)] px-3 text-xs font-semibold outline-none"
          >
            {stores.map((store) => (
              <option key={store.id} value={store.id}>
                {store.name}
              </option>
            ))}
          </select>
        )}

        {loading ? (
          <LoadingSpinner />
        ) : !activeStore ? (
          <div className="rounded-3xl app-surface p-6 text-center text-xs app-text-muted">
            Sizning hisobingizga hali birorta do'kon biriktirilmagan. Adminga murojaat qiling.
          </div>
        ) : activeTab === 'orders' ? (
          <div className="space-y-3">
            {orders.length === 0 ? (
              <div className="rounded-3xl app-surface p-8 text-center text-xs app-text-muted">
                Hozircha yangi buyurtmalar yo'q.
              </div>
            ) : (
              orders.map(({ order, items }) => {
                const storeTotal = items.reduce(
                  (sum, item) => sum + item.unit_price * item.qty,
                  0,
                );
                const allAccepted = items.every((i) => i.item_status === 'accepted');
                const allReady = items.every((i) => i.item_status === 'ready');
                const itemIds = items.map((i) => i.id);
                const busy = busyOrderId === order.id;

                return (
                  <div key={order.id} className="rounded-3xl app-surface p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-extrabold">
                            #{order.order_number}
                          </span>
                          <span className="text-[11px] app-text-muted">
                            {formatShortTime(order.created_at)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs font-semibold">
                          {order.customer_name} • {formatPhoneDisplay(order.customer_phone)}
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          allReady
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : allAccepted
                              ? 'bg-sky-500/15 text-sky-400'
                              : 'bg-amber-500/15 text-amber-400'
                        }`}
                      >
                        {allReady
                          ? itemStatusLabels.ready
                          : allAccepted
                            ? itemStatusLabels.accepted
                            : itemStatusLabels.new}
                      </span>
                    </div>

                    <div className="rounded-2xl app-muted-surface p-3 text-xs space-y-1">
                      <p>
                        <strong>Mo'ljal:</strong> {order.landmark}
                      </p>
                      {order.address_text && (
                        <p className="app-text-muted">Manzil: {order.address_text}</p>
                      )}
                      {order.note && (
                        <p className="text-amber-400">Izoh: {order.note}</p>
                      )}
                    </div>

                    <div className="space-y-1 text-xs">
                      {items.map((item) => (
                        <div key={item.id} className="flex justify-between">
                          <span>
                            {item.product_name} × <strong>{item.qty}</strong>
                          </span>
                          <span className="font-semibold">
                            {formatPrice(item.unit_price * item.qty)}
                          </span>
                        </div>
                      ))}
                      <div className="flex justify-between border-t app-border pt-1.5 font-extrabold">
                        <span>Do'kon qismi jami:</span>
                        <span>{formatPrice(storeTotal)}</span>
                      </div>
                    </div>

                    {!allReady && (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          disabled={busy || allAccepted}
                          onClick={() => handleUpdateItemsStatus(order.id, itemIds, 'accepted')}
                          className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-sky-500/35 bg-sky-500/15 text-xs font-bold text-sky-300 disabled:opacity-50"
                        >
                          <Bell className="h-3.5 w-3.5" />
                          Qabul qildim
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleUpdateItemsStatus(order.id, itemIds, 'ready')}
                          className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-emerald-500 text-xs font-bold text-white disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Tayyor, kuryer olsin
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        ) : activeTab === 'products' ? (
          <MerchantProductsTab
            products={products}
            onRefresh={loadOrdersAndProducts}
            onEdit={(product) => {
              setEditingProduct(product);
              setActiveTab('form');
            }}
          />
        ) : (
          <MerchantProductForm
            storeId={activeStore.id}
            editingProduct={editingProduct}
            onSaved={async () => {
              await loadOrdersAndProducts();
              setEditingProduct(null);
            }}
            onCancelEdit={() => {
              setEditingProduct(null);
              setActiveTab('products');
            }}
          />
        )}
      </main>

      {/* Pastki 3 tab navigatsiya */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t app-border bg-[var(--bg)]/95 pb-[var(--safe-bottom)] backdrop-blur-md">
        <div className="mx-auto grid h-16 max-w-lg grid-cols-3">
          <button
            type="button"
            onClick={() => {
              setActiveTab('orders');
              setNewBadgeCount(0);
            }}
            className={`relative flex flex-col items-center justify-center gap-1 text-[11px] font-semibold ${
              activeTab === 'orders' ? 'text-orange-400' : 'app-text-muted'
            }`}
          >
            <ClipboardList className="h-5 w-5" />
            <span>Zakaslar</span>
            {newBadgeCount > 0 && (
              <span className="absolute right-6 top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">
                {newBadgeCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('products')}
            className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold ${
              activeTab === 'products' ? 'text-orange-400' : 'app-text-muted'
            }`}
          >
            <Package className="h-5 w-5" />
            <span>Tovarlarim</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingProduct(null);
              setActiveTab('form');
            }}
            className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold ${
              activeTab === 'form' ? 'text-orange-400' : 'app-text-muted'
            }`}
          >
            <PlusCircle className="h-5 w-5" />
            <span>{editingProduct ? 'Tahrirlash' : "Qo'shish"}</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
