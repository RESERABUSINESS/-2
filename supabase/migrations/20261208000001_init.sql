-- «عيار» — الجداول الأساسية + RLS + التخزين الخاص
-- ملاحظة: أي جدول بدون سياسة كتابة = ما يكتب فيه إلا service_role (Edge Functions) أو لوحة التحكم.

------------------------------------------------------------
-- نطاقات المصنعية (تتعدل من لوحة التحكم، مو من الكود)
------------------------------------------------------------
create table public.making_charge_ranges (
  id             bigint generated always as identity primary key,
  karat          smallint not null check (karat in (18, 21, 22, 24)),
  item_type      text not null check (item_type in ('general','ring','necklace','bracelet','earrings','set','bullion')),
  min_sar        numeric(10,2) not null check (min_sar >= 0),
  mid_sar        numeric(10,2) not null,
  max_sar        numeric(10,2) not null,
  is_placeholder boolean not null default true,
  note           text,
  updated_at     timestamptz not null default now(),
  unique (karat, item_type),
  check (min_sar <= mid_sar and mid_sar <= max_sar)
);
comment on table public.making_charge_ranges is
  'المصنعية العادلة لكل جرام ذهب صافي (ريال، قبل الضريبة). is_placeholder = قيم تجريبية لازم تتحدث.';

------------------------------------------------------------
-- إعدادات عامة (حدود الأحكام، الحد المجاني…)
------------------------------------------------------------
create table public.app_settings (
  key         text primary key,
  value       jsonb not null,
  description text,
  updated_at  timestamptz not null default now()
);

------------------------------------------------------------
-- كاش سعر الذهب (صف واحد)
------------------------------------------------------------
create table public.gold_price_cache (
  id              smallint primary key default 1 check (id = 1),
  usd_per_oz      numeric(12,4) not null check (usd_per_oz > 0),
  sar_per_gram_24 numeric(12,4) not null check (sar_per_gram_24 > 0),
  provider        text not null,
  provider_ts     timestamptz,
  fetched_at      timestamptz not null default now()
);

------------------------------------------------------------
-- بيانات المستخدمة
------------------------------------------------------------
create table public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  phone      text,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, phone) values (new.id, new.phone)
  on conflict (id) do nothing;
  insert into public.entitlements (user_id) values (new.id)
  on conflict (user_id) do nothing;
  return new;
end $$;

