import { getHeader, parseJsonBody, type ApiRequest, type ApiResponse } from './_lib/http.js';
import { getSupabaseAdmin } from './_lib/supabaseAdmin.js';
import {
  answerCallbackQuery,
  editMessageReplyMarkup,
  escapeHtml,
  notifyCourierGroup,
  sendTelegramMessage,
} from './_lib/telegram.js';

interface TelegramUpdate {
  message?: {
    chat: { id: number; type: string };
    from?: { id: number; first_name?: string; username?: string };
    text?: string;
  };
  callback_query?: {
    id: string;
    from: { id: number; first_name?: string; username?: string };
    data?: string;
    message?: {
      message_id: number;
      chat: { id: number; type: string };
    };
  };
}

const statusLabels: Record<string, string> = {
  accepted: 'Qabul qilindi',
  ready: 'Tayyor',
  delivering: "Yo'lda",
  delivered: 'Topshirildi',
  cancelled: 'Bekor qilindi',
};

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  // Webhook secret tekshiruvi (o'rnatilgan bo'lsa majburiy)
  const expectedSecret = (process.env.TELEGRAM_WEBHOOK_SECRET || '').trim();
  if (expectedSecret) {
    const provided = getHeader(req, 'x-telegram-bot-api-secret-token');
    if (provided !== expectedSecret) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
  }

  const update = parseJsonBody<TelegramUpdate>(req.body);
  if (!update) {
    res.status(200).json({ ok: true });
    return;
  }

  // 1. /start komandasi
  if (update.message?.text?.startsWith('/start')) {
    const chatId = update.message.chat.id;
    const appUrl = (process.env.APP_URL || '').trim();
    const operatorUrl =
      (process.env.OPERATOR_TELEGRAM_URL || '').trim() || 'https://t.me/JalaGoOperator';

    const buttons = [];
    if (appUrl.startsWith('https://')) {
      buttons.push([{ text: '🛒 Buyurtma berish', web_app: { url: appUrl } }]);
    }
    buttons.push([{ text: '💬 Operatorga yozish', url: operatorUrl }]);

    await sendTelegramMessage(
      chatId,
      [
        '<b>Assalomu alaykum!</b>',
        "Sovuqda ko'chaga chiqmang — Jalaquduq bo'ylab yetkazamiz.",
        '',
        'Quyidagi tugma orqali issiq ovqat va oziq-ovqatga buyurtma bering yoki operatorga yozing.',
      ].join('\n'),
      buttons,
    );

    res.status(200).json({ ok: true });
    return;
  }

  // 1.1. Faqat admin uchun yopiq /admin komandasi
  if (update.message?.text?.startsWith('/admin')) {
    const chatId = update.message.chat.id;
    const adminChatId = (process.env.ADMIN_CHAT_ID || '').trim().replace(/^["']|["']$/g, '');
    const appUrl = (process.env.APP_URL || '').trim().replace(/\/+$/, '');

    if (!adminChatId || String(chatId) !== adminChatId) {
      res.status(200).json({ ok: true });
      return;
    }

    if (!appUrl.startsWith('https://')) {
      await sendTelegramMessage(chatId, "APP_URL https:// bilan sozlanmagan.");
      res.status(200).json({ ok: true });
      return;
    }

    await sendTelegramMessage(
      chatId,
      [
        '<b>⚙️ Admin boshqaruv paneli</b>',
        "Tovarlar qo'shish/o'chirish, zakaslar, do'konlar va sozlamalarni boshqarish uchun quyidagi tugmani bosing.",
      ].join('\n'),
      [
        [{ text: '🛠 Admin panelni ochish', web_app: { url: `${appUrl}/admin` } }],
        [{ text: "🏪 Do'konchi kabineti", web_app: { url: `${appUrl}/merchant` } }],
      ],
    );

    res.status(200).json({ ok: true });
    return;
  }

  // 2. Inline tugma bosilganda (callback_query)
  if (update.callback_query) {
    const cb = update.callback_query;
    const data = cb.data || '';
    const senderId = String(cb.from.id);
    const chatId = cb.message?.chat.id;
    const messageId = cb.message?.message_id;

    const adminChatId = (process.env.ADMIN_CHAT_ID || '').trim();
    const courierGroupChatId = (process.env.COURIER_GROUP_CHAT_ID || '').trim();

    let supabase;
    try {
      supabase = getSupabaseAdmin();
    } catch {
      await answerCallbackQuery(cb.id, 'Server bazasi sozlanmagan', true);
      res.status(200).json({ ok: true });
      return;
    }

    // Admin amallari: adm:<status>:<orderId>
    if (data.startsWith('adm:')) {
      if (!adminChatId || senderId !== adminChatId) {
        await answerCallbackQuery(cb.id, 'Sizda bu amal uchun ruxsat yo\'q.', true);
        res.status(200).json({ ok: true });
        return;
      }

      const [, status, orderId] = data.split(':');
      if (!orderId || !statusLabels[status]) {
        await answerCallbackQuery(cb.id, "Noto'g'ri amal", true);
        res.status(200).json({ ok: true });
        return;
      }

      const { error } = await supabase
        .from('orders')
        .update({ status })
        .eq('id', orderId);

      if (error) {
        await answerCallbackQuery(cb.id, "Holatni yangilab bo'lmadi", true);
      } else {
        await answerCallbackQuery(cb.id, `Holat: ${statusLabels[status]}`);
        if (chatId && messageId) {
          await editMessageReplyMarkup(chatId, messageId, [
            [
              {
                text: `Holat: ${statusLabels[status]}`,
                callback_data: 'noop',
              },
            ],
            [
              { text: '✅ Qabul qildim', callback_data: `adm:accepted:${orderId}` },
              { text: "🛵 Yo'lda", callback_data: `adm:delivering:${orderId}` },
            ],
            [
              { text: '📦 Topshirdim', callback_data: `adm:delivered:${orderId}` },
              { text: '❌ Bekor', callback_data: `adm:cancelled:${orderId}` },
            ],
          ]);
        }
      }

      res.status(200).json({ ok: true });
      return;
    }

    // Do'konchi amali: mer:ready:<orderId>:<storeId>
    if (data.startsWith('mer:ready:')) {
      const [, , orderId, storeId] = data.split(':');
      if (!orderId || !storeId) {
        await answerCallbackQuery(cb.id, "Noto'g'ri ma'lumot", true);
        res.status(200).json({ ok: true });
        return;
      }

      const { data: store } = await supabase
        .from('stores')
        .select('id, name, telegram_chat_id')
        .eq('id', storeId)
        .maybeSingle();

      const allowedMerchant =
        (store?.telegram_chat_id !== null &&
          store?.telegram_chat_id !== undefined &&
          String(store.telegram_chat_id) === senderId) ||
        (adminChatId && senderId === adminChatId);

      if (!allowedMerchant) {
        await answerCallbackQuery(cb.id, "Sizda bu do'kon uchun ruxsat yo'q.", true);
        res.status(200).json({ ok: true });
        return;
      }

      await supabase
        .from('order_items')
        .update({ item_status: 'ready' })
        .eq('order_id', orderId)
        .eq('store_id', storeId);

      // Buyurtmadagi barcha item'lar tayyor bo'lsa orders.status ni ham 'ready' qilish
      const { data: allItems } = await supabase
        .from('order_items')
        .select('item_status')
        .eq('order_id', orderId);

      const allReady =
        Array.isArray(allItems) &&
        allItems.length > 0 &&
        allItems.every((i) => i.item_status === 'ready');

      const { data: order } = await supabase
        .from('orders')
        .select('order_number, landmark, delivery_fee, total, status')
        .eq('id', orderId)
        .maybeSingle();

      if (allReady && order && (order.status === 'new' || order.status === 'accepted')) {
        await supabase.from('orders').update({ status: 'ready' }).eq('id', orderId);
      }

      await answerCallbackQuery(cb.id, 'Zakas tayyor deb belgilandi!');
      if (chatId && messageId) {
        await editMessageReplyMarkup(chatId, messageId, [
          [{ text: '✅ Tayyor deb belgilandi', callback_data: 'noop' }],
        ]);
      }

      // Adminga xabar + kuryer guruhi sozlangan bo'lsa guruhga tashlash
      if (adminChatId && order) {
        await sendTelegramMessage(
          adminChatId,
          `📦 <b>${escapeHtml(store?.name ?? "Do'kon")}</b> #${order.order_number} zakasni <b>TAYYOR</b> qildi!`,
        );
      }

      if (order) {
        await notifyCourierGroup({
          orderId,
          orderNumber: order.order_number,
          storeName: store?.name ?? "Do'kon",
          landmark: order.landmark,
          deliveryFee: order.delivery_fee,
          total: order.total,
        });
      }

      res.status(200).json({ ok: true });
      return;
    }

    // Kuryer guruhi amali: cour:take:<orderId>
    if (data.startsWith('cour:take:')) {
      const fromCourierGroup =
        Boolean(courierGroupChatId) && String(chatId ?? '') === courierGroupChatId;
      const isAdminSender = Boolean(adminChatId) && senderId === adminChatId;

      if (!fromCourierGroup && !isAdminSender) {
        await answerCallbackQuery(cb.id, 'Faqat kuryer guruhidan qabul qilish mumkin.', true);
        res.status(200).json({ ok: true });
        return;
      }

      const orderId = data.split(':')[2];
      if (!orderId) {
        await answerCallbackQuery(cb.id, "Buyurtma topilmadi", true);
        res.status(200).json({ ok: true });
        return;
      }

      await supabase.from('orders').update({ status: 'delivering' }).eq('id', orderId);
      const courierName = cb.from.first_name || cb.from.username || `ID ${cb.from.id}`;

      await answerCallbackQuery(cb.id, 'Zakas sizga biriktirildi!');
      if (chatId && messageId) {
        await editMessageReplyMarkup(chatId, messageId, [
          [{ text: `🛵 Oldi: ${courierName}`, callback_data: 'noop' }],
        ]);
      }

      if (adminChatId) {
        await sendTelegramMessage(
          adminChatId,
          `🛵 Kuryer <b>${escapeHtml(courierName)}</b> zakasni oldi (ID: <code>${escapeHtml(orderId)}</code>).`,
        );
      }

      res.status(200).json({ ok: true });
      return;
    }

    await answerCallbackQuery(cb.id);
  }

  res.status(200).json({ ok: true });
}
