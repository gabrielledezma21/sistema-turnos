"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Booking, BookingStatus } from "@/lib/types";

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("es-AR", {
    weekday: "long", day: "numeric", month: "long",
  });
}

const STATUS_CONFIG: Record<BookingStatus, { label: string; style: string }> = {
  pending:   { label: "Pendiente de confirmación", style: "border-gold/40 bg-gold/10 text-gold" },
  confirmed: { label: "Confirmado",                style: "border-success/40 bg-success/10 text-success" },
  cancelled: { label: "Cancelado",                 style: "border-border bg-surface2 text-muted" },
};

export default function BookingsList({ initialBookings }: { initialBookings: Booking[] }) {
  const supabase = createClient();
  const [bookings, setBookings] = useState(initialBookings);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  async function handleCancel(id: string) {
    setCancellingId(id);
    try {
      const res = await fetch(`/api/my-bookings/${id}`, { method: "PATCH" });
      setCancellingId(null);
      if (res.ok) {
        setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, status: "cancelled" as BookingStatus } : b)));
      } else {
        const body = await res.json().catch(() => ({}));
        alert(body?.error || "No se pudo cancelar la reserva");
      }
    } catch (e) {
      setCancellingId(null);
      alert("No se pudo cancelar la reserva");
    }
  }

  const upcoming = bookings
    .filter((b) => b.status === "confirmed" || b.status === "pending")
    .sort((a, b) => a.booking_date.localeCompare(b.booking_date) || a.start_time.localeCompare(b.start_time));

  const cancelled = bookings
    .filter((b) => b.status === "cancelled")
    .sort((a, b) => b.booking_date.localeCompare(a.booking_date));

  if (bookings.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-surface py-14 text-center">
        <span className="text-3xl">📅</span>
        <p className="font-display text-lg text-text">Todavía no tenés turnos</p>
        <p className="mt-1 text-sm text-muted">
          Cuando reserves uno desde{" "}
          <a href="/reservar" className="text-gold underline underline-offset-2">la página de reservas</a>
          , vas a verlo acá.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-10">
      {upcoming.length > 0 && (
        <div className="flex flex-col gap-4">
          <h2 className="font-display text-sm uppercase tracking-widest text-muted">Próximos turnos</h2>
          {upcoming.map((b) => {
            const sc = STATUS_CONFIG[b.status as BookingStatus];
            return (
              <div
                key={b.id}
                className="perforation flex flex-col gap-4 rounded-2xl border border-border bg-surface p-6 shadow-premium sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-6">
                  {/* Date badge */}
                  <div className="text-center">
                    <p className="font-display text-2xl leading-none text-gold">
                      {new Date(`${b.booking_date}T00:00:00`).getDate()}
                    </p>
                    <p className="mt-0.5 text-xs uppercase text-muted">
                      {new Date(`${b.booking_date}T00:00:00`).toLocaleDateString("es-AR", { month: "short" })}
                    </p>
                  </div>
                  <div className="dash-divider h-14" />
                  <div>
                    <p className="font-body font-medium text-text">{b.services?.name ?? "Servicio"}</p>
                    <p className="text-sm text-muted capitalize">{formatDate(b.booking_date)}</p>
                    <p className="text-sm text-goldSoft">{b.start_time.slice(0, 5)} hs</p>
                    {b.guest_phone && <p className="text-xs text-muted">Teléfono: {b.guest_phone}</p>}
                    {b.notes && <p className="mt-1 max-w-md text-xs italic text-muted">{b.notes}</p>}
                    {/* Status badge */}
                    <span className={`mt-2 inline-block rounded-full border px-2.5 py-0.5 text-xs ${sc.style}`}>
                      {sc.label}
                    </span>
                  </div>
                </div>

                {b.status !== "cancelled" && (
                  <button
                    onClick={() => handleCancel(b.id)}
                    disabled={cancellingId === b.id}
                    className="self-start rounded-full border border-danger/40 px-4 py-2 text-sm text-danger transition hover:bg-danger/10 disabled:opacity-50 sm:self-auto"
                  >
                    {cancellingId === b.id ? "Cancelando…" : "Cancelar"}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {cancelled.length > 0 && (
        <div className="flex flex-col gap-3">
          <h2 className="font-display text-sm uppercase tracking-widest text-muted">Cancelados</h2>
          {cancelled.map((b) => (
            <div
              key={b.id}
              className="flex items-center gap-4 rounded-xl border border-border/50 bg-surface/50 p-4 opacity-50"
            >
              <p className="text-sm text-text line-through">{b.services?.name ?? "Servicio"}</p>
              <span className="text-muted">·</span>
              <p className="text-xs text-muted capitalize">
                {formatDate(b.booking_date)} · {b.start_time.slice(0, 5)} hs
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
