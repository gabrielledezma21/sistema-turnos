"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { AvailabilityRule } from "@/lib/types";

const DAY_LABELS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

type RowState = AvailabilityRule & { saving?: boolean; savedFlash?: boolean };

export default function ScheduleEditor({ initialRules }: { initialRules: AvailabilityRule[] }) {
  const supabase = createClient();

  // Garantiza que existan las 7 filas en orden, aunque falte alguna en la base.
  const initial: RowState[] = Array.from({ length: 7 }).map((_, day) => {
    const found = initialRules.find((r) => r.day_of_week === day);
    return (
      found ?? {
        id: `new-${day}`,
        day_of_week: day,
        is_active: day !== 0,
        start_time: "09:00:00",
        end_time: "18:00:00",
        slot_minutes: 30,
      }
    );
  });

  const [rows, setRows] = useState<RowState[]>(initial);

  function updateRow(day: number, patch: Partial<RowState>) {
    setRows((prev) => prev.map((r) => (r.day_of_week === day ? { ...r, ...patch } : r)));
  }

  async function saveRow(day: number) {
    const row = rows.find((r) => r.day_of_week === day);
    if (!row) return;

    updateRow(day, { saving: true });

    const { data, error } = await supabase
      .from("availability_rules")
      .upsert(
        {
          day_of_week: row.day_of_week,
          is_active: row.is_active,
          start_time: row.start_time,
          end_time: row.end_time,
          slot_minutes: row.slot_minutes,
        },
        { onConflict: "day_of_week" }
      )
      .select()
      .single();

    if (!error && data) {
      updateRow(day, { ...(data as AvailabilityRule), saving: false, savedFlash: true });
      setTimeout(() => updateRow(day, { savedFlash: false }), 1500);
    } else {
      updateRow(day, { saving: false });
    }
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-premium">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-border text-xs uppercase tracking-widest text-muted">
            <th className="px-5 py-3 font-normal">Día</th>
            <th className="px-5 py-3 font-normal">Abierto</th>
            <th className="px-5 py-3 font-normal">Desde</th>
            <th className="px-5 py-3 font-normal">Hasta</th>
            <th className="px-5 py-3 font-normal">Turnos de</th>
            <th className="px-5 py-3 font-normal"></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.day_of_week} className="border-b border-border/50 last:border-0">
              <td className="px-5 py-3 font-body text-text">{DAY_LABELS[row.day_of_week]}</td>
              <td className="px-5 py-3">
                <button
                  role="switch"
                  aria-checked={row.is_active}
                  onClick={() => updateRow(row.day_of_week, { is_active: !row.is_active })}
                  className={[
                    "relative h-6 w-11 rounded-full transition",
                    row.is_active ? "bg-gold-gradient" : "bg-surface2 border border-border",
                  ].join(" ")}
                >
                  <span
                    className={[
                      "absolute top-0.5 h-5 w-5 rounded-full bg-bg transition",
                      row.is_active ? "left-5" : "left-0.5",
                    ].join(" ")}
                  />
                </button>
              </td>
              <td className="px-5 py-3">
                <input
                  type="time"
                  disabled={!row.is_active}
                  value={row.start_time.slice(0, 5)}
                  onChange={(e) => updateRow(row.day_of_week, { start_time: `${e.target.value}:00` })}
                  className="rounded-lg border border-border bg-surface2 px-2 py-1.5 text-text outline-none transition focus:border-gold disabled:opacity-30"
                />
              </td>
              <td className="px-5 py-3">
                <input
                  type="time"
                  disabled={!row.is_active}
                  value={row.end_time.slice(0, 5)}
                  onChange={(e) => updateRow(row.day_of_week, { end_time: `${e.target.value}:00` })}
                  className="rounded-lg border border-border bg-surface2 px-2 py-1.5 text-text outline-none transition focus:border-gold disabled:opacity-30"
                />
              </td>
              <td className="px-5 py-3">
                <select
                  disabled={!row.is_active}
                  value={row.slot_minutes}
                  onChange={(e) => updateRow(row.day_of_week, { slot_minutes: Number(e.target.value) })}
                  className="rounded-lg border border-border bg-surface2 px-2 py-1.5 text-text outline-none transition focus:border-gold disabled:opacity-30"
                >
                  <option value={15}>15 min</option>
                  <option value={30}>30 min</option>
                  <option value={45}>45 min</option>
                  <option value={60}>60 min</option>
                </select>
              </td>
              <td className="px-5 py-3 text-right">
                <button
                  onClick={() => saveRow(row.day_of_week)}
                  disabled={row.saving}
                  className="rounded-full border border-border px-4 py-1.5 text-xs text-text transition hover:border-gold hover:text-gold disabled:opacity-50"
                >
                  {row.saving ? "Guardando…" : row.savedFlash ? "Guardado ✓" : "Guardar"}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
