import { appConfig } from '../config/appConfig';
import type { EffectiveSettings, Product, Store } from '../types/database';
import { demoProducts, demoStores } from '../utils/demoData';
import { isSupabaseConfigured, supabase } from './supabaseClient';

export function getDefaultSettings(): EffectiveSettings {
  return {
    openTime: appConfig.workingHours.openTime,
    closeTime: appConfig.workingHours.closeTime,
    deliveryFee: appConfig.delivery.fee,
    freeThreshold: appConfig.delivery.freeThreshold,
    prepayRecommendThreshold: appConfig.delivery.prepayRecommendThreshold,
    cardNumber: appConfig.payment.cardNumber,
    cardHolder: appConfig.payment.cardHolder,
    paymentNote: appConfig.payment.note,
  };
}

const CATALOG_TIMEOUT_MS = 18_000;

function withTimeout<T>(promise: PromiseLike<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => {
      reject(new Error(`${label} vaqti tugadi (${Math.round(ms / 1000)} soniya). Internet aloqasini tekshiring.`));
    }, ms);
    Promise.resolve(promise)
      .then((value) => {
        window.clearTimeout(timer);
        resolve(value);
      })
      .catch((err) => {
        window.clearTimeout(timer);
        reject(err);
      });
  });
}

export async function fetchStores(): Promise<{ stores: Store[]; isDemo: boolean }> {
  if (!isSupabaseConfigured || !supabase) {
    return { stores: demoStores, isDemo: true };
  }

  const { data, error } = await withTimeout(
    supabase.from('stores').select('*').order('created_at', { ascending: true }),
    CATALOG_TIMEOUT_MS,
    "Do'konlarni yuklash",
  );

  if (error) throw new Error(error.message || "Do'konlarni yuklab bo'lmadi.");
  return { stores: (data ?? []) as Store[], isDemo: false };
}

export async function fetchStoreBySlug(
  slug: string,
): Promise<{ store: Store | null; isDemo: boolean }> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      store: demoStores.find((s) => s.slug === slug) ?? null,
      isDemo: true,
    };
  }

  const { data, error } = await withTimeout(
    supabase.from('stores').select('*').eq('slug', slug).maybeSingle(),
    CATALOG_TIMEOUT_MS,
    "Do'kon ma'lumotlarini yuklash",
  );

  if (error) throw new Error(error.message || "Do'kon ma'lumotlarini yuklab bo'lmadi.");
  return { store: (data as Store | null) ?? null, isDemo: false };
}

export async function fetchProducts(storeId?: string): Promise<{ products: Product[]; isDemo: boolean }> {
  if (!isSupabaseConfigured || !supabase) {
    const items = storeId
      ? demoProducts.filter((p) => p.store_id === storeId)
      : demoProducts;
    return { products: items, isDemo: true };
  }

  let query = supabase
    .from('products')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false });

  if (storeId) {
    query = query.eq('store_id', storeId);
  }

  const { data, error } = await withTimeout(
    query,
    CATALOG_TIMEOUT_MS,
    'Tovarlarni yuklash',
  );
  if (error) throw new Error(error.message || "Tovarlarni yuklab bo'lmadi.");
  return { products: (data ?? []) as Product[], isDemo: false };
}

export async function fetchAppSettings(): Promise<EffectiveSettings> {
  const defaults = getDefaultSettings();
  if (!isSupabaseConfigured || !supabase) {
    return defaults;
  }

  const { data, error } = await supabase.from('app_settings').select('key, value');
  if (error || !data) {
    return defaults;
  }

  const map = new Map<string, Record<string, unknown>>();
  for (const row of data as Array<{ key: string; value: Record<string, unknown> }>) {
    if (row.value && typeof row.value === 'object') {
      map.set(row.key, row.value);
    }
  }

  const hours = map.get('hours');
  const delivery = map.get('delivery');
  const payment = map.get('payment');

  return {
    openTime:
      typeof hours?.open_time === 'string' && hours.open_time.trim()
        ? hours.open_time.trim()
        : defaults.openTime,
    closeTime:
      typeof hours?.close_time === 'string' && hours.close_time.trim()
        ? hours.close_time.trim()
        : defaults.closeTime,
    deliveryFee:
      typeof delivery?.fee === 'number' && Number.isFinite(delivery.fee)
        ? delivery.fee
        : defaults.deliveryFee,
    freeThreshold:
      typeof delivery?.free_threshold === 'number' &&
      Number.isFinite(delivery.free_threshold)
        ? delivery.free_threshold
        : defaults.freeThreshold,
    prepayRecommendThreshold:
      typeof delivery?.prepay_recommend_threshold === 'number' &&
      Number.isFinite(delivery.prepay_recommend_threshold)
        ? delivery.prepay_recommend_threshold
        : defaults.prepayRecommendThreshold,
    cardNumber:
      typeof payment?.card_number === 'string' && payment.card_number.trim()
        ? payment.card_number.trim()
        : defaults.cardNumber,
    cardHolder:
      typeof payment?.card_holder === 'string' && payment.card_holder.trim()
        ? payment.card_holder.trim()
        : defaults.cardHolder,
    paymentNote:
      typeof payment?.note === 'string' && payment.note.trim()
        ? payment.note.trim()
        : defaults.paymentNote,
  };
}
