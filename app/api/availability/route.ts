import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const date = new URL(request.url).searchParams.get("date");
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return NextResponse.json({ error: "Fecha inválida" }, { status: 400 });
  const supabase = await createClient();
  const { data, error } = await supabase.from("busy_slots").select("start_time,end_time").eq("booking_date", date);
  if (error) return NextResponse.json({ error: "No se pudo consultar disponibilidad" }, { status: 500 });
  return NextResponse.json({ slots: data ?? [] }, { headers: { "Cache-Control": "no-store" } });
}
