import type { Product, Store } from '../types/database';

/**
 * Supabase env'lari hali ulanmaganda UI ni ko'rib chiqish uchun namuna ma'lumotlar.
 * Haqiqiy Supabase ulanganda bu ma'lumotlar ishlatilmaydi.
 */
export const demoStores: Store[] = [
  {
    id: '11111111-1111-4111-8111-111111111101',
    name: 'Issiq Tanovul',
    slug: 'issiq-tanovul',
    type: 'food',
    description: "Issiq lavash, burger, shaurma va qishki sho'rvalar — uyga issiq holida yetkazamiz.",
    address: "Jalaquduq tumani, Mustaqillik ko'chasi 12",
    landmark: 'Markaziy bozor chorrahasi yonida',
    logo_url: null,
    cover_url:
      'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=900&q=80',
    is_open: true,
    open_time: '15:00',
    close_time: '20:00',
    owner_id: null,
    telegram_chat_id: null,
    created_at: new Date().toISOString(),
  },
  {
    id: '22222222-2222-4222-8222-222222222202',
    name: 'Baraka Market',
    slug: 'baraka-market',
    type: 'grocery',
    description: "Kundalik oziq-ovqat, issiq non, shirinlik, choy va qishki uy to'plamlari.",
    address: "Jalaquduq tumani, Navoiy ko'chasi 45",
    landmark: "Tuman shifoxonasi ro'parasida",
    logo_url: null,
    cover_url:
      'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=900&q=80',
    is_open: true,
    open_time: '15:00',
    close_time: '20:00',
    owner_id: null,
    telegram_chat_id: null,
    created_at: new Date().toISOString(),
  },
];

export const demoProducts: Product[] = [
  {
    id: 'aaaaaaaa-1111-4111-8111-000000000001',
    store_id: '11111111-1111-4111-8111-111111111101',
    name: "Mol go'shtli lavash (Katta)",
    description: "Yumshoq lavash, barra go'sht, pomidor, bodring va maxsus sous.",
    price: 32000,
    category: 'Lavash',
    image_url:
      'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=700&q=80',
    in_stock: true,
    is_combo: false,
    sort_order: 1,
    created_at: new Date().toISOString(),
  },
  {
    id: 'aaaaaaaa-1111-4111-8111-000000000002',
    store_id: '11111111-1111-4111-8111-111111111101',
    name: 'Pishloqli shaurma',
    description: "Qarsildoq non, tovuq go'shti, erigan pishloq va sarimsoqli sous.",
    price: 28000,
    category: 'Fast-food',
    image_url:
      'https://images.unsplash.com/photo-1529006557810-274b9b2fc783?auto=format&fit=crop&w=700&q=80',
    in_stock: true,
    is_combo: false,
    sort_order: 2,
    created_at: new Date().toISOString(),
  },
  {
    id: 'aaaaaaaa-1111-4111-8111-000000000003',
    store_id: '11111111-1111-4111-8111-111111111101',
    name: 'Double Chizburger',
    description: "Ikki qavat mol go'shti kotleti, chedder pishloqi, tuzlangan bodring.",
    price: 35000,
    category: 'Burger',
    image_url:
      'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=700&q=80',
    in_stock: true,
    is_combo: false,
    sort_order: 3,
    created_at: new Date().toISOString(),
  },
  {
    id: 'aaaaaaaa-1111-4111-8111-000000000004',
    store_id: '11111111-1111-4111-8111-111111111101',
    name: 'Issiq manti (6 dona)',
    description: "Qo'lda tugilgan go'shtli manti, smetana bilan.",
    price: 38000,
    category: 'Issiq ovqat',
    image_url:
      'https://images.unsplash.com/photo-1496116218417-1a781b1c416c?auto=format&fit=crop&w=700&q=80',
    in_stock: true,
    is_combo: false,
    sort_order: 4,
    created_at: new Date().toISOString(),
  },
  {
    id: 'aaaaaaaa-1111-4111-8111-000000000005',
    store_id: '11111111-1111-4111-8111-111111111101',
    name: 'Tovuqli fri set',
    description: "Kartoshka fri, 4 dona nuggets va ketchup.",
    price: 26000,
    category: 'Fast-food',
    image_url:
      'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=700&q=80',
    in_stock: false,
    is_combo: false,
    sort_order: 5,
    created_at: new Date().toISOString(),
  },
  {
    id: 'bbbbbbbb-2222-4222-8222-000000000001',
    store_id: '22222222-2222-4222-8222-222222222202',
    name: 'Qishki choy komplekti',
    description: 'Qora choy (200g), limon (3 dona), asal (250g), zanjabil va pechenye.',
    price: 65000,
    category: 'Qishki komplekt',
    image_url:
      'https://images.unsplash.com/photo-1597318181409-cf64d0b5d8a2?auto=format&fit=crop&w=700&q=80',
    in_stock: true,
    is_combo: true,
    sort_order: 1,
    created_at: new Date().toISOString(),
  },
  {
    id: 'bbbbbbbb-2222-4222-8222-000000000002',
    store_id: '22222222-2222-4222-8222-222222222202',
    name: 'Issiq patir non (2 dona)',
    description: "Tandirdan yangi uzilgan yog'li patir.",
    price: 16000,
    category: 'Non',
    image_url:
      'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=700&q=80',
    in_stock: true,
    is_combo: false,
    sort_order: 2,
    created_at: new Date().toISOString(),
  },
  {
    id: 'bbbbbbbb-2222-4222-8222-000000000003',
    store_id: '22222222-2222-4222-8222-222222222202',
    name: 'Yangi sut (1 litr)',
    description: 'Mahalliy tabiiy pasterizatsiyalangan sut.',
    price: 12000,
    category: 'Sut mahsulotlari',
    image_url:
      'https://images.unsplash.com/photo-1563636619-e9143da7973b?auto=format&fit=crop&w=700&q=80',
    in_stock: true,
    is_combo: false,
    sort_order: 3,
    created_at: new Date().toISOString(),
  },
];
