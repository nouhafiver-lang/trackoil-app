create table if not exists public.e_archive (id text primary key, data jsonb not null default '{}'::jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
alter table public.e_archive enable row level security;
create policy "anon_all_e_archive" on public.e_archive for all to anon, authenticated using (true) with check (true);

create table if not exists public.e_auditlog (id text primary key, data jsonb not null default '{}'::jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
alter table public.e_auditlog enable row level security;
create policy "anon_all_e_auditlog" on public.e_auditlog for all to anon, authenticated using (true) with check (true);

create table if not exists public.e_batch (id text primary key, data jsonb not null default '{}'::jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
alter table public.e_batch enable row level security;
create policy "anon_all_e_batch" on public.e_batch for all to anon, authenticated using (true) with check (true);

create table if not exists public.e_crate (id text primary key, data jsonb not null default '{}'::jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
alter table public.e_crate enable row level security;
create policy "anon_all_e_crate" on public.e_crate for all to anon, authenticated using (true) with check (true);

create table if not exists public.e_cratemovement (id text primary key, data jsonb not null default '{}'::jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
alter table public.e_cratemovement enable row level security;
create policy "anon_all_e_cratemovement" on public.e_cratemovement for all to anon, authenticated using (true) with check (true);

create table if not exists public.e_erpconnection (id text primary key, data jsonb not null default '{}'::jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
alter table public.e_erpconnection enable row level security;
create policy "anon_all_e_erpconnection" on public.e_erpconnection for all to anon, authenticated using (true) with check (true);

create table if not exists public.e_erplog (id text primary key, data jsonb not null default '{}'::jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
alter table public.e_erplog enable row level security;
create policy "anon_all_e_erplog" on public.e_erplog for all to anon, authenticated using (true) with check (true);

create table if not exists public.e_gpsconnection (id text primary key, data jsonb not null default '{}'::jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
alter table public.e_gpsconnection enable row level security;
create policy "anon_all_e_gpsconnection" on public.e_gpsconnection for all to anon, authenticated using (true) with check (true);

create table if not exists public.e_gpsposition (id text primary key, data jsonb not null default '{}'::jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
alter table public.e_gpsposition enable row level security;
create policy "anon_all_e_gpsposition" on public.e_gpsposition for all to anon, authenticated using (true) with check (true);

create table if not exists public.e_harvest (id text primary key, data jsonb not null default '{}'::jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
alter table public.e_harvest enable row level security;
create policy "anon_all_e_harvest" on public.e_harvest for all to anon, authenticated using (true) with check (true);

create table if not exists public.e_inventory (id text primary key, data jsonb not null default '{}'::jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
alter table public.e_inventory enable row level security;
create policy "anon_all_e_inventory" on public.e_inventory for all to anon, authenticated using (true) with check (true);

create table if not exists public.e_knowledge (id text primary key, data jsonb not null default '{}'::jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
alter table public.e_knowledge enable row level security;
create policy "anon_all_e_knowledge" on public.e_knowledge for all to anon, authenticated using (true) with check (true);

create table if not exists public.e_labanalysis (id text primary key, data jsonb not null default '{}'::jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
alter table public.e_labanalysis enable row level security;
create policy "anon_all_e_labanalysis" on public.e_labanalysis for all to anon, authenticated using (true) with check (true);

create table if not exists public.e_olivetransport (id text primary key, data jsonb not null default '{}'::jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
alter table public.e_olivetransport enable row level security;
create policy "anon_all_e_olivetransport" on public.e_olivetransport for all to anon, authenticated using (true) with check (true);

create table if not exists public.e_parcel (id text primary key, data jsonb not null default '{}'::jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
alter table public.e_parcel enable row level security;
create policy "anon_all_e_parcel" on public.e_parcel for all to anon, authenticated using (true) with check (true);

create table if not exists public.e_processing (id text primary key, data jsonb not null default '{}'::jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
alter table public.e_processing enable row level security;
create policy "anon_all_e_processing" on public.e_processing for all to anon, authenticated using (true) with check (true);

create table if not exists public.e_producer (id text primary key, data jsonb not null default '{}'::jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
alter table public.e_producer enable row level security;
create policy "anon_all_e_producer" on public.e_producer for all to anon, authenticated using (true) with check (true);

create table if not exists public.e_shipment (id text primary key, data jsonb not null default '{}'::jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
alter table public.e_shipment enable row level security;
create policy "anon_all_e_shipment" on public.e_shipment for all to anon, authenticated using (true) with check (true);

create table if not exists public.e_staff (id text primary key, data jsonb not null default '{}'::jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
alter table public.e_staff enable row level security;
create policy "anon_all_e_staff" on public.e_staff for all to anon, authenticated using (true) with check (true);

create table if not exists public.e_subscription (id text primary key, data jsonb not null default '{}'::jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
alter table public.e_subscription enable row level security;
create policy "anon_all_e_subscription" on public.e_subscription for all to anon, authenticated using (true) with check (true);

create table if not exists public.e_tracking (id text primary key, data jsonb not null default '{}'::jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
alter table public.e_tracking enable row level security;
create policy "anon_all_e_tracking" on public.e_tracking for all to anon, authenticated using (true) with check (true);

create table if not exists public.e_transport (id text primary key, data jsonb not null default '{}'::jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
alter table public.e_transport enable row level security;
create policy "anon_all_e_transport" on public.e_transport for all to anon, authenticated using (true) with check (true);

create table if not exists public.e_user (id text primary key, data jsonb not null default '{}'::jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
alter table public.e_user enable row level security;
create policy "anon_all_e_user" on public.e_user for all to anon, authenticated using (true) with check (true);

insert into storage.buckets (id,name,public) values ('uploads','uploads',true) on conflict (id) do nothing;
create policy "public uploads" on storage.objects for all to anon, authenticated using (bucket_id='uploads') with check (bucket_id='uploads');
