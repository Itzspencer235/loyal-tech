-- Loyal Tech — complete database setup for a NEW Supabase project.
-- Paste everything into Supabase → SQL Editor → New query → Run. Run it once.


create table public.admins (email text primary key, created_at timestamptz not null default now());
insert into public.admins(email) values ('kwizerayvesmelody@gmail.com'), ('ignaziankiboussoubo@gmail.com'), ('loyaltech250@gmail.com');

create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins a where lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;
alter table public.admins enable row level security;
create policy "admins read self" on public.admins for select to authenticated using ((select public.is_admin()));

create table public.categories (id bigint generated always as identity primary key, name text not null, slug text not null unique, icon text, sort int not null default 0);

create table public.products (
  id bigint generated always as identity primary key,
  name text not null, slug text not null unique,
  category_id bigint references public.categories(id) on delete set null,
  brand text, description text, specs text,
  price integer not null check (price >= 0),
  old_price integer check (old_price is null or old_price >= 0),
  condition text not null default 'new' check (condition in ('new','used','refurbished')),
  stock integer not null default 1 check (stock >= 0),
  featured boolean not null default false, active boolean not null default true,
  images text[] not null default '{}',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index products_category_idx on public.products(category_id);
create index products_active_idx on public.products(active, created_at desc);

create sequence public.order_number_seq start 1001;
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique default ('LT-' || nextval('public.order_number_seq')),
  customer_name text not null, phone text not null, email text,
  fulfilment text not null default 'pickup' check (fulfilment in ('pickup','delivery')),
  address text, notes text, total integer not null,
  status text not null default 'new' check (status in ('new','confirmed','completed','cancelled')),
  created_at timestamptz not null default now()
);
create index orders_created_idx on public.orders(created_at desc);
create table public.order_items (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id bigint references public.products(id) on delete set null,
  name text not null, price integer not null, qty integer not null check (qty > 0)
);
create index order_items_order_idx on public.order_items(order_id);
create index order_items_product_idx on public.order_items(product_id);

create table public.reviews (
  id bigint generated always as identity primary key,
  product_id bigint not null references public.products(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 60),
  rating smallint not null check (rating between 1 and 5),
  comment text check (comment is null or char_length(comment) <= 1000),
  approved boolean not null default false,
  created_at timestamptz not null default now()
);
create index reviews_product_idx on public.reviews(product_id, approved);

create table public.contact_messages (
  id bigint generated always as identity primary key,
  name text not null, phone text, email text, subject text,
  message text not null check (char_length(message) <= 3000),
  handled boolean not null default false, created_at timestamptz not null default now()
);

create table public.settings (
  id int primary key default 1 check (id = 1),
  whatsapp text not null default '250783566715', phone text not null default '0783 566 715',
  email text not null default 'kwizerayvesmelody@gmail.com',
  address text not null default 'Behind BK Headquarters, Kigali, Rwanda',
  hours text not null default 'Mon – Sat: 8:00 – 20:00 · Sun: 10:00 – 18:00',
  instagram text not null default 'loyal_technology___',
  announcement text default 'Delivery available across Kigali · Order online or on WhatsApp'
);
insert into public.settings default values;

create view public.product_ratings with (security_invoker = true) as
  select product_id, round(avg(rating)::numeric, 1) as avg_rating, count(*)::int as review_count
  from public.reviews where approved group by product_id;

-- Row level security
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.reviews enable row level security;
alter table public.contact_messages enable row level security;
alter table public.settings enable row level security;

create policy "public read categories" on public.categories for select to anon, authenticated using (true);
create policy "admin insert categories" on public.categories for insert to authenticated with check ((select public.is_admin()));
create policy "admin update categories" on public.categories for update to authenticated using ((select public.is_admin()));
create policy "admin delete categories" on public.categories for delete to authenticated using ((select public.is_admin()));

create policy "anon read active products" on public.products for select to anon using (active);
create policy "auth read products" on public.products for select to authenticated using (active or (select public.is_admin()));
create policy "admin insert products" on public.products for insert to authenticated with check ((select public.is_admin()));
create policy "admin update products" on public.products for update to authenticated using ((select public.is_admin()));
create policy "admin delete products" on public.products for delete to authenticated using ((select public.is_admin()));

