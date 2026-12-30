import {
  ClipboardList,
  LogOut,
  MapPin,
  Package,
  Plus,
  RefreshCw,
  Save,
  Settings,
  Store as StoreIcon,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AuthLoginCard } from '../components/AuthLoginCard';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { MerchantProductForm } from '../components/merchant/MerchantProductForm';
import { MerchantProductsTab } from '../components/merchant/MerchantProductsTab';
import { appConfig } from '../config/appConfig';
import { useAppSettings } from '../hooks/useAppSettings';
import { useAuth } from '../hooks/useAuth';
import { useTelegram } from '../hooks/useTelegram';
import {
  createStoreAdmin,
  fetchAllOrders,
  fetchAllStoresAdmin,
  saveAppSettings,
  updateOrderByAdmin,
  updateStoreAdmin,
} from '../services/adminService';
import { fetchStoreProducts } from '../services/merchantService';
import { supabase } from '../services/supabaseClient';
import type {
  EffectiveSettings,
  OrderStatus,
  OrderWithItems,
  Product,
  Store,
  StoreType,
} from '../types/database';
import {
  formatPhoneDisplay,
  formatPrice,
  formatShortTime,
  orderStatusColors,
  orderStatusLabels,
  paymentMethodLabels,
  slugify,
  storeTypeLabels,
} from '../utils/format';
import { playNewOrderSound } from '../utils/sound';

type AdminTab = 'orders' | 'products' | 'stores' | 'settings';

const statusOptions: OrderStatus[] = [
  'new',
  'accepted',
  'ready',
  'delivering',
  'delivered',
  'cancelled',
];

