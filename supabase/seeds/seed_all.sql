-- Seed: services
INSERT INTO public.services (id, name, duration_minutes, price, active)
VALUES
  ('s1', 'Corte de pelo', 30, 1200, true),
  ('s2', 'Manicura', 45, 2000, true)
ON CONFLICT (id) DO NOTHING;

-- Seed: availability_rules (Mon-Sun, 0=Sun)
INSERT INTO public.availability_rules (id, day_of_week, start_time, end_time, is_active, slot_minutes)
VALUES
  ('r0', 0, '09:00', '18:00', true, 30),
  ('r1', 1, '09:00', '18:00', true, 30),
  ('r2', 2, '09:00', '18:00', true, 30),
  ('r3', 3, '09:00', '18:00', true, 30),
  ('r4', 4, '09:00', '18:00', true, 30),
  ('r5', 5, '09:00', '18:00', true, 30),
  ('r6', 6, '09:00', '18:00', true, 30)
ON CONFLICT (id) DO NOTHING;

-- Seed: availability_exceptions (a closed day example)
INSERT INTO public.availability_exceptions (id, exception_date, is_closed, start_time, end_time)
VALUES
  ('e1', '2099-12-25', true, NULL, NULL)
ON CONFLICT (id) DO NOTHING;

-- Seed: business_settings
INSERT INTO public.business_settings (id, timezone, min_notice_hours, max_advance_days)
VALUES (true, 'America/Argentina/Buenos_Aires', 2, 90)
ON CONFLICT (id) DO NOTHING;

-- Seed: profiles (admin and a user)
INSERT INTO public.profiles (id, full_name, email, role)
VALUES
  ('admin-id', 'Administrador', 'admin@example.com', 'admin'),
  ('user-1', 'Cliente Demo', 'cliente@example.com', 'user')
ON CONFLICT (id) DO NOTHING;

-- Seed: bookings (public and user-associated)
INSERT INTO public.bookings (id, guest_name, guest_email, guest_phone, notes, service_id, booking_date, start_time, end_time, status, manage_token, user_id)
VALUES
  ('b-public', 'Cliente Público', 'publico@example.com', NULL, 'Reserva pública', 's1', '2099-01-02', '10:00:00', '10:30:00', 'pending', 'token-public', NULL),
  ('b-user', 'Cliente Demo', 'cliente@example.com', NULL, 'Reserva asociada a usuario', 's2', '2099-01-03', '11:00:00', '11:45:00', 'confirmed', 'token-user', 'user-1')
ON CONFLICT (id) DO NOTHING;
