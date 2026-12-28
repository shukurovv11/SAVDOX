import type {
  MerchantOrderGroup,
  Order,
  OrderItem,
  OrderItemStatus,
  Product,
  Store,
} from '../types/database';
import { requireSupabase } from './supabaseClient';

export async function fetchMerchantStores(
  userId: string,
  isAdmin: boolean,
): Promise<Store[]> {
  const client = requireSupabase();
  let query = client.from('stores').select('*').order('created_at', { ascending: true });
  if (!isAdmin) {
    query = query.eq('owner_id', userId);
  }
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as Store[];
}

export async function fetchMerchantOrders(storeIds: string[]): Promise<MerchantOrderGroup[]> {
  if (storeIds.length === 0) return [];
  const client = requireSupabase();

  const { data: itemsData, error: itemsError } = await client
    .from('order_items')
    .select('*')
    .in('store_id', storeIds)
    .order('created_at', { ascending: false })
    .limit(200);

  if (itemsError) throw itemsError;
  const items = (itemsData ?? []) as OrderItem[];
  if (items.length === 0) return [];

  const orderIds = Array.from(new Set(items.map((item) => item.order_id)));
  const { data: ordersData, error: ordersError } = await client
    .from('orders')
    .select('*')
    .in('id', orderIds)
    .order('created_at', { ascending: false });

  if (ordersError) throw ordersError;
  const orderMap = new Map<string, Order>();
  for (const order of (ordersData ?? []) as Order[]) {
    orderMap.set(order.id, order);
  }

  const grouped = new Map<string, OrderItem[]>();
  for (const item of items) {
    const arr = grouped.get(item.order_id) ?? [];
    arr.push(item);
    grouped.set(item.order_id, arr);
  }

  const result: MerchantOrderGroup[] = [];
  for (const [orderId, groupItems] of grouped.entries()) {
    const order = orderMap.get(orderId);
    if (order) {
      result.push({ order, items: groupItems });
    }
  }

  result.sort(
    (a, b) => new Date(b.order.created_at).getTime() - new Date(a.order.created_at).getTime(),
  );
  return result;
}

export async function updateOrderItemsStatus(
  itemIds: string[],
  status: OrderItemStatus,
): Promise<void> {
  if (itemIds.length === 0) return;
  const client = requireSupabase();
  const { error } = await client
    .from('order_items')
    .update({ item_status: status })
    .in('id', itemIds);
  if (error) throw error;
}

export async function toggleStoreOpen(storeId: string, isOpen: boolean): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('stores').update({ is_open: isOpen }).eq('id', storeId);
  if (error) throw error;
}

export interface ProductInput {
  store_id: string;
  name: string;
  description: string | null;
  price: number;
  category: string;
  image_url: string | null;
  in_stock: boolean;
  is_combo: boolean;
  sort_order: number;
}

export async function fetchStoreProducts(storeId: string): Promise<Product[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('products')
    .select('*')
    .eq('store_id', storeId)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data ?? []) as Product[];
}

export async function createProduct(input: ProductInput): Promise<Product> {
  const client = requireSupabase();
  const { data, error } = await client.from('products').insert(input).select('*').single();
  if (error) throw error;
  return data as Product;
}

export async function updateProduct(
  productId: string,
  patch: Partial<ProductInput>,
): Promise<Product> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('products')
    .update(patch)
    .eq('id', productId)
    .select('*')
    .single();
  if (error) throw error;
  return data as Product;
}

export async function deleteProduct(productId: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('products').delete().eq('id', productId);
  if (error) throw error;
}
