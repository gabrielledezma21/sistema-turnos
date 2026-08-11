"use client";

import { useState } from "react";
import type { Booking } from "@/lib/types";

const STATUS_LABEL: Record<string, string> = {
  pending: "Pendiente",
  confirmed: "Confirmado",
  cancelled: "Cancelado",
};

const STATUS_STYLE: Record<string, string> = {
  pending: "border-gold/40 bg-gold/10 text-gold",
  confirmed: "border-success/40 bg-success/10 text-success",
  cancelled: "border-border bg-surface2 text-muted line-through",
};

function clientName(b: Booking) {
  return b.guest_name ?? b.profiles?.full_name ?? "—";
}
function clientContact(b: Booking) {
  return b.guest_email ?? b.profiles?.email ?? "";
}

export default function TodayPanel({ initialBookings }: { initialBookings: Booking[] }) {
  const [bookings, setBookings] = useState(initialBookings);
  const [loadingId, setLoadingId] = useState<string | null>(null);

  async function updateStatus(id: string, status: "confirmed" | "cancelled") {
    setLoadingId(id);
    const response = await fetch(`/api/admin/bookings/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
    setLoadingId(null);
    if (response.ok) {
      setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, status } : b)));
    }
  }

  const sorted = [...bookings].sort((a, b) => a.start_time.localeCompare(b.start_time));
  const active = sorted.filter((b) => b.status !== "cancelled");
  const cancelled = sorted.filter((b) => b.status === "cancelled");

  if (bookings.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-surface py-16 text-center">
        <span className="text-3xl">📅</span>
        <p className="font-display text-lg text-text">Sin turnos para hoy</p>
        <p className="text-sm text-muted">Las reservas de hoy aparecerán acá.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {active.map((b) => (
        <div
          key={b.id}
          className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-5 shadow-premium sm:flex-row sm:items-center sm:justify-between"
        >
          {/* Hora */}
          <div className="flex items-center gap-5">
            <div className="min-w-[56px] text-center">
              <p className="font-display text-2xl leading-none text-gold">
                {b.start_time.slice(0, 5)}
              </p>
              <p className="mt-0.5 text-xs text-muted">{b.end_time.slice(0, 5)}</p>
            </div>
            <div className="h-10 w-px bg-border" />
            <div>
              <p className="font-body font-medium text-text">{clientName(b)}</p>
              <p className="text-xs text-muted">{clientContact(b)}</p>
              {b.guest_phone && <p className="text-xs text-muted">{b.guest_phone}</p>}
              <p className="mt-1 text-xs text-goldSoft">{b.services?.name}</p>
              {b.notes && <p className="mt-1 text-xs italic text-muted">"{b.notes}"</p>}
            </div>
          </div>

          {/* Acciones */}
          <div className="flex items-center gap-2 sm:flex-col sm:items-end">
            <span
              className={`rounded-full border px-3 py-1 text-xs ${STATUS_STYLE[b.status]}`}
            >
              {STATUS_LABEL[b.status]}
            </span>
            <div className="flex gap-2">
              {b.status === "pending" && (
                <button
                  onClick={() => updateStatus(b.id, "confirmed")}
                  disabled={loadingId === b.id}
                  className="rounded-full border border-success/50 px-4 py-1.5 text-xs text-success transition hover:bg-success/10 disabled:opacity-50"
                >
                  {loadingId === b.id ? "Guardando…" : "Confirmar"}
                </button>
              )}
              {b.status !== "cancelled" && (
                <button
                  onClick={() => updateStatus(b.id, "cancelled")}
                  disabled={loadingId === b.id}
                  className="rounded-full border border-danger/40 px-4 py-1.5 text-xs text-danger transition hover:bg-danger/10 disabled:opacity-50"
                >
                  {loadingId === b.id ? "Guardando…" : "Cancelar"}
                </button>
              )}
            </div>
          </div>
        </div>
      ))}
      {cancelled.length > 0 && (
        <details className="mt-2">
          <summary className="cursor-pointer select-none text-xs text-muted">
            {cancelled.length} cancelado{cancelled.length > 1 ? "s" : ""}
          </summary>
          <div className="mt-2 flex flex-col gap-2">
            {cancelled.map((b) => (
              <div
                key={b.id}
                className="flex items-center gap-4 rounded-xl border border-border/50 bg-surface/50 px-5 py-3 opacity-50"
              >
                <p className="text-sm text-text line-through">{b.start_time.slice(0, 5)}</p>
                <p className="text-sm text-muted">{clientName(b)}</p>
              </div>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