create table public.entitlements (
  user_id         uuid primary key references auth.users(id) on delete cascade,
  is_pro          boolean not null default false,
  expires_at      timestamptz,
  product_id      text,
  rc_app_user_id  text,
  updated_at      timestamptz not null default now()
);

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- هل الاشتراك فعّال الحين؟
create or replace function public.is_pro(uid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(
    (select is_pro and (expires_at is null or expires_at > now())
       from public.entitlements where user_id = uid),
    false);
$$;

------------------------------------------------------------
-- فحوصات الفواتير
------------------------------------------------------------
create table public.invoice_scans (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  created_at  timestamptz not null default now(),
  status      text not null check (status in ('ok','unreadable','error')),
  result      jsonb,
  image_path  text
);
create index invoice_scans_user_month on public.invoice_scans (user_id, created_at desc);

-- عدد الفحوصات المحسوبة هذا الشهر (بتوقيت الرياض). الصورة غير الواضحة والخطأ من عندنا ما ينحسبون.
create or replace function public.invoice_scans_this_month(uid uuid)
returns integer language sql stable security definer set search_path = public as $$
  select count(*)::int from public.invoice_scans
  where user_id = uid
    and status = 'ok'
    and created_at >= (date_trunc('month', now() at time zone 'Asia/Riyadh') at time zone 'Asia/Riyadh');
$$;

------------------------------------------------------------
-- خزنة ذهبي
------------------------------------------------------------
create table public.vault_items (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title              text,
  karat              smallint not null check (karat in (18, 21, 22, 24)),
  item_type          text not null default 'general'
                     check (item_type in ('general','ring','necklace','bracelet','earrings','set','bullion')),
  total_weight_g     numeric(10,3) not null check (total_weight_g > 0),
  stone_weight_g     numeric(10,3) not null default 0 check (stone_weight_g >= 0),
  purchase_price     numeric(12,2) check (purchase_price is null or purchase_price >= 0),
  purchase_date      date,
  shop_name          text,
  item_photo_path    text,
  invoice_photo_path text,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  check (stone_weight_g < total_weight_g)
);
create index vault_items_user on public.vault_items (user_id, created_at desc);

------------------------------------------------------------
-- تنبيهات السعر
------------------------------------------------------------
create table public.price_alerts (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null default auth.uid() references auth.users(id) on delete cascade,
  karat               smallint not null check (karat in (18, 21, 22, 24)),
  target_sar_per_gram numeric(10,2) not null check (target_sar_per_gram > 0),
  direction           text not null check (direction in ('above','below')),
  active              boolean not null default true,
  last_triggered_at   timestamptz,
  created_at          timestamptz not null default now()
);

create table public.push_tokens (
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  token      text not null,
  platform   text,
  updated_at timestamptz not null default now(),
  primary key (user_id, token)
);

------------------------------------------------------------
-- Row Level Security
------------------------------------------------------------
alter table public.making_charge_ranges enable row level security;
alter table public.app_settings         enable row level security;
alter table public.gold_price_cache     enable row level security;
alter table public.profiles             enable row level security;
alter table public.entitlements         enable row level security;
alter table public.invoice_scans        enable row level security;
alter table public.vault_items          enable row level security;
alter table public.price_alerts         enable row level security;
alter table public.push_tokens          enable row level security;

-- بيانات عامة: قراءة فقط
create policy "public read" on public.making_charge_ranges for select to anon, authenticated using (true);
create policy "public read" on public.app_settings         for select to anon, authenticated using (true);
create policy "public read" on public.gold_price_cache     for select to anon, authenticated using (true);

-- بيانات خاصة: كل وحدة تشوف حقها بس
create policy "own profile" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "own entitlement" on public.entitlements
  for select to authenticated using (user_id = (select auth.uid()));
create policy "own scans read" on public.invoice_scans
  for select to authenticated using (user_id = (select auth.uid()));
create policy "own scans delete" on public.invoice_scans
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "own vault" on public.vault_items
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy "own alerts" on public.price_alerts
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy "own tokens" on public.push_tokens
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- الخزنة ميزة مدفوعة: الإضافة تحتاج اشتراك فعّال (القراءة والحذف مسموحة دايماً لبياناتها)
create policy "vault insert requires pro" on public.vault_items
  as restrictive for insert to authenticated
  with check (public.is_pro((select auth.uid())));
create policy "alerts insert requires pro" on public.price_alerts
  as restrictive for insert to authenticated
  with check (public.is_pro((select auth.uid())));

grant select on public.making_charge_ranges, public.app_settings, public.gold_price_cache to anon, authenticated;
grant select on public.profiles, public.entitlements to authenticated;
grant select, delete on public.invoice_scans to authenticated;
grant select, insert, update, delete on public.vault_items, public.price_alerts, public.push_tokens to authenticated;
revoke execute on function public.invoice_scans_this_month(uuid) from public, anon, authenticated;
grant execute on function public.is_pro(uuid) to authenticated;

------------------------------------------------------------
-- التخزين: bucket خاص، المسار يبدأ بـ user_id
------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('private', 'private', false, 10485760, array['image/jpeg','image/png','image/heic','image/webp'])
on conflict (id) do nothing;

create policy "own files read" on storage.objects for select to authenticated
  using (bucket_id = 'private' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own files insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'private' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own files update" on storage.objects for update to authenticated
  using (bucket_id = 'private' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own files delete" on storage.objects for delete to authenticated
  using (bucket_id = 'private' and (storage.foldername(name))[1] = (select auth.uid())::text);
