-- Seed: services
-- Use fixed UUIDs so other seeds can reference them
INSERT INTO public.services (id, name, duration_minutes, price, active)
VALUES
  ('11111111-1111-1111-1111-111111111111', 'Corte de pelo', 30, 1200, true),
  ('22222222-2222-2222-2222-222222222222', 'Manicura', 45, 2000, true)
ON CONFLICT (id) DO NOTHING;

-- Seed: availability_rules (Mon-Sun, 0=Sun)
-- Let the DB generate UUID ids; conflict handled on day_of_week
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

-- Seed: availability_exceptions (a closed day example)
INSERT INTO public.availability_exceptions (exception_date, is_closed, start_time, end_time)
VALUES
  ('2099-12-25', true, NULL, NULL)
ON CONFLICT (exception_date) DO NOTHING;

-- Seed: business_settings
INSERT INTO public.business_settings (id, timezone, min_notice_hours, max_advance_days)
VALUES (true, 'America/Argentina/Buenos_Aires', 2, 90)
ON CONFLICT (id) DO NOTHING;

-- Seed: profiles (admin and a user)
-- Profiles are tied to auth.users (FK). Do not insert profiles here to avoid
-- FK violations. Create users via Supabase Auth or the Admin panel instead.


-- Seed: bookings (public and user-associated)
-- Insert bookings referencing the service UUIDs above. Avoid user_id values
-- that refer to auth.users; leave user_id NULL for demo public bookings.
INSERT INTO public.bookings (id, guest_name, guest_email, guest_phone, notes, service_id, booking_date, start_time, end_time, status, manage_token, user_id)
VALUES
  ('bbbbbbbb-0000-0000-0000-000000000001', 'Cliente Público', 'publico@example.com', NULL, 'Reserva pública', '11111111-1111-1111-1111-111111111111', '2099-01-02', '10:00:00', '10:30:00', 'pending', gen_random_uuid(), NULL),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'Cliente Demo', 'cliente@example.com', NULL, 'Reserva asociada a usuario (demo, sin cuenta)', '22222222-2222-2222-2222-222222222222', '2099-01-03', '11:00:00', '11:45:00', 'confirmed', gen_random_uuid(), NULL)
ON CONFLICT (id) DO NOTHING;
