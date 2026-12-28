import type {
  EffectiveSettings,
  OrderStatus,
  OrderWithItems,
  PaymentStatus,
  Store,
  StoreType,
} from '../types/database';
import { requireSupabase } from './supabaseClient';

export async function fetchAllOrders(): Promise<OrderWithItems[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('orders')
    .select('*, order_items(*)')
    .order('created_at', { ascending: false })
    .limit(150);

  if (error) throw error;
  return (data ?? []) as OrderWithItems[];
}

export async function updateOrderByAdmin(
  orderId: string,
  patch: {
    status?: OrderStatus;
    payment_status?: PaymentStatus;
    courier_id?: string | null;
  },
): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('orders').update(patch).eq('id', orderId);
  if (error) throw error;
}

export async function fetchAllStoresAdmin(): Promise<Store[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('stores')
    .select('*')
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as Store[];
}

export async function updateStoreAdmin(
  storeId: string,
  patch: Partial<{
    name: string;
    type: StoreType;
    description: string | null;
    address: string | null;
    landmark: string | null;
    is_open: boolean;
    open_time: string;
    close_time: string;
    telegram_chat_id: number | null;
    owner_id: string | null;
  }>,
): Promise<Store> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('stores')
    .update(patch)
    .eq('id', storeId)
    .select('*')
    .single();
  if (error) throw error;
  return data as Store;
}

export async function createStoreAdmin(input: {
  name: string;
  slug: string;
  type: StoreType;
  description?: string | null;
  address?: string | null;
  landmark?: string | null;
  open_time: string;
  close_time: string;
  telegram_chat_id?: number | null;
}): Promise<Store> {
  const client = requireSupabase();
  const { data, error } = await client.from('stores').insert(input).select('*').single();
  if (error) throw error;
  return data as Store;
}

export async function saveAppSettings(settings: EffectiveSettings): Promise<void> {
  const client = requireSupabase();
  const rows = [
    {
      key: 'hours',
      value: {
        open_time: settings.openTime,
        close_time: settings.closeTime,
      },
    },
    {
      key: 'delivery',
      value: {
        fee: settings.deliveryFee,
        free_threshold: settings.freeThreshold,
        prepay_recommend_threshold: settings.prepayRecommendThreshold,
      },
    },
    {
      key: 'payment',
      value: {
        card_number: settings.cardNumber,
        card_holder: settings.cardHolder,
        note: settings.paymentNote,
      },
    },
  ];

  const { error } = await client.from('app_settings').upsert(rows, { onConflict: 'key' });
  if (error) throw error;
}
