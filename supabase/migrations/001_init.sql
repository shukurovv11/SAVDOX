-- =====================================================================
-- JalaGo (Jalaquduq) — 001_init.sql
-- Jadvallar, enumlar, indekslar, triggerlar, RLS policy'lar va Realtime
-- =====================================================================

-- 1. ENUM turlari
do $$ begin
  create type public.app_role as enum ('admin', 'merchant', 'courier');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.store_type as enum ('food', 'grocery', 'clothing', 'other');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.payment_method as enum ('cash', 'card_on_delivery', 'card_prepay');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.payment_status as enum ('pending', 'paid');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.order_status as enum (
    'new',
    'accepted',
    'ready',
    'delivering',
    'delivered',
    'cancelled'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.order_item_status as enum ('new', 'accepted', 'ready');
exception when duplicate_object then null;
end $$;

-- 2. Jadvallar

-- Foydalanuvchi rollari
create table if not exists public.user_roles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now()
);

-- Do'konlar
create table if not exists public.stores (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) > 0),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  type public.store_type not null,
  description text,
  address text,
  landmark text,
  logo_url text,
  cover_url text,
  is_open boolean not null default true,
  open_time text not null default '15:00',
  close_time text not null default '20:00',
  owner_id uuid references auth.users (id) on delete set null,
  telegram_chat_id bigint,
  created_at timestamptz not null default now()
);

-- Tovarlar
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  description text,
  price integer not null check (price >= 0),
  category text not null default 'Umumiy',
  image_url text,
  in_stock boolean not null default true,
  is_combo boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- Buyurtmalar
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number bigint generated always as identity unique,
  customer_name text not null check (char_length(trim(customer_name)) > 0),
  customer_phone text not null check (char_length(trim(customer_phone)) >= 9),
  telegram_id bigint,
  address_text text,
  landmark text not null check (char_length(trim(landmark)) > 0),
  lat double precision,
  lng double precision,
  payment_method public.payment_method not null default 'cash',
  payment_status public.payment_status not null default 'pending',
  delivery_fee integer not null default 0 check (delivery_fee >= 0),
  subtotal integer not null check (subtotal >= 0),
  total integer not null check (total >= 0),
  note text,
  status public.order_status not null default 'new',
  courier_id uuid references auth.users (id) on delete set null,
  is_returning_customer boolean not null default false,
  created_at timestamptz not null default now()
);

-- Buyurtma tarkibi (bitta savatda bir nechta do'kon bo'lishi mumkin)
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  store_id uuid not null references public.stores (id) on delete restrict,
  product_name text not null,
  unit_price integer not null check (unit_price >= 0),
  qty integer not null check (qty between 1 and 99),
  item_status public.order_item_status not null default 'new',
  created_at timestamptz not null default now()
);

-- Dinamik ilova sozlamalari (ish vaqti, dostavka, karta ma'lumotlari)
create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- 3. Indekslar (FK va tez-tez ishlatiladigan qidiruvlar uchun)
create index if not exists idx_stores_owner_id on public.stores (owner_id);
create index if not exists idx_stores_type on public.stores (type);
create index if not exists idx_products_store_sort on public.products (store_id, sort_order, created_at desc);
create index if not exists idx_products_in_stock on public.products (in_stock);
create index if not exists idx_products_is_combo on public.products (is_combo) where is_combo = true;
create index if not exists idx_orders_status_created on public.orders (status, created_at desc);
create index if not exists idx_orders_customer_phone on public.orders (customer_phone);
create index if not exists idx_orders_telegram_id on public.orders (telegram_id) where telegram_id is not null;
create index if not exists idx_orders_courier_id on public.orders (courier_id) where courier_id is not null;
create index if not exists idx_order_items_order_id on public.order_items (order_id);
create index if not exists idx_order_items_store_status on public.order_items (store_id, item_status, created_at desc);
create index if not exists idx_order_items_product_id on public.order_items (product_id);

-- 4. RLS yordamchi funksiyalar (rekursiyasiz, search_path xavfsiz)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles ur
    where ur.user_id = (select auth.uid())
      and ur.role = 'admin'
  );
