import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendBookingNotice } from "@/lib/email";

export async function GET(_: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params;
  const db = createAdminClient();
  const { data } = await db.from("bookings").select("id,guest_name,guest_email,booking_date,start_time,end_time,status,notes,services(name,duration_minutes)").eq("manage_token", token).single();
  return data ? NextResponse.json({ booking: data }) : NextResponse.json({ error: "Reserva no encontrada" }, { status: 404 });
}

export async function PATCH(request: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params;
  const body = await request.json().catch(() => ({}));
  const db = createAdminClient();
  const { data: current } = await db.from("bookings").select("*,services(name,duration_minutes)").eq("manage_token", token).single();
  if (!current || current.status === "cancelled") return NextResponse.json({ error: "Reserva no disponible" }, { status: 404 });
  const service = Array.isArray(current.services) ? current.services[0] : current.services;
  if (body.action === "cancel") {
    const { error } = await db.from("bookings").update({ status: "cancelled", updated_at: new Date().toISOString() }).eq("id", current.id);
    if (error) return NextResponse.json({ error: "No se pudo cancelar" }, { status: 500 });
    await sendBookingNotice({ to: current.guest_email, name: current.guest_name, service: service?.name || "Turno", date: current.booking_date, time: current.start_time.slice(0,5), status: "cancelled" }).catch(() => undefined);
    return NextResponse.json({ ok: true });
  }
  if (body.action === "reschedule" && /^\d{4}-\d{2}-\d{2}$/.test(body.date) && /^\d{2}:\d{2}$/.test(body.time)) {
    const minutes = Number(body.time.slice(0,2)) * 60 + Number(body.time.slice(3)) + (service?.duration_minutes || 30);
    const end = `${String(Math.floor(minutes / 60)).padStart(2,"0")}:${String(minutes % 60).padStart(2,"0")}:00`;
    const { error } = await db.from("bookings").update({ booking_date: body.date, start_time: `${body.time}:00`, end_time: end, status: "pending", updated_at: new Date().toISOString() }).eq("id", current.id);
    if (error) return NextResponse.json({ error: error.code === "23P01" || error.code === "23505" ? "Ese horario ya no está disponible" : "No se pudo reprogramar" }, { status: 409 });
    await sendBookingNotice({ to: current.guest_email, name: current.guest_name, service: service?.name || "Turno", date: body.date, time: body.time, status: "pending" }).catch(() => undefined);
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ error: "Acción inválida" }, { status: 400 });
}
