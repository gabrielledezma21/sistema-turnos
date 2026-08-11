"use client";
import { use, useEffect, useState } from "react";

type ManagedBooking = { guest_name: string; booking_date: string; start_time: string; status: string; services: { name: string } };
export default function ManageBookingPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const [booking, setBooking] = useState<ManagedBooking | null>(null);
  const [error, setError] = useState("");
  const [date, setDate] = useState(""); const [time, setTime] = useState(""); const [loading, setLoading] = useState(false);
  useEffect(() => { fetch(`/api/bookings/manage/${token}`).then(r => r.json()).then(d => d.booking ? (setBooking(d.booking), setDate(d.booking.booking_date), setTime(d.booking.start_time.slice(0,5))) : setError(d.error)); }, [token]);
  async function action(action: "cancel" | "reschedule") {
    setLoading(true); setError("");
    const r = await fetch(`/api/bookings/manage/${token}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, date, time }) });
    const d = await r.json(); setLoading(false);
    if (!r.ok) return setError(d.error);
    location.reload();
  }
  if (error && !booking) return <div className="mx-auto max-w-lg rounded-2xl border border-danger/40 bg-surface p-8 text-danger">{error}</div>;
  if (!booking) return <p className="text-center text-muted">Cargando reserva…</p>;
  return <div className="mx-auto max-w-lg rounded-2xl border border-border bg-surface p-8 shadow-premium">
    <p className="text-xs uppercase tracking-widest text-gold">Gestionar reserva</p><h1 className="mt-2 font-display text-3xl text-text">{booking.services.name}</h1>
    <p className="mt-2 text-muted">Estado: <span className="text-gold">{booking.status}</span></p>
    {booking.status !== "cancelled" && <div className="mt-8 grid gap-4 sm:grid-cols-2"><label className="text-sm text-muted">Nueva fecha<input className="mt-1 w-full rounded-lg border border-border bg-surface2 p-3 text-text" type="date" value={date} min={new Date().toISOString().slice(0,10)} onChange={e=>setDate(e.target.value)} /></label><label className="text-sm text-muted">Nueva hora<input className="mt-1 w-full rounded-lg border border-border bg-surface2 p-3 text-text" type="time" value={time} onChange={e=>setTime(e.target.value)} /></label>
      <button disabled={loading} onClick={()=>action("reschedule")} className="rounded-full bg-gold-gradient px-5 py-3 font-medium text-bg">Reprogramar</button><button disabled={loading} onClick={()=>confirm("¿Cancelar este turno?")&&action("cancel")} className="rounded-full border border-danger/50 px-5 py-3 text-danger">Cancelar turno</button></div>}
    {error && <p className="mt-4 text-sm text-danger">{error}</p>}
  </div>;
}
