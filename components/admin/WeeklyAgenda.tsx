"use client";

import { useState, useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Booking } from "@/lib/types";

const DAY_NAMES = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

function getWeekDates(offset: number): Date[] {
  const now = new Date();
  const day = now.getDay();
  const monday = new Date(now);
  monday.setDate(now.getDate() - (day === 0 ? 6 : day - 1) + offset * 7);
  monday.setHours(0, 0, 0, 0);
  return Array.from({ length: 7 }).map((_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return d;
  });
}

function toISO(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function clientName(b: Booking) {
  return b.guest_name ?? b.profiles?.full_name ?? "Cliente";
}

const STATUS_DOT: Record<string, string> = {
  pending: "bg-gold",
  confirmed: "bg-success",
  cancelled: "bg-muted/40",
};

const STATUS_LABEL: Record<string, string> = {
  pending: "Pendiente",
  confirmed: "Confirmado",
  cancelled: "Cancelado",
};

export default function WeeklyAgenda({ initialBookings }: { initialBookings: Booking[] }) {
  const supabase = createClient();
  const [bookings, setBookings] = useState(initialBookings);
  const [weekOffset, setWeekOffset] = useState(0);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [loadingWeek, setLoadingWeek] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);

  // Ref so loadWeek always reads the latest offset without stale closure
  const offsetRef = useRef(weekOffset);
  offsetRef.current = weekOffset;

  // Fetch whenever weekOffset changes (skip the first render — we have initialBookings)
  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) { isFirstRender.current = false; return; }

    const weekDates = getWeekDates(offsetRef.current);
    const weekStart = toISO(weekDates[0]);
    const weekEnd   = toISO(weekDates[6]);

    setLoadingWeek(true);
    setExpanded(null);

    supabase
      .from("bookings")
      .select("*, services(*)")
      .gte("booking_date", weekStart)
      .lte("booking_date", weekEnd)
      .order("start_time")
      .then(({ data }) => {
        if (data) setBookings(data as Booking[]);
        setLoadingWeek(false);
      });
  }, [weekOffset, supabase]);

  async function updateStatus(id: string, status: "confirmed" | "cancelled") {
    setLoadingId(id);
    const response = await fetch(`/api/admin/bookings/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
    setLoadingId(null);
    if (response.ok) setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, status } : b)));
  }

  const weekDates = getWeekDates(weekOffset);
  const today = toISO(new Date());

  return (
    <div className="flex flex-col gap-4">
      {/* Week nav */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => setWeekOffset((o) => o - 1)}
          className="grid h-9 w-9 place-items-center rounded-full border border-border text-text transition hover:border-gold hover:text-gold"
        >
          ‹
        </button>
        <p className="font-body text-sm text-text">
          {weekDates[0].toLocaleDateString("es-AR", { day: "numeric", month: "short" })}
          {" — "}
          {weekDates[6].toLocaleDateString("es-AR", { day: "numeric", month: "short", year: "numeric" })}
        </p>
        <button
          onClick={() => setWeekOffset((o) => o + 1)}
          className="grid h-9 w-9 place-items-center rounded-full border border-border text-text transition hover:border-gold hover:text-gold"
        >
          ›
        </button>
      </div>

      {/* Grid */}
      <div className={`grid grid-cols-7 gap-1 overflow-hidden rounded-2xl border border-border transition-opacity ${loadingWeek ? "opacity-40 pointer-events-none" : "opacity-100"}`}>
        {/* Headers */}
        {weekDates.map((d, i) => {
          const iso = toISO(d);
          const isToday = iso === today;
          return (
            <div
              key={iso}
              className={["border-b border-border px-1 py-3 text-center", isToday ? "bg-gold/10" : "bg-surface"].join(" ")}
            >
              <p className={`text-xs font-medium ${isToday ? "text-gold" : "text-muted"}`}>
                {DAY_NAMES[i]}
              </p>
              <p className={`text-sm ${isToday ? "text-gold font-bold" : "text-text"}`}>
                {d.getDate()}
              </p>
            </div>
          );
        })}

        {/* Cells */}
        {weekDates.map((d) => {
          const iso = toISO(d);
          const dayBookings = bookings
            .filter((b) => b.booking_date === iso)
            .sort((a, b) => a.start_time.localeCompare(b.start_time));

          return (
            <div key={iso} className="min-h-[100px] bg-surface p-1">
              {dayBookings.map((b) => (
                <button
                  key={b.id}
                  onClick={() => setExpanded(expanded === b.id ? null : b.id)}
                  className={[
                    "mb-1 w-full rounded-lg border px-2 py-1.5 text-left transition hover:border-gold/40",
                    b.status === "cancelled" ? "border-border/30 opacity-40" : "border-border/50 bg-surface2",
                    expanded === b.id ? "border-gold/60" : "",
                  ].join(" ")}
                >
                  <div className="flex items-center gap-1.5">
                    <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${STATUS_DOT[b.status]}`} />
                    <span className="truncate text-xs text-text">{b.start_time.slice(0, 5)}</span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-muted">{clientName(b)}</p>
                </button>
              ))}
            </div>
          );
        })}
      </div>

      {loadingWeek && (
        <p className="text-center text-xs text-muted animate-pulse">Cargando semana…</p>
      )}

      {/* Expanded booking detail */}
      {expanded && (() => {
        const b = bookings.find((bk) => bk.id === expanded);
        if (!b) return null;
        return (
          <div className="rounded-2xl border border-gold/30 bg-surface p-6 shadow-gold">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <p className="text-xs uppercase tracking-widest text-muted">Detalle del turno</p>
                  <span className={`rounded-full border px-2 py-0.5 text-xs ${
                    b.status === "pending" ? "border-gold/40 text-gold" :
                    b.status === "confirmed" ? "border-success/40 text-success" :
                    "border-border text-muted"
                  }`}>
                    {STATUS_LABEL[b.status]}
                  </span>
                </div>
                <p className="mt-1 font-display text-xl text-text">{clientName(b)}</p>
                <div className="mt-1 text-sm text-muted">
                  <p>Email: {b.guest_email ?? b.profiles?.email}</p>
                  <p>Teléfono: {b.guest_phone || "—"}</p>
                </div>
                <p className="mt-2 text-sm text-goldSoft">
                  {b.services?.name} · {b.start_time.slice(0, 5)} – {b.end_time.slice(0, 5)}
                </p>
                <p className="text-xs text-muted capitalize">
                  {new Date(`${b.booking_date}T00:00:00`).toLocaleDateString("es-AR", {
                    weekday: "long", day: "numeric", month: "long",
                  })}
                </p>
                {b.notes && (
                  <p className="mt-2 rounded-lg bg-surface2 px-3 py-2 text-xs italic text-muted">
                    Comentarios: 
                    "{b.notes}"
                  </p>
                )}
              </div>
              <button onClick={() => setExpanded(null)} className="text-muted hover:text-text">✕</button>
            </div>
            {b.status !== "cancelled" && (
              <div className="mt-4 flex gap-2">
                {b.status === "pending" && (
                  <button
                    onClick={() => updateStatus(b.id, "confirmed")}
                    disabled={loadingId === b.id}
                    className="rounded-full border border-success/50 px-5 py-2 text-sm text-success transition hover:bg-success/10 disabled:opacity-50"
                  >
                    {loadingId === b.id ? "Guardando…" : "Confirmar"}
                  </button>
                )}
                <button
                  onClick={() => updateStatus(b.id, "cancelled")}
                  disabled={loadingId === b.id}
                  className="rounded-full border border-danger/40 px-5 py-2 text-sm text-danger transition hover:bg-danger/10 disabled:opacity-50"
                >
                  {loadingId === b.id ? "Guardando…" : "Cancelar"}
                </button>
              </div>
            )}
          </div>
        );
      })()}
    </div>
  );
}
