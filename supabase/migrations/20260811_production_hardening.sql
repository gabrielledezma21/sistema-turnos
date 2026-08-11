-- Ejecutar DESPUES de schema.sql. Migra v3 a la versión segura v4.
create extension if not exists btree_gist;

alter table public.bookings add column if not exists manage_token uuid not null default gen_random_uuid();
alter table public.bookings add column if not exists updated_at timestamptz not null default now();

-- Una reserva cancelada deja de bloquear el horario.
alter table public.bookings drop constraint if exists bookings_booking_date_start_time_key;
drop index if exists public.bookings_active_start_unique;
create unique index bookings_active_start_unique on public.bookings (booking_date, start_time)
where status in ('pending','confirmed');

-- Impide cualquier superposición, incluso entre servicios de distinta duración.
alter table public.bookings drop constraint if exists bookings_no_overlap;
alter table public.bookings add constraint bookings_no_overlap exclude using gist (
  daterange(booking_date, booking_date, '[]') with =,
  tsrange(booking_date + start_time, booking_date + end_time, '[)') with &&
) where (status in ('pending','confirmed'));

-- La tabla deja de ser legible o escribible por visitantes.
drop policy if exists "Cualquiera puede ver horarios ocupados" on public.bookings;
drop policy if exists "Cualquiera puede crear una reserva" on public.bookings;
drop policy if exists "Los usuarios cancelan sus propios turnos" on public.bookings;
create policy "Usuarios leen sus reservas" on public.bookings for select
using (auth.uid() = user_id or public.is_admin());
create policy "Usuarios solo cancelan sus reservas" on public.bookings for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id and status = 'cancelled');

-- Vista pública deliberadamente limitada: jamás incluye datos personales.
create or replace view public.busy_slots with (security_invoker = false) as
select booking_date, start_time, end_time
from public.bookings where status in ('pending','confirmed');
grant select on public.busy_slots to anon, authenticated;

-- Configuración del negocio editable por administradores.
create table if not exists public.business_settings (
  id boolean primary key default true check (id),
  business_name text not null default 'Horario',
  email text, phone text, address text,
  timezone text not null default 'America/Argentina/Buenos_Aires',
  min_notice_hours int not null default 2 check (min_notice_hours between 0 and 720),
  max_advance_days int not null default 90 check (max_advance_days between 1 and 730),
  buffer_minutes int not null default 0 check (buffer_minutes between 0 and 180),
  updated_at timestamptz not null default now()
);
insert into public.business_settings (id) values (true) on conflict do nothing;
alter table public.business_settings enable row level security;
create policy "Configuración pública" on public.business_settings for select using (true);
create policy "Admin configura negocio" on public.business_settings for all
using (public.is_admin()) with check (public.is_admin());

-- Validaciones básicas aun si un cliente intenta evitar la interfaz.
alter table public.bookings drop constraint if exists valid_booking_times;
alter table public.bookings add constraint valid_booking_times check (end_time > start_time);
alter table public.bookings drop constraint if exists valid_guest_name;
alter table public.bookings add constraint valid_guest_name check (user_id is not null or length(trim(guest_name)) between 2 and 100);
alter table public.bookings drop constraint if exists valid_guest_email;
alter table public.bookings add constraint valid_guest_email check (user_id is not null or guest_email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$');

-- Solo la API del servidor (service role) crea reservas públicas.
revoke all on public.bookings from anon;
grant select on public.busy_slots to anon, authenticated;
