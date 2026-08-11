import { Resend } from "resend";

type Notice = {
  to: string;
  name: string;
  service: string;
  date: string;
  time: string;
  status: "pending" | "confirmed" | "cancelled";
  manageUrl?: string;
  phone?: string | null;
  notes?: string | null;
};

export async function sendBookingNotice(n: Notice) {
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) return;
  const resend = new Resend(process.env.RESEND_API_KEY);
  const labels = { pending: "recibida", confirmed: "confirmada", cancelled: "cancelada" };
  await resend.emails.send({
    from: process.env.EMAIL_FROM,
    to: n.to,
    subject: `Reserva ${labels[n.status]} — ${n.service}`,
    html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto"><h1>Reserva ${labels[n.status]}</h1><p>Hola ${escapeHtml(n.name)},</p><p><strong>${escapeHtml(n.service)}</strong><br>${escapeHtml(n.date)} · ${escapeHtml(n.time)} hs</p>${n.phone ? `<p><strong>Teléfono:</strong> ${escapeHtml(n.phone)}</p>` : ""}${n.notes ? `<p><strong>Comentarios:</strong><br>${escapeHtml(n.notes)}</p>` : ""}${n.manageUrl ? `<p><a href="${n.manageUrl}">Consultar, reprogramar o cancelar</a></p>` : ""}</div>`,
  });
}

function escapeHtml(value: string) {
  return value.replace(/[&<>'"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[c]!));
}