$$;

create or replace function public.is_merchant()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles ur
    where ur.user_id = (select auth.uid())
      and ur.role = 'merchant'
  );
$$;

create or replace function public.is_store_owner(p_store_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.stores s
    where s.id = p_store_id
      and s.owner_id = (select auth.uid())
  );
$$;

create or replace function public.merchant_can_view_order(p_order_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.order_items oi
    join public.stores s on s.id = oi.store_id
    where oi.order_id = p_order_id
      and s.owner_id = (select auth.uid())
  );
$$;

-- Merchant o'z order_items qatorida faqat item_status ni o'zgartira olsin
create or replace function public.protect_order_item_columns()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.role() = 'service_role' or public.is_admin() then
    return new;
  end if;

  if new.order_id is distinct from old.order_id
     or new.product_id is distinct from old.product_id
     or new.store_id is distinct from old.store_id
     or new.product_name is distinct from old.product_name
     or new.unit_price is distinct from old.unit_price
     or new.qty is distinct from old.qty then
    raise exception 'Do''konchi faqat buyurtma qismi holatini (item_status) o''zgartira oladi.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_order_item_columns on public.order_items;
create trigger trg_protect_order_item_columns
  before update on public.order_items
  for each row
  execute function public.protect_order_item_columns();

-- Merchant o'z do'konining owner_id maydonini o'zgartira olmasin
create or replace function public.protect_store_owner_column()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.role() = 'service_role' or public.is_admin() then
    return new;
  end if;

  if new.owner_id is distinct from old.owner_id then
    raise exception 'Do''kon egasini faqat admin o''zgartira oladi.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_store_owner_column on public.stores;
create trigger trg_protect_store_owner_column
  before update on public.stores
  for each row
  execute function public.protect_store_owner_column();

-- app_settings updated_at trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_app_settings_updated_at on public.app_settings;
create trigger trg_app_settings_updated_at
  before update on public.app_settings
  for each row
  execute function public.set_updated_at();

-- 5. RLS ni yoqish
alter table public.user_roles enable row level security;
alter table public.stores enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.app_settings enable row level security;

-- Anon rolidan sezgir jadvallarga to'g'ridan-to'g'ri ruxsatlarni olib tashlash
revoke all on public.orders from anon;
revoke all on public.order_items from anon;
revoke all on public.user_roles from anon;

-- Authenticated uchun faqat kerakli huquqlar (RLS baribir cheklaydi)
grant select on public.stores, public.products, public.app_settings to anon, authenticated;
grant select on public.user_roles to authenticated;
grant select, update on public.stores to authenticated;
grant insert, delete on public.stores to authenticated;
grant insert, update, delete on public.products to authenticated;
grant select, insert, update, delete on public.orders to authenticated;
grant select, insert, update, delete on public.order_items to authenticated;
grant insert, update, delete on public.app_settings to authenticated;
grant insert, update, delete on public.user_roles to authenticated;

-- 6. RLS Policy'lar

-- user_roles
drop policy if exists "user_roles_select_self_or_admin" on public.user_roles;
create policy "user_roles_select_self_or_admin"
  on public.user_roles for select
  to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

drop policy if exists "user_roles_admin_all" on public.user_roles;
create policy "user_roles_admin_all"
  on public.user_roles for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- stores (hammaga SELECT ochiq)
drop policy if exists "stores_public_select" on public.stores;
create policy "stores_public_select"
  on public.stores for select
  to anon, authenticated
  using (true);

drop policy if exists "stores_merchant_update_own" on public.stores;
create policy "stores_merchant_update_own"
  on public.stores for update
  to authenticated
  using (owner_id = (select auth.uid()) or public.is_admin())
  with check (owner_id = (select auth.uid()) or public.is_admin());

drop policy if exists "stores_admin_insert" on public.stores;
create policy "stores_admin_insert"
  on public.stores for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "stores_admin_delete" on public.stores;