create policy "admin read orders" on public.orders for select to authenticated using ((select public.is_admin()));
create policy "admin update orders" on public.orders for update to authenticated using ((select public.is_admin()));
create policy "admin delete orders" on public.orders for delete to authenticated using ((select public.is_admin()));
create policy "admin read order items" on public.order_items for select to authenticated using ((select public.is_admin()));

create policy "anon read approved reviews" on public.reviews for select to anon using (approved);
create policy "auth read reviews" on public.reviews for select to authenticated using (approved or (select public.is_admin()));
create policy "anyone submit review" on public.reviews for insert to anon, authenticated with check (approved = false);
create policy "admin update reviews" on public.reviews for update to authenticated using ((select public.is_admin()));
create policy "admin delete reviews" on public.reviews for delete to authenticated using ((select public.is_admin()));

create policy "admin read messages" on public.contact_messages for select to authenticated using ((select public.is_admin()));
create policy "admin update messages" on public.contact_messages for update to authenticated using ((select public.is_admin()));
create policy "admin delete messages" on public.contact_messages for delete to authenticated using ((select public.is_admin()));

create policy "public read settings" on public.settings for select to anon, authenticated using (true);
create policy "admin update settings" on public.settings for update to authenticated using ((select public.is_admin()));

create or replace function public.touch_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;
create trigger products_touch before update on public.products for each row execute function public.touch_updated_at();

-- Product photos
insert into storage.buckets (id, name, public) values ('product-images', 'product-images', true) on conflict (id) do nothing;
create policy "admin upload images" on storage.objects for insert to authenticated with check (bucket_id = 'product-images' and (select public.is_admin()));
create policy "admin update images" on storage.objects for update to authenticated using (bucket_id = 'product-images' and (select public.is_admin()));
create policy "admin delete images" on storage.objects for delete to authenticated using (bucket_id = 'product-images' and (select public.is_admin()));

insert into public.categories(name, slug, icon, sort) values
 ('Laptops','laptops','laptop',1), ('Desktops & Monitors','desktops','monitor',2), ('Phones & Tablets','phones','smartphone',3),
 ('Storage & Memory','storage','hard-drive',4), ('Networking','networking','wifi',5), ('Accessories','accessories','mouse',6),
 ('TV & Streaming','tv-streaming','tv',7);

-- ===== Accounts, requests and request photos =====
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text, phone text, email text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "own profile read" on public.profiles for select to authenticated using ((select auth.uid()) = id or (select public.is_admin()));
create policy "own profile insert" on public.profiles for insert to authenticated with check ((select auth.uid()) = id);
create policy "own profile update" on public.profiles for update to authenticated using ((select auth.uid()) = id);

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles(id, email, full_name, phone)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'), new.phone)
  on conflict (id) do nothing;
  return new;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();

alter table public.orders add column user_id uuid references auth.users(id) on delete set null;
create index orders_user_idx on public.orders(user_id);
create policy "customer read own orders" on public.orders for select to authenticated using ((select auth.uid()) = user_id);
create policy "customer read own order items" on public.order_items for select to authenticated using (exists (select 1 from public.orders o where o.id = order_id and o.user_id = (select auth.uid())));

