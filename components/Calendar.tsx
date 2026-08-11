"use client";

import { useMemo, useState } from "react";
import { MONTH_NAMES, DAY_NAMES_SHORT } from "@/lib/constants";
import type { AvailabilityRule, AvailabilityException } from "@/lib/types";

type Props = {
  selectedDate: string | null; // YYYY-MM-DD
  onSelect: (date: string) => void;
  rules: AvailabilityRule[];
  exceptions: AvailabilityException[];
};

function toISODate(year: number, month: number, day: number) {
  const mm = String(month + 1).padStart(2, "0");
  const dd = String(day).padStart(2, "0");
  return `${year}-${mm}-${dd}`;
}

export default function Calendar({ selectedDate, onSelect, rules, exceptions }: Props) {
  const today = useMemo(() => {
    const t = new Date();
    t.setHours(0, 0, 0, 0);
    return t;
  }, []);

  const [viewDate, setViewDate] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));

  const rulesByDay = useMemo(() => {
    const map = new Map<number, AvailabilityRule>();
    rules.forEach((r) => map.set(r.day_of_week, r));
    return map;
  }, [rules]);

  const exceptionsByDate = useMemo(() => {
    const map = new Map<string, AvailabilityException>();
    exceptions.forEach((e) => map.set(e.exception_date, e));
    return map;
  }, [exceptions]);

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();

  const firstDayOfMonth = new Date(year, month, 1);
  const startWeekday = firstDayOfMonth.getDay(); // 0 = Sunday
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: Array<{ day: number; iso: string; disabled: boolean; isException: boolean } | null> = [];
  for (let i = 0; i < startWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    const cellDate = new Date(year, month, d);
    const iso = toISODate(year, month, d);
    const isPast = cellDate < today;

    const exception = exceptionsByDate.get(iso);
    const rule = rulesByDay.get(cellDate.getDay());

    let isClosed = !rule || !rule.is_active;
    if (exception) isClosed = exception.is_closed;

    cells.push({ day: d, iso, disabled: isPast || isClosed, isException: !!exception });
  }

  function goPrevMonth() {
    setViewDate(new Date(year, month - 1, 1));
  }
  function goNextMonth() {
    setViewDate(new Date(year, month + 1, 1));
  }

  const isCurrentMonthPast =
    year === today.getFullYear() && month === today.getMonth();

  return (
    <div className="rounded-2xl border border-border bg-surface p-6 shadow-premium">
      <div className="mb-6 flex items-center justify-between">
        <button
          onClick={goPrevMonth}
          disabled={isCurrentMonthPast}
          aria-label="Mes anterior"
          className="grid h-9 w-9 place-items-center rounded-full border border-border text-text transition hover:border-gold hover:text-gold disabled:cursor-not-allowed disabled:opacity-30"
        >
          ‹
        </button>
        <h3 className="font-display text-lg tracking-wide text-text">
          {MONTH_NAMES[month]} <span className="text-muted">{year}</span>
        </h3>
        <button
          onClick={goNextMonth}
          aria-label="Mes siguiente"
          className="grid h-9 w-9 place-items-center rounded-full border border-border text-text transition hover:border-gold hover:text-gold"
        >
          ›
        </button>
      </div>

      <div className="mb-2 grid grid-cols-7 gap-1 text-center font-body text-xs uppercase tracking-wider text-muted">
        {DAY_NAMES_SHORT.map((d) => (
          <div key={d}>{d}</div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1.5">
        {cells.map((cell, idx) => {
          if (!cell) return <div key={`empty-${idx}`} />;
          const isSelected = selectedDate === cell.iso;
          const isToday = cell.iso === toISODate(today.getFullYear(), today.getMonth(), today.getDate());

          return (
            <button
              key={cell.iso}
              disabled={cell.disabled}
              onClick={() => onSelect(cell.iso)}
              title={cell.isException ? "Horario especial" : undefined}
              className={[
                "relative aspect-square rounded-lg font-body text-sm transition",
                cell.disabled
                  ? "cursor-not-allowed text-muted/30"
                  : "text-text hover:bg-surface2",
                isSelected
                  ? "bg-gold-gradient font-semibold text-bg shadow-gold"
                  : "",
                isToday && !isSelected ? "ring-1 ring-inset ring-gold/50" : "",
              ].join(" ")}
            >
              {cell.day}
              {cell.isException && !isSelected && (
                <span className="absolute bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-gold" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
