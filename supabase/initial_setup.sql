-- =========================================================
-- Initial setup: schema + production hardening migration + seeds
-- Run this file in Supabase Dashboard -> SQL Editor
-- =========================================================

-- -------------------------
-- Schema
-- -------------------------
-- (from schema.sql)
-- =========================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  email text,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Los usuarios pueden ver su propio perfil"
  on public.profiles for select using (auth.uid() = id);

create policy "Los usuarios pueden actualizar su propio perfil"
  on public.profiles for update using (auth.uid() = id);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email)
  values (new.id, new.raw_user_meta_data ->> 'full_name', new.email);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

create or replace function public.is_admin()
returns boolean language sql security definer set search_path = public stable as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- Services
create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  duration_minutes int not null default 30,
  price numeric(10, 2),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.services enable row level security;
create policy "Los servicios activos son públicos" on public.services for select using (active = true);
create policy "Los admins gestionan servicios" on public.services for all
  using (public.is_admin()) with check (public.is_admin());

insert into public.services (name, description, duration_minutes, price) values
  ('Consulta inicial', 'Primera reunión para conocer tu caso en detalle.', 30, 5000),
  ('Sesión estándar', 'Sesión de trabajo completa.', 60, 9000),
  ('Sesión premium', 'Sesión extendida con seguimiento incluido.', 90, 14000)
on conflict do nothing;

-- Availability rules
create table if not exists public.availability_rules (
  id uuid primary key default gen_random_uuid(),
  day_of_week int not null unique check (day_of_week between 0 and 6),
  is_active boolean not null default true,
  start_time time not null default '09:00',
  end_time time not null default '18:00',
  slot_minutes int not null default 30,
  updated_at timestamptz not null default now()
);

alter table public.availability_rules enable row level security;
create policy "La disponibilidad semanal es pública" on public.availability_rules for select using (true);
create policy "Los admins gestionan la disponibilidad semanal" on public.availability_rules for all
  using (public.is_admin()) with check (public.is_admin());

insert into public.availability_rules (day_of_week, is_active, start_time, end_time, slot_minutes) values
  (0, false, '09:00', '18:00', 30),
  (1, true,  '09:00', '18:00', 30),
  (2, true,  '09:00', '18:00', 30),
  (3, true,  '09:00', '18:00', 30),
  (4, true,  '09:00', '18:00', 30),
  (5, true,  '09:00', '18:00', 30),
  (6, true,  '09:00', '14:00', 30)
on conflict (day_of_week) do nothing;

-- Availability exceptions
create table if not exists public.availability_exceptions (
  id uuid primary key default gen_random_uuid(),
  exception_date date not null unique,
  is_closed boolean not null default true,
  start_time time,
  end_time time,
  note text,
  created_at timestamptz not null default now()
);

alter table public.availability_exceptions enable row level security;
create policy "Las excepciones son públicas" on public.availability_exceptions for select using (true);
create policy "Los admins gestionan las excepciones" on public.availability_exceptions for all
  using (public.is_admin()) with check (public.is_admin());

-- Bookings
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete set null,
  guest_name text,
  guest_email text,
  guest_phone text,
  service_id uuid not null references public.services (id),
  booking_date date not null,
  start_time time not null,
  end_time time not null,
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'cancelled')),
  notes text,
  created_at timestamptz not null default now(),
  unique (booking_date, start_time)
);

create index if not exists bookings_date_idx on public.bookings (booking_date);
create index if not exists bookings_user_idx on public.bookings (user_id);
create index if not exists bookings_status_idx on public.bookings (status);

alter table public.bookings enable row level security;

create policy "Los usuarios ven sus propios turnos"
  on public.bookings for select using (auth.uid() = user_id);

create policy "Cualquiera puede ver horarios ocupados"
  on public.bookings for select using (true);

create policy "Cualquiera puede crear una reserva"
  on public.bookings for insert with check (true);

create policy "Los usuarios cancelan sus propios turnos"
  on public.bookings for update
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Los admins gestionan cualquier turno"
  on public.bookings for all
  using (public.is_admin()) with check (public.is_admin());

-- -------------------------
-- Production hardening migration
-- -------------------------
-- (from migrations/20260811_production_hardening.sql)
create extension if not exists btree_gist;

alter table public.bookings add column if not exists manage_token uuid not null default gen_random_uuid();
alter table public.bookings add column if not exists updated_at timestamptz not null default now();

alter table public.bookings drop constraint if exists bookings_booking_date_start_time_key;
drop index if exists public.bookings_active_start_unique;
create unique index bookings_active_start_unique on public.bookings (booking_date, start_time)
where status in ('pending','confirmed');

alter table public.bookings drop constraint if exists bookings_no_overlap;
alter table public.bookings add constraint bookings_no_overlap exclude using gist (
  daterange(booking_date, booking_date, '[]') with =,
  tsrange(booking_date + start_time, booking_date + end_time, '[)') with &&
) where (status in ('pending','confirmed'));

