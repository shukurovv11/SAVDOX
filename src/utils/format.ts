import { appConfig } from '../config/appConfig';
import type { OrderItemStatus, OrderStatus, PaymentMethod, StoreType } from '../types/database';

export function formatPrice(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `${safe.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} ${appConfig.currencyLabel}`;
}

export function formatPhoneDisplay(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('998') && digits.length === 12) {
    return `+998 ${digits.slice(3, 5)} ${digits.slice(5, 8)} ${digits.slice(8, 10)} ${digits.slice(10, 12)}`;
  }
  return phone;
}

export function normalizeUzPhone(input: string): string {
  let digits = input.replace(/\D/g, '');
  if (digits.length === 9) {
    digits = `998${digits}`;
  }
  return digits.startsWith('998') ? `+${digits.slice(0, 12)}` : input.trim();
}

export function isValidUzPhone(input: string): boolean {
  const digits = input.replace(/\D/g, '');
  return (
    (digits.startsWith('998') && digits.length === 12) ||
    digits.length === 9
  );
}

export function formatShortTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('uz-UZ', {
      timeZone: appConfig.timezone,
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function calculateDeliveryFee(
  subtotal: number,
  fee: number,
  freeThreshold: number,
): number {
  if (subtotal <= 0) return 0;
  return subtotal > freeThreshold ? 0 : fee;
}

export const storeTypeLabels: Record<StoreType, string> = {
  food: 'Issiq ovqat',
  grocery: 'Oziq-ovqat',
  clothing: 'Kiyim-kechak',
  other: 'Boshqa',
};

export const paymentMethodLabels: Record<PaymentMethod, string> = {
  cash: 'Yetkazib berganda (Naqd)',
  card_on_delivery: "Eshik oldida karta o'tkazma",
  card_prepay: "Oldindan kartaga o'tkazma",
};

export const orderStatusLabels: Record<OrderStatus, string> = {
  new: 'Yangi',
  accepted: 'Qabul qilindi',
  ready: 'Tayyor',
  delivering: "Yo'lda",
  delivered: 'Topshirildi',
  cancelled: 'Bekor qilindi',
};

export const orderStatusColors: Record<OrderStatus, string> = {
  new: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  accepted: 'bg-sky-500/15 text-sky-400 border-sky-500/30',
  ready: 'bg-violet-500/15 text-violet-400 border-violet-500/30',
  delivering: 'bg-orange-500/15 text-orange-400 border-orange-500/30',
  delivered: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  cancelled: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
};

export const itemStatusLabels: Record<OrderItemStatus, string> = {
  new: 'Yangi',
  accepted: 'Qabul qilindi',
  ready: 'Tayyor',
};

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}
