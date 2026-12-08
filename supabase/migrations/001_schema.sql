-- Loyal Tech schema (final state of the migrations applied to the Supabase project)

create table public.admins (email text primary key, created_at timestamptz not null default now());
insert into public.admins(email) values ('kwizerayvesmelody@gmail.com'), ('ignaziankiboussoubo@gmail.com');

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
