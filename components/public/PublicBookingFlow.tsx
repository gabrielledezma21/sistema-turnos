"use client";

import { useState } from "react";
import Calendar from "@/components/Calendar";
import TimeSlots from "@/components/TimeSlots";
import type { Service, AvailabilityRule, AvailabilityException } from "@/lib/types";

type Step = 1 | 2 | 3 | 4; // 4 = éxito

type Props = {
  services: Service[];
  rules: AvailabilityRule[];
  exceptions: AvailabilityException[];
  initialName?: string;
  initialEmail?: string;
  isAuthenticated?: boolean;
};

function addMinutes(time: string, minutes: number) {
  const [h, m] = time.split(":").map(Number);
  const total = h * 60 + m + minutes;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("es-AR", {
    weekday: "long", day: "numeric", month: "long",
  });
}

// ── Step indicators ────────────────────────────────────────
const STEPS = [
  { n: 1, label: "Servicio" },
  { n: 2, label: "Fecha y hora" },
  { n: 3, label: "Tus datos" },
];

function StepBar({ current }: { current: Step }) {
  return (
    <div className="flex items-center justify-center gap-0">
      {STEPS.map((s, i) => {
        const done = current > s.n;
        const active = current === s.n;
        return (
          <div key={s.n} className="flex items-center">
            <div className="flex flex-col items-center gap-1.5">
              <div
                className={[
                  "grid h-8 w-8 place-items-center rounded-full border text-xs font-medium transition-all",
                  done
                    ? "border-gold bg-gold-gradient text-bg"
                    : active
                    ? "border-gold text-gold"
                    : "border-border text-muted",
                ].join(" ")}
              >
                {done ? "✓" : s.n}
              </div>
              <span
                className={[
                  "hidden text-xs sm:block",
                  active ? "text-text" : done ? "text-gold" : "text-muted",
                ].join(" ")}
              >
                {s.label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <div
                className={[
                  "mx-3 mb-5 h-px w-12 transition-all sm:w-20",
                  done ? "bg-gold/60" : "bg-border",
                ].join(" ")}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ── Main component ─────────────────────────────────────────
export default function PublicBookingFlow({
  services,
  rules,
  exceptions,
  initialName = "",
  initialEmail = "",
  isAuthenticated = false,
}: Props) {
  const [step, setStep] = useState<Step>(1);
  const [service, setService] = useState<Service | null>(services[0] ?? null);
  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);

  const [name, setName] = useState(initialName);
  const [email, setEmail] = useState(initialEmail);
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bookingId, setBookingId] = useState<string | null>(null);

  async function handleConfirm(e: React.FormEvent) {
    e.preventDefault();
    if (!service || !date || !time) return;
    setError(null);
    setSubmitting(true);

    const response = await fetch("/api/bookings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, email, phone, notes, serviceId: service.id, date, time }) });
    const data = await response.json();

    setSubmitting(false);

    if (!response.ok) {
      setError(data.error || "No pudimos guardar tu reserva. Intentá de nuevo.");
      return;
    }

    setBookingId(data.id);
    setStep(4);
  }

  // ── Success screen ───────────────────────────────────────
  if (step === 4) {
    return (
      <div className="mx-auto max-w-md text-center">
        <div className="mx-auto mb-6 grid h-16 w-16 place-items-center rounded-full bg-gold-gradient text-2xl text-bg shadow-gold">
          ✓
        </div>
        <h2 className="font-display text-2xl text-text">¡Reserva recibida!</h2>
        <p className="mt-2 text-sm text-muted">
          Tu turno está <span className="text-gold">pendiente de confirmación</span>. Te
          avisamos a <strong className="text-text">{email}</strong> cuando el profesional lo
          confirme.
        </p>
        <div className="mt-6 rounded-2xl border border-border bg-surface p-6 text-left shadow-premium">
          <p className="mb-1 text-xs uppercase tracking-widest text-muted">Detalle</p>
          <p className="font-display text-lg text-text">{service?.name}</p>
          <p className="mt-1 text-sm text-goldSoft capitalize">{date ? formatDate(date) : ""}</p>
          <p className="text-sm text-muted">{time} hs · {service?.duration_minutes} min</p>
          {bookingId && (
            <p className="mt-3 text-xs text-muted">
              Referencia: <span className="font-mono text-text">{bookingId.slice(0, 8).toUpperCase()}</span>
            </p>
          )}
        </div>
        <button
          onClick={() => {
            setStep(1); setDate(null); setTime(null);
            setName(initialName); setEmail(initialEmail); setPhone(""); setNotes("");
          }}
          className="mt-6 rounded-full border border-border px-6 py-2.5 text-sm text-text transition hover:border-gold hover:text-gold"
        >
          Reservar otro turno
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <StepBar current={step} />

      {/* ── Step 1: Servicio ──────────────────────────────── */}
      {step === 1 && (
        <div className="flex flex-col gap-4">
          <h2 className="font-display text-lg text-text">¿Qué servicio necesitás?</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((s) => {
              const active = service?.id === s.id;
              return (
                <button
                  key={s.id}
                  onClick={() => setService(s)}
                  className={[
                    "rounded-xl border p-5 text-left transition",
                    active
                      ? "border-gold bg-surface2 shadow-gold"
                      : "border-border bg-surface hover:border-gold/40",
                  ].join(" ")}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-body font-medium text-text">{s.name}</span>
                    {active && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-gold" />}
                  </div>
                  {s.description && <p className="mt-1 text-xs text-muted">{s.description}</p>}
                  <div className="mt-4 flex items-center justify-between text-xs">
                    <span className="text-muted">Duración: {s.duration_minutes} min</span>
                    {s.price != null && (
                      <span className="font-display text-sm text-goldSoft">
                        Precio: ${s.price.toLocaleString("es-AR")}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
          <div className="flex justify-end">
            <button
              disabled={!service}
              onClick={() => setStep(2)}
              className="rounded-full bg-gold-gradient px-8 py-2.5 font-medium text-bg transition hover:opacity-90 disabled:opacity-40"
            >
              Siguiente →
            </button>
          </div>
        </div>
      )}

      {/* ── Step 2: Fecha + hora ──────────────────────────── */}
      {step === 2 && (
        <div className="flex flex-col gap-6">
          <h2 className="font-display text-lg text-text">¿Cuándo te viene bien?</h2>
          <div className="grid gap-6 lg:grid-cols-2">
            <Calendar
              selectedDate={date}
              onSelect={(d) => { setDate(d); setTime(null); }}
              rules={rules}
              exceptions={exceptions}
            />
            {date && service && (
              <div className="rounded-2xl border border-border bg-surface p-6 shadow-premium">
                <p className="mb-4 text-xs uppercase tracking-widest text-muted">
                  Horarios disponibles
                </p>
                <TimeSlots
                  date={date}
                  durationMinutes={service.duration_minutes}
                  selectedTime={time}
                  onSelect={setTime}
                  rules={rules}
                  exceptions={exceptions}
                />
              </div>
            )}
          </div>
          <div className="flex justify-between">
            <button
              onClick={() => setStep(1)}
              className="rounded-full border border-border px-6 py-2.5 text-sm text-muted transition hover:border-gold hover:text-gold"
            >
              ← Volver
            </button>
            <button
              disabled={!date || !time}
              onClick={() => setStep(3)}
              className="rounded-full bg-gold-gradient px-8 py-2.5 font-medium text-bg transition hover:opacity-90 disabled:opacity-40"
            >
              Siguiente →
            </button>
          </div>
        </div>
      )}

      {/* ── Step 3: Datos personales ──────────────────────── */}
      {step === 3 && (
        <form onSubmit={handleConfirm} className="flex flex-col gap-6">
          <h2 className="font-display text-lg text-text">Completá tus datos</h2>

          {/* Resumen del turno elegido */}
          <div className="rounded-2xl border border-gold/30 bg-surface2 p-5">
            <p className="text-xs uppercase tracking-widest text-muted">Tu turno</p>
            <p className="mt-1 font-display text-lg text-text">{service?.name}</p>
            <p className="text-sm text-goldSoft capitalize">{date ? formatDate(date) : ""} · {time} hs</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs uppercase tracking-widest text-muted">
                Nombre completo <span className="text-danger">*</span>
              </label>
              <input
                type="text"
                name="name"
                autoComplete="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Juan García"
                className="w-full rounded-lg border border-border bg-surface px-4 py-2.5 text-text outline-none transition focus:border-gold"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs uppercase tracking-widest text-muted">
                Email <span className="text-danger">*</span>
              </label>
              <input
                type="email"
                name="email"
                required
                autoComplete="email"
                inputMode="email"
                spellCheck={false}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="juan@email.com"
                readOnly={isAuthenticated}
                className={[
                  "w-full rounded-lg border border-border px-4 py-2.5 text-text outline-none transition",
                  isAuthenticated ? "cursor-not-allowed bg-surface2 opacity-75" : "bg-surface focus:border-gold",
                ].join(" ")}
              />
              {isAuthenticated && (
                <p className="mt-1.5 text-xs text-muted">Este turno quedará vinculado a tu cuenta.</p>
              )}
            </div>
            <div>
              <label className="mb-1.5 block text-xs uppercase tracking-widest text-muted">
                Teléfono
              </label>
              <input
                type="tel"
                name="phone"
                autoComplete="tel"
                inputMode="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+54 11 1234-5678"
                className="w-full rounded-lg border border-border bg-surface px-4 py-2.5 text-text outline-none transition focus:border-gold"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs uppercase tracking-widest text-muted">
                Comentarios (opcional)
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Algo que quieras contarnos antes del turno…"
                className="w-full resize-none rounded-lg border border-border bg-surface px-4 py-2.5 text-text outline-none transition focus:border-gold"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
              {error}
            </p>
          )}

          <div className="flex justify-between">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="rounded-full border border-border px-6 py-2.5 text-sm text-muted transition hover:border-gold hover:text-gold"
            >
              ← Volver
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-full bg-gold-gradient px-8 py-2.5 font-medium text-bg transition hover:opacity-90 disabled:opacity-50"
            >
              {submitting ? "Enviando…" : "Confirmar reserva"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
