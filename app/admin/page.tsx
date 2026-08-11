import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import DashboardShell from "@/components/admin/DashboardShell";
import type { Booking, Service, AvailabilityRule, AvailabilityException } from "@/lib/types";

export const metadata = { title: "Dashboard — Horario" };

export default async function AdminPage() {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?redirectTo=/admin");

  const { data: profile } = await supabase
    .from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "admin") redirect("/");

  const now = new Date();
  const today = now.toISOString().slice(0, 10);

  // Week range (Mon–Sun)
  const dayOfWeek = now.getDay();
  const monday = new Date(now);
  monday.setDate(now.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  const weekStart = monday.toISOString().slice(0, 10);
  const weekEnd   = sunday.toISOString().slice(0, 10);

  // Month range
  const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
  const monthEnd   = new Date(now.getFullYear(), now.getMonth() + 1, 0)
    .toISOString().slice(0, 10);

  const BOOKING_COLS = "*, services(*)";

  const adminDb = createAdminClient();

  const todayRes = await adminDb.from("bookings").select(BOOKING_COLS).eq("booking_date", today).order("start_time");
  if (todayRes.error) throw new Error(`No se pudieron cargar los turnos de hoy: ${todayRes.error.message}`);
  const todayBookings = todayRes.data ?? [];

  const weekRes = await adminDb.from("bookings").select(BOOKING_COLS).gte("booking_date", weekStart).lte("booking_date", weekEnd).order("start_time");
  if (weekRes.error) throw new Error(`No se pudieron cargar los turnos de la semana: ${weekRes.error.message}`);
  const weekBookings = weekRes.data ?? [];

  const monthRes = await adminDb.from("bookings").select(BOOKING_COLS).gte("booking_date", monthStart).lte("booking_date", monthEnd);
  if (monthRes.error) throw new Error(`No se pudieron cargar los turnos del mes: ${monthRes.error.message}`);
  const monthBookings = monthRes.data ?? [];

  const allRes = await adminDb.from("bookings").select(BOOKING_COLS).order("booking_date", { ascending: false }).order("start_time");
  if (allRes.error) throw new Error(`No se pudieron cargar todos los turnos: ${allRes.error.message}`);
  const allBookings = allRes.data ?? [];

  const servicesRes = await adminDb.from("services").select("*").order("duration_minutes");
  if (servicesRes.error) throw new Error(`No se pudieron cargar los servicios: ${servicesRes.error.message}`);
  const services = servicesRes.data ?? [];

  const rulesRes = await adminDb.from("availability_rules").select("*").order("day_of_week");
  if (rulesRes.error) throw new Error(`No se pudieron cargar las reglas de disponibilidad: ${rulesRes.error.message}`);
  const rules = rulesRes.data ?? [];

  const exceptionsRes = await adminDb.from("availability_exceptions").select("*").gte("exception_date", today).order("exception_date");
  if (exceptionsRes.error) throw new Error(`No se pudieron cargar las excepciones: ${exceptionsRes.error.message}`);
  const exceptions = exceptionsRes.data ?? [];

  const todayLabel = now.toLocaleDateString("es-AR", {
    weekday: "long", day: "numeric", month: "long",
  });

  return (
    <div className="flex flex-col gap-8">
      <div>
        <p className="text-xs uppercase tracking-[0.3em] text-gold">Panel de profesional</p>
        <h1 className="mt-2 font-display text-3xl text-text">Dashboard</h1>
      </div>
      <DashboardShell
        todayBookings={(todayBookings as Booking[]) ?? []}
        weekBookings={(weekBookings as Booking[]) ?? []}
        monthBookings={(monthBookings as Booking[]) ?? []}
        allBookings={(allBookings as Booking[]) ?? []}
        services={(services as Service[]) ?? []}
        rules={(rules as AvailabilityRule[]) ?? []}
        exceptions={(exceptions as AvailabilityException[]) ?? []}
        todayLabel={todayLabel}
      />
    </div>
  );
}
