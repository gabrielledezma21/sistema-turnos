import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendBookingNotice } from "@/lib/email";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await createClient();
  const { data: { user } } = await auth.auth.getUser();
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const { data: profile } = await auth.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "admin") return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  const { id } = await context.params; const body = await request.json().catch(() => ({}));
  if (!['confirmed','cancelled'].includes(body.status)) return NextResponse.json({ error: "Estado inválido" }, { status: 400 });
  const db = createAdminClient();
  const { data, error } = await db.from("bookings").update({ status: body.status, updated_at: new Date().toISOString() }).eq("id", id).select("guest_name,guest_email,guest_phone,notes,booking_date,start_time,status,services(name)").single();
  if (error || !data) return NextResponse.json({ error: "No se pudo actualizar" }, { status: 500 });
  const service = Array.isArray(data.services) ? data.services[0] : data.services;
  if (data.guest_email) await sendBookingNotice({
    to: data.guest_email,
    name: data.guest_name || "",
    service: service?.name || "Turno",
    date: data.booking_date,
    time: data.start_time.slice(0,5),
    status: data.status,
    phone: data.guest_phone,
    notes: data.notes,
  }).catch(() => undefined);
  return NextResponse.json({ ok: true });
}
