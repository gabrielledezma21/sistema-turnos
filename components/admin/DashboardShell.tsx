"use client";

import { useState } from "react";
import TodayPanel from "./TodayPanel";
import WeeklyAgenda from "./WeeklyAgenda";
import MonthlyStats from "./MonthlyStats";
import BookingsManager from "./BookingsManager";
import ScheduleEditor from "./ScheduleEditor";
import ExceptionsManager from "./ExceptionsManager";
import ServicesManager from "./ServicesManager";
import type {
  Booking,
  Service,
  AvailabilityRule,
  AvailabilityException,
} from "@/lib/types";

type Tab = "today" | "week" | "month" | "all" | "settings";

const TABS: { key: Tab; label: string; icon: string }[] = [
  { key: "today", label: "Hoy", icon: "📋" },
  { key: "week",  label: "Semana", icon: "📆" },
  { key: "month", label: "Mes", icon: "📊" },
  { key: "all",   label: "Turnos", icon: "🗂" },
  { key: "settings", label: "Configuración", icon: "⚙️" },
];

type Props = {
  todayBookings: Booking[];
  weekBookings: Booking[];
  monthBookings: Booking[];
  allBookings: Booking[];
  services: Service[];
  rules: AvailabilityRule[];
  exceptions: AvailabilityException[];
  todayLabel: string;
};

export default function DashboardShell({
  todayBookings,
  weekBookings,
  monthBookings,
  allBookings,
  services,
  rules,
  exceptions,
  todayLabel,
}: Props) {
  const [tab, setTab] = useState<Tab>("today");

  const pendingCount = todayBookings.filter((b) => b.status === "pending").length;

  return (
    <div className="flex flex-col gap-6">
      {/* Tab bar */}
      <div className="flex gap-1 overflow-x-auto rounded-xl border border-border bg-surface p-1">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={[
              "relative flex shrink-0 items-center gap-2 rounded-lg px-4 py-2 text-sm transition",
              tab === t.key
                ? "bg-gold-gradient font-medium text-bg"
                : "text-muted hover:text-text",
            ].join(" ")}
          >
            <span>{t.icon}</span>
            <span>{t.label}</span>
            {t.key === "today" && pendingCount > 0 && (
              <span className="grid h-4 w-4 place-items-center rounded-full bg-danger text-xs font-bold text-white">
                {pendingCount}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Today */}
      {tab === "today" && (
        <section className="flex flex-col gap-2">
          <div className="flex items-baseline gap-3">
            <h2 className="font-display text-xl text-text capitalize">{todayLabel}</h2>
            <span className="text-sm text-muted">
              {todayBookings.filter((b) => b.status !== "cancelled").length} turno
              {todayBookings.filter((b) => b.status !== "cancelled").length !== 1 ? "s" : ""}
            </span>
          </div>
          <TodayPanel initialBookings={todayBookings} />
        </section>
      )}

      {/* Week */}
      {tab === "week" && (
        <section className="flex flex-col gap-2">
          <h2 className="font-display text-xl text-text">Agenda semanal</h2>
          <WeeklyAgenda initialBookings={weekBookings} />
        </section>
      )}

      {/* Month */}
      {tab === "month" && (
        <section className="flex flex-col gap-2">
          <h2 className="font-display text-xl text-text">Resumen del mes</h2>
          <MonthlyStats bookings={monthBookings} services={services} />
        </section>
      )}

      {/* All bookings */}
      {tab === "all" && (
        <section className="flex flex-col gap-2">
          <h2 className="font-display text-xl text-text">Todos los turnos</h2>
          <BookingsManager initialBookings={allBookings} />
        </section>
      )}

      {/* Settings */}
      {tab === "settings" && (
        <section className="flex flex-col gap-10">
          <div className="flex flex-col gap-4"><h2 className="font-display text-xl text-text">Servicios</h2><ServicesManager initialServices={services} /></div>
          <div className="flex flex-col gap-4">
            <h2 className="font-display text-xl text-text">Horario semanal</h2>
            <ScheduleEditor initialRules={rules} />
          </div>
          <div className="flex flex-col gap-4">
            <h2 className="font-display text-xl text-text">Fechas especiales</h2>
            <ExceptionsManager initialExceptions={exceptions} />
          </div>
        </section>
      )}
    </div>
  );
}
