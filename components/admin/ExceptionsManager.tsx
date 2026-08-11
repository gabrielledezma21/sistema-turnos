"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { AvailabilityException } from "@/lib/types";

export default function ExceptionsManager({
  initialExceptions,
}: {
  initialExceptions: AvailabilityException[];
}) {
  const supabase = createClient();
  const [exceptions, setExceptions] = useState(
    [...initialExceptions].sort((a, b) => a.exception_date.localeCompare(b.exception_date))
  );

  const [date, setDate] = useState("");
  const [isClosed, setIsClosed] = useState(true);
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("13:00");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!date) return;
    setSaving(true);
    setError(null);

    const { data, error } = await supabase
      .from("availability_exceptions")
      .upsert(
        {
          exception_date: date,
          is_closed: isClosed,
          start_time: isClosed ? null : `${startTime}:00`,
          end_time: isClosed ? null : `${endTime}:00`,
          note: note || null,
        },
        { onConflict: "exception_date" }
      )
      .select()
      .single();

    setSaving(false);

    if (error) {
      setError("No pudimos guardar la excepción.");
      return;
    }

    setExceptions((prev) => {
      const withoutDuplicate = prev.filter((e) => e.exception_date !== date);
      return [...withoutDuplicate, data as AvailabilityException].sort((a, b) =>
        a.exception_date.localeCompare(b.exception_date)
      );
    });
    setDate("");
    setNote("");
  }

  async function handleDelete(id: string) {
    const { error } = await supabase.from("availability_exceptions").delete().eq("id", id);
    if (!error) {
      setExceptions((prev) => prev.filter((e) => e.id !== id));
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <form
        onSubmit={handleAdd}
        className="grid gap-4 rounded-2xl border border-border bg-surface p-6 shadow-premium sm:grid-cols-2"
      >
        <div>
          <label className="mb-1.5 block text-xs uppercase tracking-widest text-muted">Fecha</label>
          <input
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full rounded-lg border border-border bg-surface2 px-4 py-2.5 text-text outline-none transition focus:border-gold"
          />
        </div>

        <div className="flex items-end gap-3">
          <button
            type="button"
            role="switch"
            aria-checked={isClosed}
            onClick={() => setIsClosed((v) => !v)}
            className={[
              "relative h-6 w-11 rounded-full transition",
              isClosed ? "bg-gold-gradient" : "bg-surface2 border border-border",
            ].join(" ")}
          >
            <span
              className={[
                "absolute top-0.5 h-5 w-5 rounded-full bg-bg transition",
                isClosed ? "left-5" : "left-0.5",
              ].join(" ")}
            />
          </button>
          <span className="text-sm text-text">{isClosed ? "Día cerrado" : "Horario especial"}</span>
        </div>

        {!isClosed && (
          <>
            <div>
              <label className="mb-1.5 block text-xs uppercase tracking-widest text-muted">Desde</label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full rounded-lg border border-border bg-surface2 px-4 py-2.5 text-text outline-none transition focus:border-gold"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs uppercase tracking-widest text-muted">Hasta</label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full rounded-lg border border-border bg-surface2 px-4 py-2.5 text-text outline-none transition focus:border-gold"
              />
            </div>
          </>
        )}

        <div className="sm:col-span-2">
          <label className="mb-1.5 block text-xs uppercase tracking-widest text-muted">
            Motivo (opcional)
          </label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Ej: Feriado nacional"
            className="w-full rounded-lg border border-border bg-surface2 px-4 py-2.5 text-text outline-none transition focus:border-gold"
          />
        </div>

        {error && <p className="text-sm text-danger sm:col-span-2">{error}</p>}

        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={saving}
            className="rounded-full bg-gold-gradient px-6 py-2.5 font-medium text-bg transition hover:opacity-90 disabled:opacity-50"
          >
            {saving ? "Guardando…" : "Agregar excepción"}
          </button>
        </div>
      </form>

      <div className="flex flex-col gap-2">
        {exceptions.length === 0 && (
          <p className="text-sm text-muted">No hay fechas especiales cargadas.</p>
        )}
        {exceptions.map((ex) => (
          <div
            key={ex.id}
            className="flex items-center justify-between rounded-xl border border-border bg-surface px-5 py-3"
          >
            <div>
              <p className="font-body text-text">
                {new Date(`${ex.exception_date}T00:00:00`).toLocaleDateString("es-AR", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                })}
              </p>
              <p className="text-xs text-muted">
                {ex.is_closed
                  ? "Cerrado"
                  : `Horario especial: ${ex.start_time?.slice(0, 5)} a ${ex.end_time?.slice(0, 5)}`}
                {ex.note ? ` · ${ex.note}` : ""}
              </p>
            </div>
            <button
              onClick={() => handleDelete(ex.id)}
              className="rounded-full border border-danger/40 px-4 py-1.5 text-xs text-danger transition hover:bg-danger/10"
            >
              Quitar
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
