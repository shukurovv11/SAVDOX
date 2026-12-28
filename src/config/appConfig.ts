/**
 * Loyiha bo'yicha yagona o'zgaruvchan sozlamalar fayli.
 * Brend nomi, hudud, ish vaqti, yetkazish narxi va havolalar faqat shu yerda tahrirlanadi.
 * Supabase `app_settings` jadvalida qiymatlar o'zgartirilsa, ular ustun turadi.
 */
export const appConfig = {
  brandName: 'SAVDOX',
  regionName: 'Jalaquduq',
  tagline: "Sovuqda ko'chaga chiqmang — uyga yetkazamiz",
  timezone: 'Asia/Tashkent',

  workingHours: {
    openTime: '15:00',
    closeTime: '20:00',
  },

  delivery: {
    fee: 10000, // so'm
    freeThreshold: 150000, // so'mdan oshsa bepul
    prepayRecommendThreshold: 150000, // so'mdan oshsa oldindan to'lov tavsiya xabari
  },

  payment: {
    cardNumber: '9860 **** **** 0000',
    cardHolder: 'JalaGo Yetkazish',
    note: "Oldindan to'lov chekini operatorga yuboring.",
  },

  operatorTelegramUrl:
    (import.meta.env.VITE_OPERATOR_TELEGRAM_URL as string | undefined)?.trim() ||
    'https://t.me/JalaGoOperator',

  currencyLabel: "so'm",
  storageBucket: 'product-images',
  maxImageWidth: 800,
  cartStorageKey: 'jalago_cart_v1',
  lastOrderStorageKey: 'jalago_last_order_v1',

  /** Hozirgi bosqichda UI filtrida ko'rinadigan do'kon turlari (clothing keyinroq qo'shiladi) */
  visibleStoreFilters: [
    { key: 'all', label: 'Barchasi' },
    { key: 'food', label: 'Issiq ovqat' },
    { key: 'grocery', label: 'Oziq-ovqat' },
    { key: 'combo', label: 'Qishki komplekt' },
  ] as const,
} as const;

export type HomeFilterKey = (typeof appConfig.visibleStoreFilters)[number]['key'];
