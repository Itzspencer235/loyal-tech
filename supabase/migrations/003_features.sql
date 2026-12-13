-- 003: warranty, flash sales, promo codes, order tracking, feature switches, live alerts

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
