import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { sendBookingNotice } from "@/lib/email";

const emailRe = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const clean = (v: unknown, max: number) => typeof v === "string" ? v.trim().slice(0, max) : "";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 });
  const name = clean(body.name, 100), email = clean(body.email, 200).toLowerCase();
  const phone = clean(body.phone, 40), notes = clean(body.notes, 1000);
  const date = clean(body.date, 10), time = clean(body.time, 5), serviceId = clean(body.serviceId, 50);
  if (name.length < 2 || !emailRe.test(email) || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time))
    return NextResponse.json({ error: "Revisá los datos ingresados" }, { status: 400 });

  const db = createAdminClient();
  const session = await createClient();
  const {
    data: { user },
  } = await session.auth.getUser();
  const [{ data: service }, { data: settings }, { data: rule }, { data: exception }] = await Promise.all([
    db.from("services").select("id,name,duration_minutes,active").eq("id", serviceId).eq("active", true).single(),
    db.from("business_settings").select("*").eq("id", true).single(),
    db.from("availability_rules").select("*").eq("day_of_week", new Date(`${date}T12:00:00Z`).getUTCDay()).single(),
    db.from("availability_exceptions").select("*").eq("exception_date", date).maybeSingle(),
  ]);
  if (!service) return NextResponse.json({ error: "Servicio no disponible" }, { status: 400 });
  const zone = settings?.timezone || "America/Argentina/Buenos_Aires";
  const requested = new Date(`${date}T${time}:00-03:00`);
  const noticeMs = (settings?.min_notice_hours ?? 2) * 3600000;
  const maxMs = (settings?.max_advance_days ?? 90) * 86400000;
  if (!Number.isFinite(requested.getTime()) || requested.getTime() < Date.now() + noticeMs || requested.getTime() > Date.now() + maxMs)
    return NextResponse.json({ error: "La fecha no respeta la anticipación permitida" }, { status: 400 });
  void zone;
  if (exception?.is_closed || (!exception && !rule?.is_active)) return NextResponse.json({ error: "Ese día está cerrado" }, { status: 400 });
  const start = Number(time.slice(0,2)) * 60 + Number(time.slice(3));
  const open = (exception?.start_time || rule?.start_time || "00:00").slice(0,5);
  const close = (exception?.end_time || rule?.end_time || "00:00").slice(0,5);
  const asMin = (t: string) => Number(t.slice(0,2)) * 60 + Number(t.slice(3));
  const end = start + service.duration_minutes;
  if (start < asMin(open) || end > asMin(close) || (start - asMin(open)) % (rule?.slot_minutes ?? 30) !== 0)
    return NextResponse.json({ error: "Horario inválido" }, { status: 400 });
  const endTime = `${String(Math.floor(end / 60)).padStart(2,"0")}:${String(end % 60).padStart(2,"0")}:00`;
  const matchingUserId = user?.email?.trim().toLowerCase() === email ? user.id : null;

  const { data, error } = await db.from("bookings").insert({
    guest_name: name,
    guest_email: email,
    guest_phone: phone || null,
    notes: notes || null,
    service_id: service.id,
    booking_date: date,
    start_time: `${time}:00`,
    end_time: endTime,
    status: "pending",
    user_id: matchingUserId,
  }).select("id,manage_token").single();
  if (error) return NextResponse.json({ error: error.code === "23P01" || error.code === "23505" ? "Ese horario acaba de ocuparse" : "No se pudo crear la reserva" }, { status: error.code === "23P01" || error.code === "23505" ? 409 : 500 });
  const base = process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;
  await sendBookingNotice({
    to: email,
    name,
    service: service.name,
    date,
    time,
    status: "pending",
    phone: phone || null,
    notes: notes || null,
    manageUrl: `${base}/reserva/${data.manage_token}`,
  }).catch(() => undefined);
  return NextResponse.json({ id: data.id, token: data.manage_token }, { status: 201 });
}
