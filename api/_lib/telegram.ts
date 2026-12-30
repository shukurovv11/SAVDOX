import { formatUzs } from './settings.js';

export interface InlineKeyboardButton {
  text: string;
  callback_data?: string;
  url?: string;
  web_app?: { url: string };
}

export interface TelegramCallResult<T = unknown> {
  ok: boolean;
  result?: T;
  error?: string;
  status?: number;
}

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getBotToken(): string | null {
  const token = (process.env.TELEGRAM_BOT_TOKEN || '').trim().replace(/^["']|["']$/g, '');
  return token.length > 0 ? token : null;
}

async function callTelegram<T = unknown>(
  method: string,
  payload: Record<string, unknown>,
): Promise<TelegramCallResult<T>> {
  const token = getBotToken();
  if (!token) {
    console.error(`Telegram API [${method}]: TELEGRAM_BOT_TOKEN o'rnatilmagan.`);
    return { ok: false, error: "TELEGRAM_BOT_TOKEN o'rnatilmagan." };
  }

  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const data = (await response.json().catch(() => null)) as
      | { ok?: boolean; result?: T; description?: string; error_code?: number }
      | null;

    if (!response.ok || !data?.ok) {
      const desc = data?.description || response.statusText || `HTTP ${response.status}`;
      console.error(`Telegram API [${method}] xatosi:`, {
        httpStatus: response.status,
        errorCode: data?.error_code,
        description: desc,
        chatId: payload.chat_id,
      });
      return {
        ok: false,
        status: data?.error_code ?? response.status,
        error: desc,
      };
    }
    return { ok: true, result: data.result };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`Telegram API [${method}] ulanish xatosi:`, message);
    return { ok: false, error: message };
  }
}

export async function sendTelegramMessage(
  chatId: string | number,
  text: string,
  inlineKeyboard?: InlineKeyboardButton[][],
): Promise<TelegramCallResult> {
  const payload: Record<string, unknown> = {
    chat_id: chatId,
    text,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
  };
  if (inlineKeyboard && inlineKeyboard.length > 0) {
    payload.reply_markup = { inline_keyboard: inlineKeyboard };
  }
  return callTelegram('sendMessage', payload);
}

export async function sendTelegramLocation(
  chatId: string | number,
  latitude: number,
  longitude: number,
): Promise<TelegramCallResult> {
  return callTelegram('sendLocation', {
    chat_id: chatId,
    latitude,
    longitude,
  });
}

export async function answerCallbackQuery(
  callbackQueryId: string,
  text?: string,
  showAlert: boolean = false,
): Promise<void> {
  await callTelegram('answerCallbackQuery', {
    callback_query_id: callbackQueryId,
    text,
    show_alert: showAlert,
  });
}

export async function editMessageText(
  chatId: string | number,
  messageId: number,
  text: string,
  inlineKeyboard?: InlineKeyboardButton[][],
): Promise<void> {
  const payload: Record<string, unknown> = {
    chat_id: chatId,
    message_id: messageId,
    text,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
  };
  if (inlineKeyboard) {
    payload.reply_markup = { inline_keyboard: inlineKeyboard };
  }
  await callTelegram('editMessageText', payload);
}

export async function editMessageReplyMarkup(
  chatId: string | number,
  messageId: number,
  inlineKeyboard: InlineKeyboardButton[][],
): Promise<void> {
  await callTelegram('editMessageReplyMarkup', {
    chat_id: chatId,
    message_id: messageId,
    reply_markup: { inline_keyboard: inlineKeyboard },
  });
}

/**
 * Kelajakda tashqi kuryerlar guruhi ulanganda ishlatiladi.
 * `COURIER_GROUP_CHAT_ID` env bo'sh bo'lsa jim o'tadi (hech narsa yubormaydi).
 */
export async function notifyCourierGroup(params: {
  orderId: string;
  orderNumber: number;
  storeName: string;
  landmark: string;
  deliveryFee: number;
  total: number;
}): Promise<void> {
  const groupChatId = (process.env.COURIER_GROUP_CHAT_ID || '').trim();
  if (!groupChatId) return;

  const text = [
    `<b>🛵 Yangi tayyor zakas! #${params.orderNumber}</b>`,
    `Do'kon: <b>${escapeHtml(params.storeName)}</b>`,
    `Mo'ljal: <b>${escapeHtml(params.landmark)}</b>`,
    `Yetkazish haqi: ${params.deliveryFee === 0 ? 'Bepul' : formatUzs(params.deliveryFee)}`,
    `Jami summa: <b>${formatUzs(params.total)}</b>`,
  ].join('\n');

  await sendTelegramMessage(groupChatId, text, [
    [
      {
        text: '🙋 Men olaman',
        callback_data: `cour:take:${params.orderId}`,
      },
    ],
  ]);
}
