import { createClient } from "@/lib/supabase/server";
import PublicBookingFlow from "@/components/public/PublicBookingFlow";
import type { Service, AvailabilityRule, AvailabilityException } from "@/lib/types";

export const metadata = { title: "Reservar turno — Horario" };

export default async function ReservarPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let initialName = "";
  let initialEmail = user?.email ?? "";

  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("full_name, email")
      .eq("id", user.id)
      .maybeSingle();

    initialName = profile?.full_name ?? user.user_metadata?.full_name ?? "";

    initialEmail = profile?.email ?? user.email ?? "";
  }

  const today = new Date().toISOString().slice(0, 10);

  const [{ data: services }, { data: rules }, { data: exceptions }] = await Promise.all([
    supabase.from("services").select("*").eq("active", true).order("duration_minutes"),
    supabase.from("availability_rules").select("*").order("day_of_week"),
    supabase.from("availability_exceptions").select("*").gte("exception_date", today),
  ]);

  return (
    <div className="flex flex-col gap-10">
      <div className="text-center">
        <p className="font-body text-xs uppercase tracking-[0.3em] text-gold">Reserva online</p>
        <h1 className="mt-3 font-display text-4xl text-text sm:text-5xl">
          Elegí tu turno
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm text-muted">
          Sin crear cuenta. Completá los datos y recibís la confirmación de tu turno.
        </p>
      </div>

      <PublicBookingFlow
        services={(services as Service[]) ?? []}
        rules={(rules as AvailabilityRule[]) ?? []}
        exceptions={(exceptions as AvailabilityException[]) ?? []}
        initialName={initialName}
        initialEmail={initialEmail}
        isAuthenticated={Boolean(user)}
      />
    </div>
  );
}
