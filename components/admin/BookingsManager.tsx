"use client";

import { useState, useMemo } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Booking, BookingStatus } from "@/lib/types";

function clientName(b: Booking) {
  return b.guest_name ?? b.profiles?.full_name ?? "—";
}
function clientEmail(b: Booking) {
  return b.guest_email ?? b.profiles?.email ?? "";
}
function clientPhone(b: Booking) {
  return b.guest_phone ?? "";
}

const STATUS_BADGE: Record<BookingStatus, string> = {
  pending: "border-gold/40 bg-gold/10 text-gold",
  confirmed: "border-success/40 bg-success/10 text-success",
  cancelled: "border-border bg-surface2 text-muted",
};
const STATUS_LABEL: Record<BookingStatus, string> = {
  pending: "Pendiente",
  confirmed: "Confirmado",
  cancelled: "Cancelado",
};

type Filter = BookingStatus | "all";

export default function BookingsManager({ initialBookings }: { initialBookings: Booking[] }) {
  const [bookings, setBookings] = useState(initialBookings);
  const [filter, setFilter] = useState<Filter>("all");
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  async function updateStatus(id: string, status: "confirmed" | "cancelled") {
    setLoadingId(id);
    const response = await fetch(`/api/admin/bookings/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
    setLoadingId(null);
    if (response.ok) setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, status } : b)));
  }

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return bookings
      .filter((b) => filter === "all" || b.status === filter)
      .filter(
        (b) =>
          !q ||
          clientName(b).toLowerCase().includes(q) ||
          clientEmail(b).toLowerCase().includes(q) ||
              clientPhone(b).toLowerCase().includes(q) ||
          b.booking_date.includes(q) ||
              (b.services?.name ?? "").toLowerCase().includes(q) ||
              (b.notes ?? "").toLowerCase().includes(q)
      )
      .sort(
        (a, b) =>
          b.booking_date.localeCompare(a.booking_date) ||
          a.start_time.localeCompare(b.start_time)
      );
  }, [bookings, filter, search]);

  const counts = useMemo(
    () => ({
      all: bookings.length,
      pending: bookings.filter((b) => b.status === "pending").length,
      confirmed: bookings.filter((b) => b.status === "confirmed").length,
      cancelled: bookings.filter((b) => b.status === "cancelled").length,
    }),
    [bookings]
  );

  const FILTERS: { key: Filter; label: string }[] = [
    { key: "all", label: `Todos (${counts.all})` },
    { key: "pending", label: `Pendientes (${counts.pending})` },
    { key: "confirmed", label: `Confirmados (${counts.confirmed})` },
    { key: "cancelled", label: `Cancelados (${counts.cancelled})` },
  ];

  return (
    <div className="flex flex-col gap-4">
      {/* Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {/* Filters */}
        <div className="flex gap-1 rounded-xl border border-border bg-surface p-1">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={[
                "rounded-lg px-3 py-1.5 text-xs transition",
                filter === f.key
                  ? "bg-gold-gradient font-medium text-bg"
                  : "text-muted hover:text-text",
              ].join(" ")}
            >
              {f.label}
            </button>
          ))}
        </div>
        {/* Search */}
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar cliente, servicio, fecha…"
          className="rounded-lg border border-border bg-surface px-4 py-2 text-sm text-text outline-none transition focus:border-gold sm:w-64"
        />
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-2xl border border-border bg-surface shadow-premium">
        {filtered.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted">
            No hay turnos con ese filtro.
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs uppercase tracking-widest text-muted">
                <th className="px-5 py-3 font-normal">Fecha</th>
                <th className="px-5 py-3 font-normal">Hora</th>
                <th className="px-5 py-3 font-normal">Cliente</th>
                <th className="px-5 py-3 font-normal">Contacto</th>
                <th className="px-5 py-3 font-normal">Servicio</th>
                <th className="px-5 py-3 font-normal">Estado</th>
                <th className="px-5 py-3 font-normal"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((b) => (
                <tr
                  key={b.id}
                  className={[
                    "border-b border-border/50 last:border-0 transition hover:bg-surface2",
                    b.status === "cancelled" ? "opacity-50" : "",
                  ].join(" ")}
                >
                  <td className="px-5 py-3 text-text">
                    {new Date(`${b.booking_date}T00:00:00`).toLocaleDateString("es-AR", {
                      weekday: "short",
                      day: "numeric",
                      month: "short",
                    })}
                  </td>
                  <td className="px-5 py-3 text-goldSoft">{b.start_time.slice(0, 5)}</td>
                  <td className="px-5 py-3">
                    <p className="text-text">{clientName(b)}</p>
                    <p className="text-xs text-muted">{clientEmail(b)}</p>
                  </td>
                  <td className="px-5 py-3 text-muted">
                    <p>{clientPhone(b) || "—"}</p>
                    {b.notes && <p className="mt-1 max-w-[260px] text-xs italic text-muted">{b.notes}</p>}
                  </td>
                  <td className="px-5 py-3 text-muted">{b.services?.name ?? "—"}</td>
                  <td className="px-5 py-3">
                    <span
                      className={`rounded-full border px-2.5 py-1 text-xs ${STATUS_BADGE[b.status as BookingStatus]}`}
                    >
                      {STATUS_LABEL[b.status as BookingStatus]}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      {b.status === "pending" && (
                        <button
                          onClick={() => updateStatus(b.id, "confirmed")}
                          disabled={loadingId === b.id}
                          className="rounded-full border border-success/50 px-3 py-1 text-xs text-success transition hover:bg-success/10 disabled:opacity-50"
                        >
                          Confirmar
                        </button>
                      )}
                      {b.status !== "cancelled" && (
                        <button
                          onClick={() => updateStatus(b.id, "cancelled")}
                          disabled={loadingId === b.id}
                          className="rounded-full border border-danger/40 px-3 py-1 text-xs text-danger transition hover:bg-danger/10 disabled:opacity-50"
                        >
                          Cancelar
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
