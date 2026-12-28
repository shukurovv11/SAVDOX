# JalaGo — Jalaquduq mahalliy yetkazib berish (MVP)

Jalaquduq tumani uchun Telegram Mini App + veb-sayt. Sovuqda ko'chaga chiqmasdan issiq ovqat va oziq-ovqatga uyga buyurtma berish xizmati.

## 1. Loyiha tuzilmasi
- `GEMINI.md` — arxitektura va xavfsizlik qoidalari
- `src/config/appConfig.ts` — brend nomi (`JalaGo`), ish vaqti, dostavka narxi, operator havolasi
- `supabase/migrations/001_init.sql` — jadvallar, enumlar, indekslar, RLS, Realtime va `product-images` bucket
- `supabase/seed.sql` — 2 ta namuna do'kon, tovarlar va "Qishki choy komplekti"
- `api/orders.ts` — buyurtmani serverda qayta hisoblab saqlash va Telegram xabarlar yuborish
- `api/bot.ts` — Telegram webhook (`/start` + inline tugmalar `callback_query`)
- `vercel.json` — SPA rewrite qoidalari (`/api/*` ga tegmaydi)

## 2. Supabase sozlash
1. [Supabase](https://supabase.com) da yangi loyiha yarating.
2. **SQL Editor** bo'limiga kiring va avval `supabase/migrations/001_init.sql` faylining to'liq matnini qo'yib **Run** bosing.
3. Keyin `supabase/seed.sql` faylini qo'yib **Run** bosing (2 ta do'kon va namuna tovarlar yaratiladi).
4. **Storage** bo'limida `product-images` bucket **Public** holda yaratilganini tekshiring (agar yaratilmagan bo'lsa, qo'lda `product-images` nomli **Public** bucket yarating — `001_init.sql` policy'lari tayyor).
5. **Authentication → Users** bo'limida admin va do'konchi uchun Email/Password foydalanuvchilar yarating. Keyin **SQL Editor** da ularga rol biriktiring:

```sql
-- Admin roli (USER_UUID o'rniga foydalanuvchi UUID sini qo'ying)
insert into public.user_roles (user_id, role)
values ('ADMIN_USER_UUID', 'admin')
on conflict (user_id) do update set role = excluded.role;

-- Do'konchi roli va do'konga biriktirish
insert into public.user_roles (user_id, role)
values ('MERCHANT_USER_UUID', 'merchant')
on conflict (user_id) do update set role = excluded.role;

update public.stores
set owner_id = 'MERCHANT_USER_UUID',
    telegram_chat_id = 123456789 -- do'konchining Telegram ID si
where slug = 'issiq-tanovul';
```

## 3. Lokal ishga tushirish
```bash
npm install
cp .env.example .env
# .env fayliga Supabase URL va anon key ni kiriting
npm run dev
```

> Eslatma: `POST /api/orders` va Telegram webhook Vercel Serverless Functions sifatida ishlaydi (`vercel dev` orqali lokal ham sinash mumkin). Supabase kalitlari ulanmagan bo'lsa, bosh sahifa demo katalog bilan ochiladi.

## 4. Vercel ga joylash (Environment Variables)
Loyihani GitHub orqali Vercel ga ulang va **Settings → Environment Variables** bo'limida `.env.example` dagi barcha kalitlarni qo'shing:

**Frontend (`VITE_*` — brauzerda ko'rinadi):**
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_OPERATOR_TELEGRAM_URL`

**Server (faqat Vercel `/api/*` — hech qachon `VITE_` qilmang!):**
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `TELEGRAM_BOT_TOKEN`
- `ADMIN_CHAT_ID`
- `TELEGRAM_WEBHOOK_SECRET`
- `APP_URL` (masalan: `https://jalago.vercel.app`)
- `OPERATOR_TELEGRAM_URL`
- `COURIER_GROUP_CHAT_ID` (ixtiyoriy, hozircha bo'sh qoldirish mumkin)

## 5. BotFather Menu Button va Webhook ulash
1. `@BotFather` ga `/newbot` yuborib bot yarating va tokenni `TELEGRAM_BOT_TOKEN` ga qo'ying.
2. `@BotFather` da `/setmenubutton` (yoki `/mybots → Bot Settings → Menu Button`) orqali Vercel manzilingizni (`https://your-project.vercel.app`) Mini App sifatida ulang.
3. Quyidagi `curl` buyrug'i bilan webhookni ulang:

```bash
curl -X POST "https://api.telegram.org/botYOUR_TELEGRAM_BOT_TOKEN/setWebhook" \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://your-project.vercel.app/api/bot",
    "secret_token": "YOUR_TELEGRAM_WEBHOOK_SECRET",
    "allowed_updates": ["message", "callback_query"]
  }'
```

Webhook holatini tekshirish:
```bash
curl "https://api.telegram.org/botYOUR_TELEGRAM_BOT_TOKEN/getWebhookInfo"
```

## 6. Sahifalar
- `/` — Mijoz bosh sahifasi (qidiruv, filtr, do'konlar, tovarlar, ovozli zakas tugmasi)
- `/store/:slug` — Do'kon sahifasi
- `/cart` — Yig'ma savat (`localStorage`)
- `/checkout` — Buyurtma rasmiylashtirish (majburiy mo'ljal, geolokatsiya, to'lov usuli)
- `/order-success` — Buyurtma raqami va qisqa chek
- `/merchant` — Do'konchi kabineti (`Zakaslar`, `Tovarlarim`, `Qo'shish/Tahrirlash`)
- `/admin` — Admin panel (barcha buyurtmalar, do'konlar, sozlamalar)
