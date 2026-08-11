drop policy if exists "Usuarios leen sus reservas" on public.bookings;

create policy "Usuarios leen sus reservas"
on public.bookings
for select
using (
  auth.uid() = user_id
  or lower(coalesce(guest_email, '')) =
     lower(coalesce(auth.jwt() ->> 'email', ''))
  or public.is_admin()
);

alter table public.bookings
drop constraint if exists bookings_user_profile_fkey;

alter table public.bookings
add constraint bookings_user_profile_fkey
foreign key (user_id)
references public.profiles(id)
on delete set null;
