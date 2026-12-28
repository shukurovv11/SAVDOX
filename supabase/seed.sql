-- =====================================================================
-- JalaGo (Jalaquduq) — seed.sql
-- Namuna sozlamalar, 2 ta do'kon, tovarlar va "Qishki choy komplekti"
-- Qayta ishga tushirish xavfsiz (ON CONFLICT DO NOTHING / DO UPDATE).
-- =====================================================================

-- 1. Ilova sozlamalari
insert into public.app_settings (key, value)
values
  (
    'hours',
    '{"open_time": "15:00", "close_time": "20:00"}'::jsonb
  ),
  (
    'delivery',
    '{"fee": 10000, "free_threshold": 150000, "prepay_recommend_threshold": 150000}'::jsonb
  ),
  (
    'payment',
    '{"card_number": "9860 **** **** 0000", "card_holder": "JalaGo Yetkazish", "note": "Oldindan to''lov chekini operatorga yuboring."}'::jsonb
  )
on conflict (key) do nothing;

-- 2. Namuna do'konlar (2 ta: issiq ovqat / fast-food va oziq-ovqat)
insert into public.stores (
  id,
  name,
  slug,
  type,
  description,
  address,
  landmark,
  logo_url,
  cover_url,
  is_open,
  open_time,
  close_time
)
values
  (
    '11111111-1111-4111-8111-111111111101',
    'Issiq Tanovul',
    'issiq-tanovul',
    'food',
    'Issiq lavash, burger, shaurma va qishki sho''rvalar — uyga issiq holida yetkazamiz.',
    'Jalaquduq tumani, Mustaqillik ko''chasi 12',
    'Markaziy bozor chorrahasi yonida',
    null,
    'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=900&q=80',
    true,
    '15:00',
    '20:00'
  ),
  (
    '22222222-2222-4222-8222-222222222202',
    'Baraka Market',
    'baraka-market',
    'grocery',
    'Kundalik oziq-ovqat, issiq non, shirinlik, choy va qishki uy to''plamlari.',
    'Jalaquduq tumani, Navoiy ko''chasi 45',
    'Tuman shifoxonasi ro''parasida',
    null,
    'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=900&q=80',
    true,
    '15:00',
    '20:00'
  )
on conflict (slug) do update set
  name = excluded.name,
  type = excluded.type,
  description = excluded.description,
  address = excluded.address,
  landmark = excluded.landmark,
  cover_url = excluded.cover_url;

-- 3. Issiq Tanovul (fast-food / issiq ovqat) tovarlari — 6 ta
insert into public.products (
  id, store_id, name, description, price, category, image_url, in_stock, is_combo, sort_order
)
values
  (
    'aaaaaaaa-1111-4111-8111-000000000001',
    '11111111-1111-4111-8111-111111111101',
    'Mol go''shtli lavash (Katta)',
    'Yumshoq lavash, barra go''sht, pomidor, bodring, chipslar va maxsus sous.',
    32000,
    'Lavash',
    'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=700&q=80',
    true,
    false,
    1
  ),
  (
    'aaaaaaaa-1111-4111-8111-000000000002',
    '11111111-1111-4111-8111-111111111101',
    'Pishloqli shaurma',
    'Qarsildoq non, tovuq go''shti, erigan pishloq va sarimsoqli sous.',
    28000,
    'Fast-food',
    'https://images.unsplash.com/photo-1529006557810-274b9b2fc783?auto=format&fit=crop&w=700&q=80',
    true,
    false,
    2
  ),
  (
    'aaaaaaaa-1111-4111-8111-000000000003',
    '11111111-1111-4111-8111-111111111101',
    'Double Chizburger',
    'Ikki qavat mol go''shti kotleti, chedder pishloqi, tuzlangan bodring.',
    35000,
    'Burger',
    'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=700&q=80',
    true,
    false,
    3
  ),
  (
    'aaaaaaaa-1111-4111-8111-000000000004',
    '11111111-1111-4111-8111-111111111101',
    'Issiq manti (6 dona)',
    'Qo''lda tugilgan mayda to''g''ralgan go''shtli manti, smetana bilan.',
    38000,
    'Issiq ovqat',
    'https://images.unsplash.com/photo-1496116218417-1a781b1c416c?auto=format&fit=crop&w=700&q=80',
    true,
    false,
    4
  ),
  (
    'aaaaaaaa-1111-4111-8111-000000000005',
    '11111111-1111-4111-8111-111111111101',
    'Tovuqli fri set',
    'Kartoshka fri (o''rta), 4 dona qarsildoq nuggets va ketchup.',
    26000,
    'Fast-food',
    'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=700&q=80',
    false,
    false,
    5
  ),
  (
    'aaaaaaaa-1111-4111-8111-000000000006',
    '11111111-1111-4111-8111-111111111101',
    'Ko''k choy + limon (Termosda)',
    'Sovuq kunda isinish uchun 1 litrli issiq limonli ko''k choy.',
    14000,
    'Ichimlik',
    'https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=700&q=80',
    true,
    false,
    6
  )