export function AdminPage() {
  useTelegram();
  const { user, loading: authLoading, isAdmin, signIn, signOut } = useAuth();
  const { settings: currentSettings, refreshSettings } = useAppSettings();

  const [tab, setTab] = useState<AdminTab>('orders');
  const [orders, setOrders] = useState<OrderWithItems[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [selectedStoreId, setSelectedStoreId] = useState<string>('');
  const [products, setProducts] = useState<Product[]>([]);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [showProductForm, setShowProductForm] = useState(false);
  const [productsLoading, setProductsLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'all'>('all');
  const [courierDrafts, setCourierDrafts] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [newBadgeCount, setNewBadgeCount] = useState(0);

  // Yangi do'kon formasi
  const [newStoreName, setNewStoreName] = useState('');
  const [newStoreType, setNewStoreType] = useState<StoreType>('food');
  const [newStoreLandmark, setNewStoreLandmark] = useState('');
  const [newStoreChatId, setNewStoreChatId] = useState('');

  // Sozlamalar formasi
  const [settingsDraft, setSettingsDraft] = useState<EffectiveSettings>(currentSettings);
  const [settingsMessage, setSettingsMessage] = useState<string | null>(null);

  useEffect(() => {
    setSettingsDraft(currentSettings);
  }, [currentSettings]);

  const loadData = useCallback(async () => {
    if (!user || !isAdmin) return;
    const [allOrders, allStores] = await Promise.all([
      fetchAllOrders(),
      fetchAllStoresAdmin(),
    ]);
    setOrders(allOrders);
    setStores(allStores);
    setSelectedStoreId((prev) => prev || allStores[0]?.id || '');
  }, [user, isAdmin]);

  const loadProducts = useCallback(async () => {
    if (!user || !isAdmin || !selectedStoreId) {
      setProducts([]);
      return;
    }
    setProductsLoading(true);
    try {
      const list = await fetchStoreProducts(selectedStoreId);
      setProducts(list);
    } finally {
      setProductsLoading(false);
    }
  }, [user, isAdmin, selectedStoreId]);

  useEffect(() => {
    if (tab === 'products' && selectedStoreId) {
      void loadProducts();
    }
  }, [tab, selectedStoreId, loadProducts]);

  useEffect(() => {
    if (!user || !isAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    loadData().finally(() => setLoading(false));
  }, [user, isAdmin, loadData]);

  // Jonli yangi zakaslar
  useEffect(() => {
    if (!supabase || !isAdmin) return;
    const channel = supabase
      .channel('admin-orders-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setNewBadgeCount((c) => c + 1);
            if (soundEnabled) playNewOrderSound();
          }
          void loadData();
        },
      )
      .subscribe();

    return () => {
      void supabase?.removeChannel(channel);
    };
  }, [isAdmin, soundEnabled, loadData]);

  if (authLoading) return <LoadingSpinner label="Tekshirilmoqda..." />;

  if (!user) {
    return (
      <AuthLoginCard
        title="Admin panel"
        subtitle={`${appConfig.brandName} boshqaruv kabineti`}
        onLogin={signIn}
      />
    );
  }

  if (!isAdmin) {
    return (
      <div className="mx-auto flex min-h-screen max-w-sm flex-col items-center justify-center px-4 text-center">
        <div className="rounded-3xl app-surface p-6 space-y-3">
          <h1 className="text-base font-bold">Ruxsat berilmagan</h1>
          <p className="text-xs app-text-muted">
            Bu sahifaga faqat `admin` roli kirishi mumkin.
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

  const visibleOrders =
    statusFilter === 'all' ? orders : orders.filter((o) => o.status === statusFilter);

  const handleStatusChange = async (orderId: string, status: OrderStatus) => {
    await updateOrderByAdmin(orderId, { status });
    await loadData();
  };

  const handleAssignCourier = async (orderId: string) => {
    const val = (courierDrafts[orderId] ?? '').trim();
    await updateOrderByAdmin(orderId, { courier_id: val || null });
    await loadData();
  };

  const handleCreateStore = async (e: FormEvent) => {
    e.preventDefault();
    if (!newStoreName.trim()) return;
    await createStoreAdmin({
      name: newStoreName.trim(),
      slug: `${slugify(newStoreName)}-${Math.random().toString(36).slice(2, 5)}`,
      type: newStoreType,
      landmark: newStoreLandmark.trim() || null,
      open_time: settingsDraft.openTime,
      close_time: settingsDraft.closeTime,
      telegram_chat_id: newStoreChatId.trim() ? Number(newStoreChatId.trim()) : null,
    });
    setNewStoreName('');
    setNewStoreLandmark('');
    setNewStoreChatId('');
    await loadData();
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSettingsMessage(null);
    await saveAppSettings(settingsDraft);
    await refreshSettings();
    setSettingsMessage('Sozlamalar muvaffaqiyatli saqlandi!');
  };

  return (
    <div className="min-h-screen pb-24">
      <header className="app-safe-header sticky top-0 z-30 border-b app-border bg-[var(--bg)]/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-2xl items-center justify-between gap-2 px-4">
          <div>
            <h1 className="text-sm font-extrabold">{appConfig.brandName} Admin</h1>
            <Link to="/" className="text-[10px] text-orange-400">
              Mijoz sahifasi →
            </Link>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              className="flex h-8 w-8 items-center justify-center rounded-xl app-surface"
              aria-label="Ovoz"
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4 text-emerald-400" />
              ) : (
                <VolumeX className="h-4 w-4 app-text-muted" />
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                void loadData();
                if (tab === 'products') void loadProducts();
              }}
              className="flex h-8 w-8 items-center justify-center rounded-xl app-surface"
              aria-label="Yangilash"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={signOut}
              className="flex h-8 w-8 items-center justify-center rounded-xl app-surface text-rose-400"
              aria-label="Chiqish"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 pt-3 space-y-3">
        {loading ? (
          <LoadingSpinner />
        ) : tab === 'orders' ? (
          <div className="space-y-3">
            <div className="flex gap-1.5 overflow-x-auto pb-1 hide-scrollbar">
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold ${
                  statusFilter === 'all' ? 'bg-orange-500 text-white' : 'app-surface app-text-muted'
                }`}
              >
                Barchasi ({orders.length})
              </button>
              {statusOptions.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold ${
                    statusFilter === st ? 'bg-orange-500 text-white' : 'app-surface app-text-muted'
                  }`}
                >
                  {orderStatusLabels[st]}
                </button>
              ))}
            </div>

            {visibleOrders.length === 0 ? (
              <div className="rounded-3xl app-surface p-8 text-center text-xs app-text-muted">
                Buyurtmalar topilmadi.
              </div>
            ) : (
              visibleOrders.map((order) => (
                <div key={order.id} className="rounded-3xl app-surface p-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-extrabold">#{order.order_number}</span>
                        {!order.is_returning_customer && (
                          <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-400">
                            Yangi mijoz
                          </span>
                        )}
                        <span className="text-[11px] app-text-muted">
                          {formatShortTime(order.created_at)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs font-semibold">
                        {order.customer_name} • {formatPhoneDisplay(order.customer_phone)}
                      </p>
                    </div>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${orderStatusColors[order.status]}`}
                    >
                      {orderStatusLabels[order.status]}
                    </span>
                  </div>

                  <div className="rounded-2xl app-muted-surface p-3 text-xs space-y-1">
                    <p>
                      <strong>Mo'ljal:</strong> {order.landmark}
                    </p>
                    {order.address_text && <p>Manzil: {order.address_text}</p>}
                    <p>
                      To'lov: <strong>{paymentMethodLabels[order.payment_method]}</strong>
                    </p>
                    {order.note && <p className="text-amber-400">Izoh: {order.note}</p>}
                    {order.lat !== null && order.lng !== null && (
                      <a
                        href={`https://maps.google.com/?q=${order.lat},${order.lng}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 pt-1 font-semibold text-sky-400"
                      >
                        <MapPin className="h-3.5 w-3.5" />
                        Xaritada ochish
                      </a>
                    )}
                  </div>

                  <div className="space-y-1 text-xs">
                    {order.order_items.map((item) => (
                      <div key={item.id} className="flex justify-between gap-2">
                        <span>
                          {item.product_name} × {item.qty}{' '}
                          <span className="app-text-muted">({item.item_status})</span>
                        </span>
                        <span className="font-semibold">
                          {formatPrice(item.unit_price * item.qty)}
                        </span>
                      </div>
                    ))}
                    <div className="flex justify-between border-t app-border pt-1.5 font-extrabold">
                      <span>
                        Jami (dostavka: {order.delivery_fee === 0 ? 'Bepul' : formatPrice(order.delivery_fee)})
                      </span>
                      <span>{formatPrice(order.total)}</span>
                    </div>
                  </div>

                  {/* Status o'zgartirish */}
                  <div className="flex flex-wrap gap-1.5">
                    {(['accepted', 'ready', 'delivering', 'delivered', 'cancelled'] as OrderStatus[]).map(
                      (st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => handleStatusChange(order.id, st)}
                          className={`rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition ${
                            order.status === st
                              ? 'border-orange-500 bg-orange-500 text-white'
                              : 'app-border app-muted-surface'
                          }`}
                        >
                          {orderStatusLabels[st]}
                        </button>
                      ),
                    )}
                  </div>

                  {/* Kuryer biriktirish */}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={courierDrafts[order.id] ?? order.courier_id ?? ''}
                      onChange={(e) =>
                        setCourierDrafts((prev) => ({ ...prev, [order.id]: e.target.value }))
                      }
                      placeholder="Kuryer UUID (ixtiyoriy)"
                      className="h-9 flex-1 rounded-xl border app-border bg-[var(--bg-secondary)] px-3 text-xs outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleAssignCourier(order.id)}
                      className="h-9 rounded-xl app-surface px-3 text-xs font-semibold text-orange-400"
                    >
                      Biriktirish
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : tab === 'products' ? (
          <div className="space-y-3">
            {stores.length === 0 ? (
              <div className="rounded-3xl app-surface p-6 text-center text-xs app-text-muted">
                Avval "Do'konlar" bo'limidan kamida bitta do'kon qo'shing.
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <select
                    value={selectedStoreId}
                    onChange={(e) => {
                      setSelectedStoreId(e.target.value);
                      setEditingProduct(null);
                      setShowProductForm(false);
                    }}
                    className="h-10 min-w-0 flex-1 rounded-xl border app-border bg-[var(--card)] px-3 text-xs font-semibold outline-none"
                  >
                    {stores.map((store) => (
                      <option key={store.id} value={store.id}>
                        {store.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingProduct(null);
                      setShowProductForm((prev) => !prev);
                    }}
                    className="app-accent-btn flex h-10 shrink-0 items-center gap-1 rounded-xl px-3.5 text-xs font-bold"
                  >
                    <Plus className="h-4 w-4" />
                    <span>{showProductForm ? "Ro'yxat" : 'Yangi tovar'}</span>
                  </button>
                </div>

                {showProductForm ? (
                  <MerchantProductForm
                    storeId={selectedStoreId}
                    editingProduct={editingProduct}
                    onSaved={async () => {
                      await loadProducts();
                      setEditingProduct(null);
                      setShowProductForm(false);
                    }}
                    onCancelEdit={() => {
                      setEditingProduct(null);
                      setShowProductForm(false);
                    }}
                  />
                ) : productsLoading ? (
                  <LoadingSpinner label="Tovarlar yuklanmoqda..." />
                ) : (
                  <MerchantProductsTab
                    products={products}
                    onRefresh={loadProducts}
                    onEdit={(product) => {
                      setEditingProduct(product);
                      setShowProductForm(true);
                    }}
                  />
                )}
              </>
            )}
          </div>
        ) : tab === 'stores' ? (
          <div className="space-y-4">
            <div className="space-y-2.5">
              {stores.map((store) => (
                <div key={store.id} className="rounded-2xl app-surface p-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold">{store.name}</h3>
                      <p className="text-[11px] app-text-muted">
                        {storeTypeLabels[store.type]} • {store.open_time}–{store.close_time}
                      </p>
                      <p className="text-[10px] app-text-muted mt-0.5">
                        TG chat ID: {store.telegram_chat_id ?? 'ulanmagan'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await updateStoreAdmin(store.id, { is_open: !store.is_open });
                        await loadData();
                      }}
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                        store.is_open
                          ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-400'
                          : 'border-rose-500/35 bg-rose-500/15 text-rose-400'
                      }`}
                    >
                      {store.is_open ? 'Ochiq' : 'Yopiq'}
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={handleCreateStore} className="rounded-3xl app-surface p-4 space-y-3">
              <h3 className="text-sm font-bold">Yangi do'kon qo'shish</h3>
              <input
                type="text"
                required
                value={newStoreName}
                onChange={(e) => setNewStoreName(e.target.value)}
                placeholder="Do'kon nomi"
                className="h-10 w-full rounded-xl border app-border bg-[var(--bg-secondary)] px-3 text-xs outline-none"
              />
              <select
                value={newStoreType}
                onChange={(e) => setNewStoreType(e.target.value as StoreType)}
                className="h-10 w-full rounded-xl border app-border bg-[var(--bg-secondary)] px-3 text-xs outline-none"
              >
                <option value="food">Issiq ovqat</option>
                <option value="grocery">Oziq-ovqat</option>
                <option value="clothing">Kiyim-kechak</option>
                <option value="other">Boshqa</option>
              </select>
              <input
                type="text"
                value={newStoreLandmark}
                onChange={(e) => setNewStoreLandmark(e.target.value)}
                placeholder="Mo'ljal"
                className="h-10 w-full rounded-xl border app-border bg-[var(--bg-secondary)] px-3 text-xs outline-none"
              />
              <input
                type="text"
                value={newStoreChatId}
                onChange={(e) => setNewStoreChatId(e.target.value)}
                placeholder="Telegram chat ID (ixtiyoriy)"
                className="h-10 w-full rounded-xl border app-border bg-[var(--bg-secondary)] px-3 text-xs outline-none"
              />
              <button
                type="submit"
                className="app-accent-btn h-10 w-full rounded-xl text-xs font-bold"
              >
                Do'kon qo'shish
              </button>
            </form>
          </div>
        ) : (
          <form onSubmit={handleSaveSettings} className="rounded-3xl app-surface p-4 space-y-3">
            <h2 className="text-sm font-bold">Asosiy sozlamalar</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[11px] app-text-muted">Ochilish vaqti</label>
                <input
                  type="time"
                  value={settingsDraft.openTime}
                  onChange={(e) =>
                    setSettingsDraft((s) => ({ ...s, openTime: e.target.value }))
                  }
                  className="h-10 w-full rounded-xl border app-border bg-[var(--bg-secondary)] px-3 text-xs outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] app-text-muted">Yopilish vaqti</label>
                <input
                  type="time"
                  value={settingsDraft.closeTime}
                  onChange={(e) =>
                    setSettingsDraft((s) => ({ ...s, closeTime: e.target.value }))
                  }
                  className="h-10 w-full rounded-xl border app-border bg-[var(--bg-secondary)] px-3 text-xs outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[11px] app-text-muted">
                  Yetkazish haqi (so'm)
                </label>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={settingsDraft.deliveryFee}
                  onChange={(e) =>
                    setSettingsDraft((s) => ({
                      ...s,
                      deliveryFee: Number(e.target.value) || 0,
                    }))
                  }
                  className="h-10 w-full rounded-xl border app-border bg-[var(--bg-secondary)] px-3 text-xs outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] app-text-muted">
                  Bepul chegara (so'm)
                </label>
                <input
                  type="number"
                  min={0}
                  step={5000}
                  value={settingsDraft.freeThreshold}
                  onChange={(e) =>
                    setSettingsDraft((s) => ({
                      ...s,
                      freeThreshold: Number(e.target.value) || 0,
                    }))
                  }
                  className="h-10 w-full rounded-xl border app-border bg-[var(--bg-secondary)] px-3 text-xs outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] app-text-muted">
                Oldindan to'lov tavsiya chegarasi (so'm)
              </label>
              <input
                type="number"
                min={0}
                step={5000}
                value={settingsDraft.prepayRecommendThreshold}
                onChange={(e) =>
                  setSettingsDraft((s) => ({
                    ...s,
                    prepayRecommendThreshold: Number(e.target.value) || 0,
                  }))
                }
                className="h-10 w-full rounded-xl border app-border bg-[var(--bg-secondary)] px-3 text-xs outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] app-text-muted">Karta raqami</label>
              <input
                type="text"
                value={settingsDraft.cardNumber}
                onChange={(e) =>
                  setSettingsDraft((s) => ({ ...s, cardNumber: e.target.value }))
                }
                className="h-10 w-full rounded-xl border app-border bg-[var(--bg-secondary)] px-3 text-xs outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] app-text-muted">Karta egasi</label>
              <input
                type="text"
                value={settingsDraft.cardHolder}
                onChange={(e) =>
                  setSettingsDraft((s) => ({ ...s, cardHolder: e.target.value }))
                }
                className="h-10 w-full rounded-xl border app-border bg-[var(--bg-secondary)] px-3 text-xs outline-none"
              />
            </div>

            {settingsMessage && (
              <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-400">
                {settingsMessage}
              </p>
            )}

            <button
              type="submit"
              className="app-accent-btn flex h-11 w-full items-center justify-center gap-2 rounded-xl text-xs font-bold"
            >
              <Save className="h-4 w-4" />
              Saqlash
            </button>
          </form>
        )}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t app-border bg-[var(--bg)]/95 pb-[var(--safe-bottom)] backdrop-blur-md">
        <div className="mx-auto grid h-16 max-w-2xl grid-cols-4">
          <button
            type="button"
            onClick={() => {
              setTab('orders');
              setNewBadgeCount(0);
            }}
            className={`relative flex flex-col items-center justify-center gap-1 text-[11px] font-semibold ${
              tab === 'orders' ? 'text-orange-400' : 'app-text-muted'
            }`}
          >
            <ClipboardList className="h-5 w-5" />
            <span>Zakaslar</span>
            {newBadgeCount > 0 && (
              <span className="absolute right-5 top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">
                {newBadgeCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setTab('products')}
            className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold ${
              tab === 'products' ? 'text-orange-400' : 'app-text-muted'
            }`}
          >
            <Package className="h-5 w-5" />
            <span>Tovarlar</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('stores')}
            className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold ${
              tab === 'stores' ? 'text-orange-400' : 'app-text-muted'
            }`}
          >
            <StoreIcon className="h-5 w-5" />
            <span>Do'konlar</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('settings')}
            className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold ${
              tab === 'settings' ? 'text-orange-400' : 'app-text-muted'
            }`}
          >
            <Settings className="h-5 w-5" />
            <span>Sozlamalar</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
