import type { CreateOrderPayload, CreateOrderResponse } from '../types/database';

const ORDER_TIMEOUT_MS = 25_000;

/**
 * Buyurtmani faqat server endpoint (`/api/orders`) orqali yuboradi.
 * Narx va yetkazib berish haqi serverda qayta hisoblanadi.
 */
export async function submitOrder(
  payload: CreateOrderPayload,
): Promise<CreateOrderResponse> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), ORDER_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
  } catch (err) {
    window.clearTimeout(timeoutId);
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error(
        "So'rov vaqti tugadi (25 soniya). Internet juda sekin bo'lishi mumkin — qayta urinib ko'ring.",
      );
    }
    throw new Error(
      "Internet aloqasi yo'q yoki serverga ulanib bo'lmadi. Aloqani tekshirib qayta urinib ko'ring.",
    );
  } finally {
    window.clearTimeout(timeoutId);
  }

  const rawText = await response.text().catch(() => '');
  let data: (CreateOrderResponse & { error?: string; message?: string }) | null = null;
  if (rawText) {
    try {
      data = JSON.parse(rawText) as CreateOrderResponse & {
        error?: string;
        message?: string;
      };
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const serverMessage =
      data?.error ||
      data?.message ||
      (rawText
        ? rawText.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 180)
        : response.statusText || "Server xatoligi");

    throw new Error(`Xato (${response.status}): ${serverMessage}`);
  }

  if (!data || typeof data.orderNumber !== 'number') {
    const snippet = rawText
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 120);
    throw new Error(
      `Xato (${response.status}): Server kutilmagan javob qaytardi${
        snippet ? ` (${snippet})` : ''
      }.`,
    );
  }

  return data;
}