create policy "stores_admin_delete"
  on public.stores for delete
  to authenticated
  using (public.is_admin());

-- products (hammaga SELECT ochiq)
drop policy if exists "products_public_select" on public.products;
create policy "products_public_select"
  on public.products for select
  to anon, authenticated
  using (true);

drop policy if exists "products_merchant_insert" on public.products;
create policy "products_merchant_insert"
  on public.products for insert
  to authenticated
  with check (public.is_admin() or public.is_store_owner(store_id));

drop policy if exists "products_merchant_update" on public.products;
create policy "products_merchant_update"
  on public.products for update
  to authenticated
  using (public.is_admin() or public.is_store_owner(store_id))
  with check (public.is_admin() or public.is_store_owner(store_id));

drop policy if exists "products_merchant_delete" on public.products;
create policy "products_merchant_delete"
  on public.products for delete
  to authenticated
  using (public.is_admin() or public.is_store_owner(store_id));

-- app_settings (hammaga SELECT ochiq, faqat admin yozadi)
drop policy if exists "app_settings_public_select" on public.app_settings;
create policy "app_settings_public_select"
  on public.app_settings for select
  to anon, authenticated
  using (true);

drop policy if exists "app_settings_admin_all" on public.app_settings;
create policy "app_settings_admin_all"
  on public.app_settings for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- orders (anon uchun yopiq! faqat admin yoki bog'liq merchant ko'radi)
drop policy if exists "orders_select_admin_or_merchant" on public.orders;
create policy "orders_select_admin_or_merchant"
  on public.orders for select
  to authenticated
  using (public.is_admin() or public.merchant_can_view_order(id));

drop policy if exists "orders_admin_insert" on public.orders;
create policy "orders_admin_insert"
  on public.orders for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "orders_admin_update" on public.orders;
create policy "orders_admin_update"
  on public.orders for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "orders_admin_delete" on public.orders;
create policy "orders_admin_delete"
  on public.orders for delete
  to authenticated
  using (public.is_admin());

-- order_items (anon uchun yopiq! merchant faqat o'z do'koniga tegishlisini ko'radi va yangilaydi)
drop policy if exists "order_items_select_admin_or_merchant" on public.order_items;
create policy "order_items_select_admin_or_merchant"
  on public.order_items for select
  to authenticated
  using (public.is_admin() or public.is_store_owner(store_id));

drop policy if exists "order_items_merchant_update" on public.order_items;
create policy "order_items_merchant_update"
  on public.order_items for update
  to authenticated
  using (public.is_admin() or public.is_store_owner(store_id))
  with check (public.is_admin() or public.is_store_owner(store_id));

drop policy if exists "order_items_admin_insert" on public.order_items;
create policy "order_items_admin_insert"
  on public.order_items for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "order_items_admin_delete" on public.order_items;
create policy "order_items_admin_delete"
  on public.order_items for delete
  to authenticated
  using (public.is_admin());

-- 7. Realtime (do'konchi va admin uchun jonli buyurtma bildirishnomalari)
do $$ begin
  alter publication supabase_realtime add table public.orders;
exception when duplicate_object then null;
end $$;

do $$ begin
  alter publication supabase_realtime add table public.order_items;
exception when duplicate_object then null;
end $$;

-- 8. Storage bucket: product-images (rasmlar uchun)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  2097152,
  array['image/webp', 'image/jpeg', 'image/png']
)
on conflict (id) do nothing;

drop policy if exists "product_images_public_read" on storage.objects;
create policy "product_images_public_read"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'product-images');

drop policy if exists "product_images_staff_upload" on storage.objects;
create policy "product_images_staff_upload"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'product-images'
    and (public.is_admin() or public.is_merchant())
  );

drop policy if exists "product_images_staff_update" on storage.objects;
create policy "product_images_staff_update"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'product-images'
    and (public.is_admin() or public.is_merchant())
  );

drop policy if exists "product_images_staff_delete" on storage.objects;
create policy "product_images_staff_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'product-images'
    and (public.is_admin() or public.is_merchant())
  );
