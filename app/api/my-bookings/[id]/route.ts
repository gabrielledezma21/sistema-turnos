import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const params = await context.params;
  const id = params.id;
  const session = await createClient();
  const {
    data: { user },
  } = await session.auth.getUser();

  if (!user || !user.email) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const adminDb = createAdminClient();
  const bookingRes = await adminDb.from("bookings").select("*").eq("id", id).single();
  if (bookingRes.error) {
    return NextResponse.json({ error: `No se pudo cargar la reserva: ${bookingRes.error.message}` }, { status: 500 });
  }
  const booking = bookingRes.data;
  if (!booking) return NextResponse.json({ error: "Reserva no encontrada" }, { status: 404 });

  const normalizedUserEmail = user.email?.trim().toLowerCase();
  const normalizedGuestEmail = (booking.guest_email ?? "").trim().toLowerCase();

  const isOwner = booking.user_id === user.id || (normalizedGuestEmail && normalizedUserEmail === normalizedGuestEmail);
  if (!isOwner) return NextResponse.json({ error: "No tenés permiso para cancelar esta reserva" }, { status: 403 });

  if (booking.status === "cancelled") {
    return NextResponse.json({ ok: true, id: booking.id, status: booking.status });
  }

  const updateRes = await adminDb.from("bookings").update({ status: "cancelled", updated_at: new Date().toISOString() }).eq("id", id).select("id,status").single();
  if (updateRes.error) {
    return NextResponse.json({ error: `No se pudo cancelar la reserva: ${updateRes.error.message}` }, { status: 500 });
  }

  return NextResponse.json({ ok: true, id: updateRes.data.id, status: updateRes.data.status });
}
