import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { Service } from "@/lib/types";

export default async function HomePage() {
  const supabase = await createClient();
  const { data: services } = await supabase
    .from("services").select("*").eq("active", true).order("duration_minutes");

  return (
    <div className="flex flex-col gap-20">
      {/* Hero */}
      <section className="flex flex-col items-center gap-6 pt-10 text-center">
        <p className="font-body text-xs uppercase tracking-[0.3em] text-gold">
          Sistema de turnos online
        </p>
        <h1 className="font-display text-5xl leading-tight text-text sm:text-6xl">
          Tu tiempo vale.<br />
          <span className="text-gold">Reservalo bien.</span>
        </h1>
        <p className="max-w-md text-muted">
          Elegí el servicio y el horario que más te conviene. Sin llamadas, sin esperas.
          Solicitud online y confirmación por email.
        </p>
        <Link
          href="/reservar"
          className="rounded-full bg-gold-gradient px-10 py-3 text-base font-medium text-bg shadow-gold transition hover:opacity-90"
        >
          Reservar turno →
        </Link>
      </section>

      {/* Services */}
      {services && services.length > 0 && (
        <section className="flex flex-col gap-6">
          <h2 className="text-center font-display text-2xl text-text">Servicios disponibles</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {(services as Service[]).map((s) => (
              <div
                key={s.id}
                className="rounded-2xl border border-border bg-surface p-6 shadow-premium"
              >
                <p className="font-body font-medium text-text">{s.name}</p>
                {s.description && (
                  <p className="mt-1 text-sm text-muted">{s.description}</p>
                )}
                <div className="mt-4 flex items-center justify-between text-sm">
                  <span className="text-muted">{s.duration_minutes} min</span>
                  {s.price != null && (
                    <span className="font-display text-goldSoft">
                      ${s.price.toLocaleString("es-AR")}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
          <div className="text-center">
            <Link
              href="/reservar"
              className="inline-block rounded-full border border-gold px-8 py-2.5 text-sm text-gold transition hover:bg-gold/10"
            >
              Ver disponibilidad y reservar
            </Link>
          </div>
        </section>
      )}

      {/* How it works */}
      <section className="flex flex-col gap-8">
        <h2 className="text-center font-display text-2xl text-text">¿Cómo funciona?</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            { n: "01", title: "Elegí el servicio", desc: "Seleccioná el tipo de atención que necesitás." },
            { n: "02", title: "Elegí fecha y hora", desc: "Ves los horarios reales disponibles en el momento." },
            { n: "03", title: "Completá tus datos", desc: "Solo nombre y email. Sin crear cuenta." },
          ].map((step) => (
            <div key={step.n} className="rounded-2xl border border-border bg-surface p-6">
              <p className="font-display text-3xl text-gold/40">{step.n}</p>
              <p className="mt-3 font-body font-medium text-text">{step.title}</p>
              <p className="mt-1 text-sm text-muted">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
