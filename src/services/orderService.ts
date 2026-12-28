import type { CreateOrderPayload, CreateOrderResponse } from '../types/database';

/**
 * Buyurtmani faqat server endpoint (`/api/orders`) orqali yuboradi.
 * Narx va yetkazib berish haqi serverda qayta hisoblanadi.
 */
export async function submitOrder(
  payload: CreateOrderPayload,
): Promise<CreateOrderResponse> {
  const response = await fetch('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = (await response.json().catch(() => null)) as
    | (CreateOrderResponse & { error?: string })
    | null;

  if (!response.ok || !data) {
    throw new Error(
      data?.error ||
        "Buyurtmani yuborib bo'lmadi. Internet aloqasini tekshirib qayta urinib ko'ring.",
    );
  }

  return data;
}
