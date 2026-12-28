# JalaGo — Loyiha arxitektura va xavfsizlik qoidalari

Ushbu fayl loyiha bo'yicha barcha keyingi o'zgarishlar va kengaytirishlar uchun majburiy qoidalarni belgilaydi.

## 1. Texnologik stek
- **Frontend:** Vite + React + TypeScript + Tailwind CSS
- **Telegram Mini App:** `https://telegram.org/js/telegram-web-app.js` (oddiy brauzerda ham to'liq fallback bilan ishlaydi)
- **Ma'lumotlar bazasi / Auth / Storage / Realtime:** Supabase (PostgreSQL + RLS + Email/Password Auth + `product-images` bucket)
- **Serverless Backend:** Vercel Serverless Functions (`/api/*`)

## 2. Modulli arxitektura
- Komponentlar kichik, qayta ishlatiladigan va bitta vazifaga yo'naltirilgan bo'lishi kerak.
- Barcha ma'lumotlar bazasi va API chaqiruvlari `src/services/` qatlami orqali amalga oshiriladi (komponent ichida to'g'ridan-to'g'ri fetch/supabase yozilmaydi).
- Brend nomi, hudud, ish vaqti, yetkazib berish narxi, bepul yetkazish chegarasi, oldindan to'lov tavsiya chegarasi va operator havolasi **faqat** `src/config/appConfig.ts` faylida saqlanadi (va DB `app_settings` jadvali bilan ustidan yoziladi).
- Kelajakdagi kengaytirishlar uchun `clothing` do'kon turi va `courier_id` / `COURIER_GROUP_CHAT_ID` maydonlari tayyor holatda saqlanadi.

## 3. Xavfsizlik qoidalari (qat'iy)
- `SUPABASE_SERVICE_ROLE_KEY` va `TELEGRAM_BOT_TOKEN` **faqat** `/api/*` server fayllarida ishlatiladi. Frontend kodiga (`src/`, `VITE_*`) hech qachon kirmaydi.
- `anon` roli `orders` va `order_items` jadvallarini `SELECT`, `INSERT`, `UPDATE`, `DELETE` qila olmaydi. Buyurtma faqat `/api/orders` server endpoint orqali yaratiladi.
- Mijozdan kelgan narx, `subtotal`, `delivery_fee` va `total` qiymatlariga hech qachon ishonilmaydi — `/api/orders` har doim `products` jadvalidan real narx va `in_stock` holatini tekshirib qayta hisoblaydi.
- Merchant (do'konchi) faqat `owner_id = auth.uid()` bo'lgan o'z do'koni, o'z tovarlari va shu do'konga tegishli `order_items` / bog'liq `orders` qismini ko'radi va yangilaydi.
- Telegram webhook `TELEGRAM_WEBHOOK_SECRET` o'rnatilgan bo'lsa, `X-Telegram-Bot-Api-Secret-Token` sarlavhasini tekshiradi. `callback_query` harakatlarida Telegram ID ruxsati tekshiriladi.

## 4. UI / UX qoidalari
- **Mobile-first** (360–430px ekranlarda mukammal, lekin planshet/desktopda ham markazlashgan va qulay).
- Zamonaviy minimalist dizayn, yengil animatsiyalar, ortiqcha bezaksiz aniq iyerarxiya.
- Telegram dark/light rejimiga mos (`--tg-theme-*` CSS o'zgaruvchilari + toza dark/light fallback).
- Barcha foydalanuvchi matnlari tabiiy o'zbek tilida (lotin alifbosida).

## 5. Xatolarni tuzatish qoidasi
- Xato chiqqanda butun faylni buzib qayta yozmasdan, avval ildiz sababini (root cause) aniqlab, minimal va aniq o'zgarish kiritiladi.
- Har bir muhim o'zgarishdan keyin `npm run build` xatosiz o'tishi tekshiriladi.
