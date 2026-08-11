-- =========================================================
-- Sistema de reserva de turnos — Schema completo v3
-- Ejecutar en: Supabase Dashboard → SQL Editor
-- =========================================================

-- 1) Perfiles de usuario (extiende auth.users)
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

-- 2) Servicios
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

-- 3) Disponibilidad semanal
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

-- 4) Excepciones puntuales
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

-- 5) Reservas
-- status: 'pending' (esperando confirmación admin) | 'confirmed' | 'cancelled'
-- El campo user_id es opcional: si el cliente reserva sin cuenta queda NULL.
-- Los campos guest_* capturan los datos del cliente cuando no hay cuenta.
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  -- cliente con cuenta
  user_id uuid references auth.users (id) on delete set null,
  -- cliente sin cuenta (reserva pública)
  guest_name text,
  guest_email text,
  guest_phone text,
  -- turno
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

-- Usuarios con cuenta ven sus propios turnos
create policy "Los usuarios ven sus propios turnos"
  on public.bookings for select using (auth.uid() = user_id);

-- El calendario necesita ver horarios ocupados (sin datos del cliente)
-- para todos los autenticados y también para reservas anónimas desde /reservar
create policy "Cualquiera puede ver horarios ocupados"
  on public.bookings for select using (true);

-- Cualquier visitante puede insertar una reserva guest (user_id queda NULL)
create policy "Cualquiera puede crear una reserva"
  on public.bookings for insert with check (true);

-- Usuarios con cuenta pueden cancelar sus propios turnos
create policy "Los usuarios cancelan sus propios turnos"
  on public.bookings for update
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Admin gestiona cualquier turno
create policy "Los admins gestionan cualquier turno"
  on public.bookings for all
  using (public.is_admin()) with check (public.is_admin());

-- =========================================================
-- Cómo convertir tu usuario en administrador:
--
--   update public.profiles set role = 'admin' where email = 'vos@email.com';
--
-- Recordá cerrar sesión y volver a entrar para que el cambio se refleje.
-- =========================================================
