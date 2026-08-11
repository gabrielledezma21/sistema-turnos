import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import BookingsList from "@/components/BookingsList";
import type { Booking } from "@/lib/types";

export const metadata = { title: "Mis turnos — Horario" };

export default async function DashboardPage() {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?redirectTo=/dashboard");
  const normalizedEmail = user.email?.trim().toLowerCase();

  const identityFilter = normalizedEmail
    ? `user_id.eq.${user.id},guest_email.ilike.${normalizedEmail}`
    : `user_id.eq.${user.id}`;

  const { data: bookings, error } = await supabase
    .from("bookings")
    .select("*, services(*)")
    .or(identityFilter)
    .in("status", ["pending", "confirmed", "cancelled"])
    .order("booking_date", { ascending: true })
    .order("start_time", { ascending: true });

  if (error) {
    throw new Error(`No se pudieron cargar los turnos: ${error.message}`);
  }

  const upcoming = (bookings ?? []).filter(
    (b) => b.status === "pending" || b.status === "confirmed"
  );

  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-gold">Tu agenda</p>
          <h1 className="mt-2 font-display text-3xl text-text">Mis turnos</h1>
        </div>
        {upcoming.length > 0 && (
          <p className="font-body text-sm text-muted">
            {upcoming.length} turno{upcoming.length !== 1 ? "s" : ""} próximo{upcoming.length !== 1 ? "s" : ""}
          </p>
        )}
      </div>

      <BookingsList initialBookings={(bookings as Booking[]) ?? []} />
    </div>
  );
}
