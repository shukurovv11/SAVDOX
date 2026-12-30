import { parseJsonBody, type ApiRequest, type ApiResponse } from './_lib/http.js';
import { formatUzs, getDeliverySettings } from './_lib/settings.js';
import { getSupabaseAdmin } from './_lib/supabaseAdmin.js';
import {
  escapeHtml,
  sendTelegramLocation,
  sendTelegramMessage,
} from './_lib/telegram.js';

type PaymentMethod = 'cash' | 'card_on_delivery' | 'card_prepay';

interface OrderRequestBody {
  customerName?: unknown;
  customerPhone?: unknown;
  telegramId?: unknown;
  addressText?: unknown;
  landmark?: unknown;
  lat?: unknown;
  lng?: unknown;
  paymentMethod?: unknown;
  note?: unknown;
  items?: unknown;
}

interface ProductRow {
  id: string;
  store_id: string;
  name: string;
  price: number;
  in_stock: boolean;
}

interface StoreRow {
  id: string;
  name: string;
  telegram_chat_id: number | null;
}

const paymentLabels: Record<PaymentMethod, string> = {
  cash: 'Yetkazib berganda (Naqd)',
  card_on_delivery: "Eshik oldida karta o'tkazma",
  card_prepay: "Oldindan kartaga o'tkazma",
};

