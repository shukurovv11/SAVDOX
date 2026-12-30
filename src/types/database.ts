export type AppRole = 'admin' | 'merchant' | 'courier';

export type StoreType = 'food' | 'grocery' | 'clothing' | 'other';

export type PaymentMethod = 'cash' | 'card_on_delivery' | 'card_prepay';

export type PaymentStatus = 'pending' | 'paid';

export type OrderStatus =
  | 'new'
  | 'accepted'
  | 'ready'
  | 'delivering'
  | 'delivered'
  | 'cancelled';

export type OrderItemStatus = 'new' | 'accepted' | 'ready';

export interface Store {
  id: string;
  name: string;
  slug: string;
  type: StoreType;
  description: string | null;
  address: string | null;
  landmark: string | null;
  logo_url: string | null;
  cover_url: string | null;
  is_open: boolean;
  open_time: string;
  close_time: string;
  owner_id: string | null;
  telegram_chat_id: number | null;
  created_at: string;
}

export interface Product {
  id: string;
  store_id: string;
  name: string;
  description: string | null;
  price: number;
  category: string;
  image_url: string | null;
  in_stock: boolean;
  is_combo: boolean;
  sort_order: number;
  created_at: string;
}

export interface Order {
  id: string;
  order_number: number;
  customer_name: string;
  customer_phone: string;
  telegram_id: number | null;
  address_text: string | null;
  landmark: string;
  lat: number | null;
  lng: number | null;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  delivery_fee: number;
  subtotal: number;
  total: number;
  note: string | null;
  status: OrderStatus;
  courier_id: string | null;
  is_returning_customer: boolean;
  created_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  store_id: string;
  product_name: string;
  unit_price: number;
  qty: number;
  item_status: OrderItemStatus;
  created_at: string;
}

export interface OrderWithItems extends Order {
  order_items: OrderItem[];
}

export interface EffectiveSettings {
  openTime: string;
  closeTime: string;
  deliveryFee: number;
  freeThreshold: number;
  prepayRecommendThreshold: number;
  cardNumber: string;
  cardHolder: string;
  paymentNote: string;
}

export interface CartItem {
  productId: string;
  storeId: string;
  storeName: string;
  storeSlug: string;
  name: string;
  price: number;
  imageUrl: string | null;
  qty: number;
}

export interface CreateOrderPayload {
  customerName: string;
  customerPhone: string;
  telegramId: number | null;
  addressText: string;
  landmark: string;
  lat: number | null;
  lng: number | null;
  paymentMethod: PaymentMethod;
  note: string;
  items: Array<{ productId: string; qty: number }>;
}

export interface CreateOrderResponse {
  orderId: string;
  orderNumber: number;
  subtotal: number;
  deliveryFee: number;
  total: number;
  paymentMethod: PaymentMethod;
  isReturningCustomer: boolean;
  landmark: string;
  customerName: string;
  customerPhone: string;
  createdAt: string;
  items: Array<{
    productName: string;
    storeName: string;
    unitPrice: number;
    qty: number;
  }>;
  adminNotified?: boolean;
  telegramWarning?: string;
}

export interface MerchantOrderGroup {
  order: Order;
  items: OrderItem[];
}
