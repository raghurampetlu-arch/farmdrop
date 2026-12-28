-- FarmDrop cloud schema. Run in the Supabase SQL Editor before configuring the app.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  phone text not null unique,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.crop_listings (
  id text primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  public_phone text,
  payload jsonb not null,
  photo_url text,
  updated_at timestamptz not null default now()
);

create table if not exists public.cultivation_certificates (
  id text primary key,
  listing_id text not null references public.crop_listings(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.fraud_reports (
  id text primary key,
  reporter_id uuid not null references auth.users(id) on delete cascade,
  payload jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists crop_listings_owner_id_idx on public.crop_listings(owner_id);
create index if not exists crop_listings_updated_at_idx on public.crop_listings(updated_at desc);
create index if not exists certificates_listing_id_idx on public.cultivation_certificates(listing_id);
create index if not exists fraud_reports_created_at_idx on public.fraud_reports(created_at desc);

grant usage on schema public to anon, authenticated;
grant select on public.crop_listings, public.cultivation_certificates, public.fraud_reports to anon;
grant select, insert, update, delete on public.crop_listings, public.cultivation_certificates to authenticated;
grant select, insert, delete on public.fraud_reports to authenticated;
grant select, insert, update on public.profiles to authenticated;

alter table public.profiles enable row level security;
alter table public.crop_listings enable row level security;
alter table public.cultivation_certificates enable row level security;
alter table public.fraud_reports enable row level security;

drop policy if exists "Owners read own profile" on public.profiles;
create policy "Owners read own profile" on public.profiles for select to authenticated using (id = auth.uid());
drop policy if exists "Owners insert own profile" on public.profiles;
create policy "Owners insert own profile" on public.profiles for insert to authenticated with check (id = auth.uid());
drop policy if exists "Owners update own profile" on public.profiles;
create policy "Owners update own profile" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "Anyone reads crop listings" on public.crop_listings;
create policy "Anyone reads crop listings" on public.crop_listings for select to anon, authenticated using (true);
drop policy if exists "Owners insert crop listings" on public.crop_listings;
create policy "Owners insert crop listings" on public.crop_listings for insert to authenticated with check (owner_id = auth.uid());
drop policy if exists "Owners update crop listings" on public.crop_listings;
create policy "Owners update crop listings" on public.crop_listings for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists "Owners delete crop listings" on public.crop_listings;
create policy "Owners delete crop listings" on public.crop_listings for delete to authenticated using (owner_id = auth.uid());

drop policy if exists "Anyone reads certificates" on public.cultivation_certificates;
create policy "Anyone reads certificates" on public.cultivation_certificates for select to anon, authenticated using (true);
drop policy if exists "Owners insert certificates" on public.cultivation_certificates;
create policy "Owners insert certificates" on public.cultivation_certificates for insert to authenticated with check (owner_id = auth.uid());
drop policy if exists "Owners update certificates" on public.cultivation_certificates;
create policy "Owners update certificates" on public.cultivation_certificates for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists "Owners delete certificates" on public.cultivation_certificates;
create policy "Owners delete certificates" on public.cultivation_certificates for delete to authenticated using (owner_id = auth.uid());

drop policy if exists "Anyone reads fraud reports" on public.fraud_reports;
create policy "Anyone reads fraud reports" on public.fraud_reports for select to anon, authenticated using (true);
drop policy if exists "Authenticated users submit fraud reports" on public.fraud_reports;
create policy "Authenticated users submit fraud reports" on public.fraud_reports for insert to authenticated with check (reporter_id = auth.uid());
drop policy if exists "Reporters remove own fraud reports" on public.fraud_reports;
create policy "Reporters remove own fraud reports" on public.fraud_reports for delete to authenticated using (reporter_id = auth.uid());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('field-proofs', 'field-proofs', true, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public reads field proofs" on storage.objects;
create policy "Public reads field proofs" on storage.objects for select to anon, authenticated using (bucket_id = 'field-proofs');
drop policy if exists "Owners upload field proofs" on storage.objects;
create policy "Owners upload field proofs" on storage.objects for insert to authenticated with check (
  bucket_id = 'field-proofs' and (storage.foldername(name))[1] = auth.uid()::text
);
drop policy if exists "Owners update field proofs" on storage.objects;
create policy "Owners update field proofs" on storage.objects for update to authenticated using (
  bucket_id = 'field-proofs' and (storage.foldername(name))[1] = auth.uid()::text
) with check (
  bucket_id = 'field-proofs' and (storage.foldername(name))[1] = auth.uid()::text
);
drop policy if exists "Owners delete field proofs" on storage.objects;
create policy "Owners delete field proofs" on storage.objects for delete to authenticated using (
  bucket_id = 'field-proofs' and (storage.foldername(name))[1] = auth.uid()::text
);

do $$
begin
  alter publication supabase_realtime add table public.crop_listings;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.cultivation_certificates;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.fraud_reports;
exception when duplicate_object then null;
end $$;