function normalizePhone(raw: string): string {
  let digits = raw.replace(/\D/g, '');
  if (digits.length === 9) digits = `998${digits}`;
  return digits.startsWith('998') ? `+${digits.slice(0, 12)}` : raw.trim();
}

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: "Faqat POST so'rov qabul qilinadi." });
    return;
  }

  const body = parseJsonBody<OrderRequestBody>(req.body);
  if (!body) {
    res.status(400).json({ error: "So'rov ma'lumotlari noto'g'ri." });
    return;
  }

  const customerName = typeof body.customerName === 'string' ? body.customerName.trim() : '';
  const rawPhone = typeof body.customerPhone === 'string' ? body.customerPhone.trim() : '';
  const customerPhone = normalizePhone(rawPhone);
  const landmark = typeof body.landmark === 'string' ? body.landmark.trim() : '';
  const addressText = typeof body.addressText === 'string' ? body.addressText.trim() : '';
  const note = typeof body.note === 'string' ? body.note.trim() : '';

  const telegramId =
    typeof body.telegramId === 'number' && Number.isInteger(body.telegramId) && body.telegramId > 0
      ? body.telegramId
      : null;

  const lat =
    typeof body.lat === 'number' && Number.isFinite(body.lat) && Math.abs(body.lat) <= 90
      ? body.lat
      : null;
  const lng =
    typeof body.lng === 'number' && Number.isFinite(body.lng) && Math.abs(body.lng) <= 180
      ? body.lng
      : null;

  const paymentMethod: PaymentMethod =
    body.paymentMethod === 'card_on_delivery' || body.paymentMethod === 'card_prepay'
      ? body.paymentMethod
      : 'cash';

  if (customerName.length < 2) {
    res.status(400).json({ error: 'Iltimos, ismingizni kiriting.' });
    return;
  }
  const phoneDigits = customerPhone.replace(/\D/g, '');
  if (!phoneDigits.startsWith('998') || phoneDigits.length !== 12) {
    res.status(400).json({ error: "Telefon raqam +998 bilan to'g'ri kiritilishi kerak." });
    return;
  }
  if (landmark.length < 3) {
    res.status(400).json({ error: "Mo'ljal majburiy kiritilishi kerak." });
    return;
  }
  if (!Array.isArray(body.items) || body.items.length === 0) {
    res.status(400).json({ error: "Savat bo'sh." });
    return;
  }

  // Bir xil productId larni birlashtirish va qty ni 1..99 oralig'ida tekshirish
  const qtyByProduct = new Map<string, number>();
  for (const rawItem of body.items) {
    if (!rawItem || typeof rawItem !== 'object') {
      res.status(400).json({ error: "Savat tarkibi noto'g'ri." });
      return;
    }
    const candidate = rawItem as { productId?: unknown; qty?: unknown };
    const productId = typeof candidate.productId === 'string' ? candidate.productId.trim() : '';
    const qty = typeof candidate.qty === 'number' ? candidate.qty : NaN;

    if (!productId || !Number.isInteger(qty) || qty < 1 || qty > 99) {
      res.status(400).json({ error: "Mahsulot soni 1 dan 99 gacha butun son bo'lishi kerak." });
      return;
    }
    const merged = (qtyByProduct.get(productId) ?? 0) + qty;
    if (merged > 99) {
      res.status(400).json({ error: "Bitta mahsulotdan ko'pi bilan 99 dona buyurtma berish mumkin." });
      return;
    }
    qtyByProduct.set(productId, merged);
  }

  let supabase;
  try {
    supabase = getSupabaseAdmin();
  } catch (err) {
    res.status(500).json({
      error:
        err instanceof Error
          ? err.message
          : "Server ma'lumotlar bazasi sozlanmagan.",
    });
    return;
  }

  const productIds = Array.from(qtyByProduct.keys());

  // 1. Bazadan haqiqiy narx va in_stock holatini tekshirish
  const { data: productsData, error: productsError } = await supabase
    .from('products')
    .select('id, store_id, name, price, in_stock')
    .in('id', productIds);

  if (productsError) {
    console.error('products lookup error:', productsError);
    res.status(500).json({
      error: `Mahsulotlarni tekshirishda xatolik: ${productsError.message}`,
    });
    return;
  }

  const products = (productsData ?? []) as ProductRow[];
  const productMap = new Map(products.map((p) => [p.id, p]));

  for (const productId of productIds) {
    const product = productMap.get(productId);
    if (!product) {
      res.status(400).json({ error: "Tanlangan mahsulotlardan biri topilmadi." });
      return;
    }
    if (!product.in_stock) {
      res.status(400).json({
        error: `"${product.name}" hozir tugagan. Iltimos, savatdan olib tashlang.`,
      });
      return;
    }
  }

  const storeIds = Array.from(new Set(products.map((p) => p.store_id)));
  const { data: storesData } = await supabase
    .from('stores')
    .select('id, name, telegram_chat_id')
    .in('id', storeIds);

  const storeMap = new Map<string, StoreRow>(
    ((storesData ?? []) as StoreRow[]).map((s) => [s.id, s]),
  );

  // 2. Narxlarni serverda qayta hisoblash
  let subtotal = 0;
  const orderItemRows: Array<{
    product_id: string;
    store_id: string;
    product_name: string;
    unit_price: number;
    qty: number;
    item_status: 'new';
  }> = [];

  for (const [productId, qty] of qtyByProduct.entries()) {
    const product = productMap.get(productId)!;
    subtotal += product.price * qty;
    orderItemRows.push({
      product_id: product.id,
      store_id: product.store_id,
      product_name: product.name,
      unit_price: product.price,
      qty,
      item_status: 'new',
    });
  }

  const deliverySettings = await getDeliverySettings(supabase);
  const deliveryFee =
    subtotal > deliverySettings.freeThreshold ? 0 : deliverySettings.fee;
  const total = subtotal + deliveryFee;

  // 3. Doimiy mijoz tekshiruvi (delivered buyurtma bormi?)
  let isReturningCustomer = false;
  try {
    let query = supabase
      .from('orders')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'delivered');

    if (telegramId !== null) {
      query = query.or(`customer_phone.eq.${customerPhone},telegram_id.eq.${telegramId}`);
    } else {
      query = query.eq('customer_phone', customerPhone);
    }

    const { count } = await query;
    isReturningCustomer = (count ?? 0) > 0;
  } catch {
    isReturningCustomer = false;
  }

  // 4. orders va order_items ni saqlash
  const { data: createdOrder, error: orderError } = await supabase
    .from('orders')
    .insert({
      customer_name: customerName,
      customer_phone: customerPhone,
      telegram_id: telegramId,
      address_text: addressText || null,
      landmark,
      lat,
      lng,
      payment_method: paymentMethod,
      payment_status: 'pending',
      delivery_fee: deliveryFee,
      subtotal,
      total,
      note: note || null,
      status: 'new',
      is_returning_customer: isReturningCustomer,
    })
    .select('id, order_number, created_at')
    .single();

  if (orderError || !createdOrder) {
    console.error('order insert error:', orderError);
    res.status(500).json({
      error: `Buyurtmani saqlashda xatolik: ${orderError?.message || "noma'lum xato"}`,
    });
    return;
  }

  const itemsToInsert = orderItemRows.map((row) => ({
    order_id: createdOrder.id,
    ...row,
  }));

  const { error: itemsError } = await supabase.from('order_items').insert(itemsToInsert);
  if (itemsError) {
    console.error('order_items insert error:', itemsError);
    await supabase.from('orders').delete().eq('id', createdOrder.id);
    res.status(500).json({
      error: `Buyurtma tarkibini saqlashda xatolik: ${itemsError.message}`,
    });
    return;
  }

  // 5. Telegram xabarnomalar (admin + do'konchilar)
  const adminChatId = (process.env.ADMIN_CHAT_ID || '').trim().replace(/^["']|["']$/g, '');
  const hasBotToken = Boolean(
    (process.env.TELEGRAM_BOT_TOKEN || '').trim().replace(/^["']|["']$/g, ''),
  );
  const warnings: string[] = [];
  let adminNotified = false;

  if (!hasBotToken) {
    const msg = "TELEGRAM_BOT_TOKEN o'rnatilmagan";
    console.error('Admin notification skipped:', msg);
    warnings.push(msg);
  } else if (!adminChatId) {
    const msg = "ADMIN_CHAT_ID o'rnatilmagan";
    console.error('Admin notification skipped:', msg);
    warnings.push(msg);
  } else {
    const itemsText = orderItemRows
      .map((item) => {
        const storeName = storeMap.get(item.store_id)?.name ?? "Do'kon";
        return `• ${escapeHtml(item.product_name)} × ${item.qty} = <b>${formatUzs(
          item.unit_price * item.qty,
        )}</b> <i>(${escapeHtml(storeName)})</i>`;
      })
      .join('\n');

    const newCustomerWarning = !isReturningCustomer
      ? "\n\n<b>⚠️ Yangi mijoz — qo'ng'iroq qilib tasdiqla!</b>"
      : '';

    const adminMessage = [
      `<b>🛍 Yangi buyurtma #${createdOrder.order_number}</b>`,
      `Mijoz: <b>${escapeHtml(customerName)}</b>`,
      `Telefon: <code>${escapeHtml(customerPhone)}</code>`,
      `Mo'ljal: <b>${escapeHtml(landmark)}</b>`,
      addressText ? `Manzil: ${escapeHtml(addressText)}` : null,
      `To'lov: <b>${paymentLabels[paymentMethod]}</b>`,
      note ? `Izoh: <i>${escapeHtml(note)}</i>` : null,
      '',
      '<b>Tovarlar:</b>',
      itemsText,
      '',
      `Tovarlar: ${formatUzs(subtotal)}`,
      `Yetkazish: ${deliveryFee === 0 ? 'Bepul' : formatUzs(deliveryFee)}`,
      `<b>Jami: ${formatUzs(total)}</b>`,
      newCustomerWarning,
    ]
      .filter((line) => line !== null)
      .join('\n');

    const adminSendRes = await sendTelegramMessage(adminChatId, adminMessage, [
      [
        { text: '✅ Qabul qildim', callback_data: `adm:accepted:${createdOrder.id}` },
        { text: "🛵 Yo'lda", callback_data: `adm:delivering:${createdOrder.id}` },
      ],
      [
        { text: '📦 Topshirdim', callback_data: `adm:delivered:${createdOrder.id}` },
        { text: '❌ Bekor', callback_data: `adm:cancelled:${createdOrder.id}` },
      ],
    ]);

    if (adminSendRes.ok) {
      adminNotified = true;
    } else {
      const msg = `Telegram admin xabari yuborilmadi (${adminSendRes.status ?? 'err'}): ${
        adminSendRes.error || "noma'lum xato"
      }`;
      console.error('Admin sendMessage failed:', msg);
      warnings.push(msg);
    }

    if (lat !== null && lng !== null) {
      const locRes = await sendTelegramLocation(adminChatId, lat, lng);
      if (!locRes.ok) {
        console.error('Admin sendLocation failed:', locRes.error);
      }
    }
  }

  // Har bir do'konga faqat o'z tovarlari va [Tayyor] tugmasi
  if (hasBotToken) {
    for (const storeId of storeIds) {
      const store = storeMap.get(storeId);
      if (!store?.telegram_chat_id) continue;

      const storeItems = orderItemRows.filter((i) => i.store_id === storeId);
      const storeSubtotal = storeItems.reduce((sum, i) => sum + i.unit_price * i.qty, 0);
      const storeLines = storeItems
        .map(
          (i) =>
            `• ${escapeHtml(i.product_name)} × ${i.qty} — ${formatUzs(
              i.unit_price * i.qty,
            )}`,
        )
        .join('\n');

      const merchantMsg = [
        `<b>🔔 Yangi zakas #${createdOrder.order_number}</b>`,
        `Do'kon: <b>${escapeHtml(store.name)}</b>`,
        note ? `Izoh: <i>${escapeHtml(note)}</i>` : null,
        '',
        storeLines,
        '',
        `Do'kon qismi jami: <b>${formatUzs(storeSubtotal)}</b>`,
      ]
        .filter((line) => line !== null)
        .join('\n');

      const merchRes = await sendTelegramMessage(store.telegram_chat_id, merchantMsg, [
        [
          {
            text: '✅ Tayyor',
            callback_data: `mer:ready:${createdOrder.id}:${storeId}`,
          },
        ],
      ]);
      if (!merchRes.ok) {
        console.error(`Merchant (${store.name}) sendMessage failed:`, merchRes.error);
      }
    }
  }

  res.status(201).json({
    orderId: createdOrder.id,
    orderNumber: createdOrder.order_number,
    subtotal,
    deliveryFee,
    total,
    paymentMethod,
    isReturningCustomer,
    landmark,
    customerName,
    customerPhone,
    createdAt: createdOrder.created_at,
    items: orderItemRows.map((i) => ({
      productName: i.product_name,
      storeName: storeMap.get(i.store_id)?.name ?? "Do'kon",
      unitPrice: i.unit_price,
      qty: i.qty,
    })),
    adminNotified,
    ...(warnings.length > 0 ? { telegramWarning: warnings.join(' | ') } : {}),
  });
}