on conflict (id) do nothing;

-- 4. Baraka Market (oziq-ovqat) tovarlari — 5 ta oddiy + 1 ta "Qishki choy komplekti" (is_combo = true)
insert into public.products (
  id, store_id, name, description, price, category, image_url, in_stock, is_combo, sort_order
)
values
  (
    'bbbbbbbb-2222-4222-8222-000000000001',
    '22222222-2222-4222-8222-222222222202',
    'Qishki choy komplekti',
    'Qora choy (200g), limon (3 dona), asal (250g), zanjabil va pechenye — oilaviy iliq oqshom uchun!',
    65000,
    'Qishki komplekt',
    'https://images.unsplash.com/photo-1597318181409-cf64d0b5d8a2?auto=format&fit=crop&w=700&q=80',
    true,
    true,
    1
  ),
  (
    'bbbbbbbb-2222-4222-8222-000000000002',
    '22222222-2222-4222-8222-222222222202',
    'Issiq patir non (2 dona)',
    'Tandirdan yangi uzilgan Andijon uslubidagi yog''li patir.',
    16000,
    'Non',
    'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=700&q=80',
    true,
    false,
    2
  ),
  (
    'bbbbbbbb-2222-4222-8222-000000000003',
    '22222222-2222-4222-8222-222222222202',
    'Yangi sut (1 litr)',
    'Mahalliy tabiiy pasterizatsiyalangan sut.',
    12000,
    'Sut mahsulotlari',
    'https://images.unsplash.com/photo-1563636619-e9143da7973b?auto=format&fit=crop&w=700&q=80',
    true,
    false,
    3
  ),
  (
    'bbbbbbbb-2222-4222-8222-000000000004',
    '22222222-2222-4222-8222-222222222202',
    'Uy tuxumi (10 dona)',
    'Yangi saralangan 1-navli tuxum.',
    18000,
    'Oziq-ovqat',
    'https://images.unsplash.com/photo-1506976785307-8732e854ad03?auto=format&fit=crop&w=700&q=80',
    true,
    false,
    4
  ),
  (
    'bbbbbbbb-2222-4222-8222-000000000005',
    '22222222-2222-4222-8222-222222222202',
    'Shakar (1 kg)',
    'Oliy navli oq shakar.',
    15000,
    'Bakaleya',
    'https://images.unsplash.com/photo-1581441363689-1f3c3c414635?auto=format&fit=crop&w=700&q=80',
    true,
    false,
    5
  ),
  (
    'bbbbbbbb-2222-4222-8222-000000000006',
    '22222222-2222-4222-8222-222222222202',
    'Kungaboqar yog''i (1 litr)',
    'Tozalangan, hidsiz o''simlik yog''i.',
    22000,
    'Bakaleya',
    'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=700&q=80',
    true,
    false,
    6
  )
on conflict (id) do nothing;
