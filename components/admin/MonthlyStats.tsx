"use client";

import type { Booking, Service } from "@/lib/types";

type Props = {
  bookings: Booking[]; // all bookings for the current month
  services: Service[];
};

function StatCard({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: string | number;
  sub?: string;
  accent?: boolean;
}) {
  return (
    <div
      className={[
        "rounded-2xl border p-5",
        accent
          ? "border-gold/40 bg-gold/5 shadow-gold"
          : "border-border bg-surface shadow-premium",
      ].join(" ")}
    >
      <p className="text-xs uppercase tracking-widest text-muted">{label}</p>
      <p
        className={[
          "mt-2 font-display text-3xl",
          accent ? "text-gold" : "text-text",
        ].join(" ")}
      >
        {value}
      </p>
      {sub && <p className="mt-1 text-xs text-muted">{sub}</p>}
    </div>
  );
}

export default function MonthlyStats({ bookings, services }: Props) {
  const now = new Date();
  const monthName = now.toLocaleDateString("es-AR", { month: "long", year: "numeric" });

  const total = bookings.length;
  const confirmed = bookings.filter((b) => b.status === "confirmed").length;
  const pending = bookings.filter((b) => b.status === "pending").length;
  const cancelled = bookings.filter((b) => b.status === "cancelled").length;

  // Revenue: only confirmed bookings × service price
  const revenue = bookings
    .filter((b) => b.status === "confirmed")
    .reduce((sum, b) => sum + (b.services?.price ?? 0), 0);

  // Conversion rate
  const eligible = total - cancelled;
  const conversionRate = eligible > 0 ? Math.round((confirmed / eligible) * 100) : 0;

  // Most booked service
  const serviceCount: Record<string, number> = {};
  bookings.forEach((b) => {
    if (b.service_id) serviceCount[b.service_id] = (serviceCount[b.service_id] ?? 0) + 1;
  });
  const topServiceId = Object.entries(serviceCount).sort((a, b) => b[1] - a[1])[0]?.[0];
  const topService = services.find((s) => s.id === topServiceId);

  // Bookings per weekday
  const weekdayCounts = Array(7).fill(0);
  bookings.forEach((b) => {
    const wd = new Date(`${b.booking_date}T00:00:00`).getDay();
    weekdayCounts[wd]++;
  });
  const DAY = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
  const maxWd = Math.max(...weekdayCounts, 1);

  return (
    <div className="flex flex-col gap-6">
      <p className="text-xs uppercase tracking-widest text-muted capitalize">{monthName}</p>

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        <StatCard label="Total reservas" value={total} accent />
        <StatCard label="Confirmadas" value={confirmed} sub={`${conversionRate}% conversión`} />
        <StatCard label="Pendientes" value={pending} />
        <StatCard label="Canceladas" value={cancelled} />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <StatCard
          label="Facturación estimada"
          value={`$${revenue.toLocaleString("es-AR")}`}
          sub="Solo turnos confirmados"
          accent
        />
        <StatCard
          label="Servicio más pedido"
          value={topService?.name ?? "—"}
          sub={topServiceId ? `${serviceCount[topServiceId]} reservas` : undefined}
        />
      </div>

      {/* Bookings by weekday bar chart */}
      <div className="rounded-2xl border border-border bg-surface p-6 shadow-premium">
        <p className="mb-5 text-xs uppercase tracking-widest text-muted">
          Distribución por día de la semana
        </p>
        <div className="flex items-end gap-2">
          {weekdayCounts.map((count, i) => (
            <div key={i} className="flex flex-1 flex-col items-center gap-2">
              <span className="text-xs text-muted">{count > 0 ? count : ""}</span>
              <div
                className="w-full rounded-t-md bg-gold/30 transition-all"
                style={{ height: `${Math.max((count / maxWd) * 80, count > 0 ? 6 : 2)}px` }}
              />
              <span className="text-xs text-muted">{DAY[i]}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
