"use client";

import { useEffect, useState } from "react";
import type { AvailabilityRule, AvailabilityException } from "@/lib/types";

type Props = {
  date: string; // YYYY-MM-DD
  durationMinutes: number;
  selectedTime: string | null;
  onSelect: (time: string) => void;
  rules: AvailabilityRule[];
  exceptions: AvailabilityException[];
};

function toMinutes(time: string) {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

function toHHMM(totalMinutes: number) {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function generateSlots(startTime: string, endTime: string, slotMinutes: number, durationMinutes: number) {
  const slots: string[] = [];
  let cursor = toMinutes(startTime);
  const end = toMinutes(endTime);

  while (cursor + durationMinutes <= end) {
    slots.push(toHHMM(cursor));
    cursor += slotMinutes;
  }
  return slots;
}

function isPastTimeToday(date: string, time: string) {
  const now = new Date();
  const todayISO = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;
  if (date !== todayISO) return false;
  const [h, m] = time.split(":").map(Number);
  const slotDate = new Date();
  slotDate.setHours(h, m, 0, 0);
  return slotDate < now;
}

export default function TimeSlots({
  date,
  durationMinutes,
  selectedTime,
  onSelect,
  rules,
  exceptions,
}: Props) {
  const [occupied, setOccupied] = useState<Array<{ start_time: string; end_time: string }>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);

    fetch(`/api/availability?date=${encodeURIComponent(date)}`, { cache: "no-store" })
      .then((r) => r.ok ? r.json() : Promise.reject())
      .then(({ slots }) => {
        if (!active) return;
        setOccupied(slots ?? []);
        setLoading(false);
      }).catch(() => active && setLoading(false));

    return () => {
      active = false;
    };
  }, [date]);

  const weekday = new Date(`${date}T00:00:00`).getDay();
  const rule = rules.find((r) => r.day_of_week === weekday);
  const exception = exceptions.find((e) => e.exception_date === date);

  let slots: string[] = [];
  let closedMessage: string | null = null;

  if (exception?.is_closed) {
    closedMessage = exception.note
      ? `Cerrado: ${exception.note}`
      : "Este día está cerrado.";
  } else if (exception && exception.start_time && exception.end_time) {
    slots = generateSlots(
      exception.start_time.slice(0, 5),
      exception.end_time.slice(0, 5),
      rule?.slot_minutes ?? 30,
      durationMinutes
    );
  } else if (rule?.is_active) {
    slots = generateSlots(
      rule.start_time.slice(0, 5),
      rule.end_time.slice(0, 5),
      rule.slot_minutes,
      durationMinutes
    );
  } else {
    closedMessage = "Este día no está disponible.";
  }

  if (loading) {
    return (
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-11 animate-pulse rounded-lg bg-surface2" />
        ))}
      </div>
    );
  }

  if (closedMessage) {
    return <p className="text-sm text-muted">{closedMessage}</p>;
  }

  if (slots.length === 0) {
    return (
      <p className="text-sm text-muted">
        No hay horarios disponibles para este servicio en este día.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
      {slots.map((time) => {
        const slotStart = toMinutes(time);
        const slotEnd = slotStart + durationMinutes;
        const taken = occupied.some((b) => slotStart < toMinutes(b.end_time) && slotEnd > toMinutes(b.start_time)) || isPastTimeToday(date, time);
        const isSelected = selectedTime === time;
        return (
          <button
            key={time}
            disabled={taken}
            onClick={() => onSelect(time)}
            className={[
              "rounded-lg border px-3 py-2.5 font-body text-sm transition",
              taken
                ? "cursor-not-allowed border-border/50 text-muted/40 line-through"
                : "border-border text-text hover:border-gold hover:text-gold",
              isSelected ? "border-gold bg-gold-gradient font-semibold text-bg shadow-gold" : "",
            ].join(" ")}
          >
            {time}
          </button>
        );
      })}
    </div>
  );
}