drop policy if exists "Cualquiera puede ver horarios ocupados" on public.bookings;
drop policy if exists "Cualquiera puede crear una reserva" on public.bookings;
drop policy if exists "Los usuarios cancelan sus propios turnos" on public.bookings;
create policy "Usuarios leen sus reservas" on public.bookings for select
using (
  auth.uid() = user_id
  or lower(coalesce(guest_email, '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
  or public.is_admin()
);
create policy "Usuarios solo cancelan sus reservas" on public.bookings for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id and status = 'cancelled');

create or replace view public.busy_slots with (security_invoker = false) as
select booking_date, start_time, end_time
from public.bookings where status in ('pending','confirmed');
grant select on public.busy_slots to anon, authenticated;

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

alter table public.bookings drop constraint if exists valid_booking_times;
alter table public.bookings add constraint valid_booking_times check (end_time > start_time);
alter table public.bookings drop constraint if exists valid_guest_name;
alter table public.bookings add constraint valid_guest_name check (user_id is not null or length(trim(guest_name)) between 2 and 100);
alter table public.bookings drop constraint if exists valid_guest_email;
alter table public.bookings add constraint valid_guest_email check (user_id is not null or guest_email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$');

revoke all on public.bookings from anon;
grant select on public.busy_slots to anon, authenticated;

-- -------------------------
-- Seeds
-- -------------------------
-- Services seed with fixed UUIDs so references are stable
INSERT INTO public.services (id, name, duration_minutes, price, active)
VALUES
  ('11111111-1111-1111-1111-111111111111', 'Corte de pelo', 30, 1200, true),
  ('22222222-2222-2222-2222-222222222222', 'Manicura', 45, 2000, true)
ON CONFLICT (id) DO NOTHING;

-- Availability rules (DB handles UUID ids)
INSERT INTO public.availability_rules (day_of_week, start_time, end_time, is_active, slot_minutes)
VALUES
  (0, '09:00', '18:00', true, 30),
  (1, '09:00', '18:00', true, 30),
  (2, '09:00', '18:00', true, 30),
  (3, '09:00', '18:00', true, 30),
  (4, '09:00', '18:00', true, 30),
  (5, '09:00', '18:00', true, 30),
  (6, '09:00', '18:00', true, 30)
ON CONFLICT (day_of_week) DO NOTHING;

-- Availability exception example
INSERT INTO public.availability_exceptions (exception_date, is_closed, start_time, end_time)
VALUES
  ('2099-12-25', true, NULL, NULL)
ON CONFLICT (exception_date) DO NOTHING;

-- Business settings
INSERT INTO public.business_settings (id, timezone, min_notice_hours, max_advance_days)
VALUES (true, 'America/Argentina/Buenos_Aires', 2, 90)
ON CONFLICT (id) DO NOTHING;

-- Bookings (public examples). Leave user_id NULL to avoid FK issues.
INSERT INTO public.bookings (id, guest_name, guest_email, guest_phone, notes, service_id, booking_date, start_time, end_time, status, manage_token, user_id)
VALUES
  ('bbbbbbbb-0000-0000-0000-000000000001', 'Cliente Público', 'publico@example.com', NULL, 'Reserva pública', '11111111-1111-1111-1111-111111111111', '2099-01-02', '10:00:00', '10:30:00', 'pending', gen_random_uuid(), NULL),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'Cliente Demo', 'cliente@example.com', NULL, 'Reserva asociada a usuario (demo, sin cuenta)', '22222222-2222-2222-2222-222222222222', '2099-01-03', '11:00:00', '11:45:00', 'confirmed', gen_random_uuid(), NULL)
ON CONFLICT (id) DO NOTHING;

-- End initial setup

-- ------------------------------------------------------------------
-- OPCIONAL: Crear/Promover un usuario admin
-- ------------------------------------------------------------------
-- Recomendado: crear el usuario desde Supabase Dashboard (Authentication → Users)
-- o permitir que el usuario se registre desde la app. El trigger
-- `handle_new_user` crea automáticamente una fila en `public.profiles`.
--
-- 1) Si el usuario ya existe y su `profile` fue creado automáticamente,
--    executá (reemplazando el email):
--
--    update public.profiles set role = 'admin' where email = 'admin@example.com';
--
-- 2) Si necesitás crear la fila `profiles` manualmente (solo SI ya existe
--    la entrada correspondiente en `auth.users` con el mismo UUID):
--
--    insert into public.profiles (id, full_name, email, role)
--    values ('<AUTH_USER_UUID>', 'Administrador', 'admin@example.com', 'admin');
--
-- Nota: No insertar un `profile` apuntando a un `auth.users.id` inexistente;
-- eso dará error por la FK. La forma más sencilla y segura es crear el usuario
-- desde el Dashboard y luego ejecutar la primera sentencia `update`.

-- ------------------------------------------------------------------
-- ACCIÓN: promocionar el email proporcionado a admin (idempotente)
-- Ejecutá esto en SQL Editor para promover 'gableede@gmail.com' a admin
-- ------------------------------------------------------------------
DO $$
DECLARE uid uuid;
BEGIN
  SELECT id INTO uid FROM auth.users WHERE email = 'gableede@gmail.com' LIMIT 1;
  IF uid IS NULL THEN
    RAISE NOTICE 'No existe un usuario en auth.users con email gableede@gmail.com. Crea el usuario primero en Authentication.';
  ELSE
    IF EXISTS (SELECT 1 FROM public.profiles WHERE id = uid) THEN
      UPDATE public.profiles SET role = 'admin' WHERE id = uid;
      RAISE NOTICE 'Profile actualizado a admin para %', uid;
    ELSE
      INSERT INTO public.profiles (id, full_name, email, role)
      VALUES (uid, 'Administrador', 'gableede@gmail.com', 'admin');
      RAISE NOTICE 'Profile creado y promovido a admin para %', uid;
    END IF;
  END IF;
END$$;