create table public.product_requests (
  id uuid primary key default gen_random_uuid(),
  request_number text not null unique default ('RQ-' || lpad((floor(random() * 90000) + 10000)::int::text, 5, '0')),
  user_id uuid references auth.users(id) on delete set null,
  name text not null, phone text not null, email text,
  item text not null, details text,
  budget integer check (budget is null or budget >= 0),
  condition text check (condition is null or condition in ('new','refurbished','used','any')),
  photos text[] not null default '{}', ai_summary text,
  status text not null default 'new' check (status in ('new','sourcing','quoted','done','declined')),
  quote_price integer, admin_note text,
  created_at timestamptz not null default now()
);
create index product_requests_created_idx on public.product_requests(created_at desc);
create index product_requests_user_idx on public.product_requests(user_id);
alter table public.product_requests enable row level security;
create policy "admin read requests" on public.product_requests for select to authenticated using ((select public.is_admin()) or (select auth.uid()) = user_id);
create policy "admin update requests" on public.product_requests for update to authenticated using ((select public.is_admin()));
create policy "admin delete requests" on public.product_requests for delete to authenticated using ((select public.is_admin()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('request-photos', 'request-photos', false, 5242880, array['image/jpeg','image/png','image/webp','image/heic','image/heif'])
on conflict (id) do nothing;
create policy "anyone upload request photos" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'request-photos' and (storage.foldername(name))[1] = 'uploads');
create policy "admin read request photos" on storage.objects for select to authenticated using (bucket_id = 'request-photos' and (select public.is_admin()));
create policy "admin delete request photos" on storage.objects for delete to authenticated using (bucket_id = 'request-photos' and (select public.is_admin()));

-- No announcement bar by default (edit it in Admin → Settings)
update public.settings set announcement = null where id = 1;

-- ===== Table access for the API roles =====
-- Newer Supabase projects don't grant this automatically; row level security still decides which rows each user sees.
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role, authenticated;
grant select on public.categories, public.products, public.reviews, public.settings, public.product_ratings to anon;
grant insert on public.reviews to anon;
grant select on public.admins to authenticated;
grant select, insert, update, delete on public.categories to authenticated;
grant select, insert, update, delete on public.products to authenticated;
grant select, update, delete on public.orders to authenticated;
grant select on public.order_items to authenticated;
grant select, insert, update, delete on public.reviews to authenticated;
grant select, update, delete on public.contact_messages to authenticated;
grant select, update on public.settings to authenticated;
grant select on public.product_ratings to authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, update, delete on public.product_requests to authenticated;

-- ===== 003: warranty, flash sales, promo codes, order tracking, feature switches =====

-- Products: shop warranty text and flash-sale end time.
-- During a flash sale `price` is the sale price and `old_price` the normal price; when sale_ends_at passes,
-- the normal price (old_price) applies again automatically, on the website and on the server.
alter table public.products add column if not exists warranty text;
alter table public.products add column if not exists sale_ends_at timestamptz;

-- Settings: feature switches, default warranty, low-stock level
alter table public.settings add column if not exists enable_filters boolean not null default true;
alter table public.settings add column if not exists enable_compare boolean not null default true;
alter table public.settings add column if not exists default_warranty text default '3 months shop warranty';
alter table public.settings add column if not exists low_stock_threshold int not null default 2;

-- Orders: one more step ("ready"), promo code and discount
alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders add constraint orders_status_check check (status in ('new','confirmed','ready','completed','cancelled'));
alter table public.orders add column if not exists promo_code text;
alter table public.orders add column if not exists discount integer not null default 0;
alter table public.orders add column if not exists subtotal integer;

-- Order history shown on the tracking page
create table if not exists public.order_events (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders(id) on delete cascade,
  status text not null,
  note text,
  created_at timestamptz not null default now()
);
create index if not exists order_events_order_idx on public.order_events(order_id, created_at);
alter table public.order_events enable row level security;
drop policy if exists "admin read order events" on public.order_events;
create policy "admin read order events" on public.order_events for select to authenticated using ((select public.is_admin()));

-- Promo codes (checked and counted on the server only)
create table if not exists public.promo_codes (
  id bigint generated always as identity primary key,
  code text not null unique check (code = upper(code) and length(code) between 3 and 24),
  kind text not null check (kind in ('percent','fixed')),
  value integer not null check (value > 0),
  min_total integer not null default 0,
  max_uses integer,
  used_count integer not null default 0,
  expires_at timestamptz,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.promo_codes enable row level security;
drop policy if exists "admin all promo codes" on public.promo_codes;
create policy "admin all promo codes" on public.promo_codes for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

grant select on public.order_events to authenticated;
grant select, insert, update, delete on public.promo_codes to authenticated;
grant all on public.order_events, public.promo_codes to service_role;
grant usage, select on all sequences in schema public to service_role, authenticated;

-- Live new-order alerts in the admin app
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin alter publication supabase_realtime add table public.orders; exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table public.product_requests; exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table public.contact_messages; exception when duplicate_object then null; end;
  end if;
end $$;
