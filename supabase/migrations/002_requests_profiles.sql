-- Customer profiles, order ownership, product requests and request photo storage.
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
