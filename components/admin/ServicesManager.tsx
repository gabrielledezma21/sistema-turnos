"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Service } from "@/lib/types";

export default function ServicesManager({ initialServices }: { initialServices: Service[] }) {
  const db = createClient();
  const [items, setItems] = useState(initialServices);
  const [error, setError] = useState("");
  const blank = { id: "", name: "", description: "", duration_minutes: 30, price: 0, active: true };
  const [form, setForm] = useState(blank);

  const isEditing = Boolean(form.id);

  function resetForm() {
    setForm(blank);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const payload = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      duration_minutes: form.duration_minutes,
      price: form.price,
      active: form.active,
    };

    if (isEditing) {
      const { data, error } = await db.from("services").update(payload).eq("id", form.id).select().single();
      if (error) return setError("No se pudo actualizar el servicio");
      setItems(items.map((item) => (item.id === form.id ? data : item)));
      resetForm();
      return;
    }

    const { data, error } = await db.from("services").insert(payload).select().single();
    if (error) return setError("No se pudo crear el servicio");
    setItems([...items, data]);
    resetForm();
  }

  async function toggle(s: Service) {
    const { error } = await db.from("services").update({ active: !s.active }).eq("id", s.id);
    if (!error) setItems(items.map((item) => (item.id === s.id ? { ...item, active: !item.active } : item)));
  }

  async function remove(s: Service) {
    if (!confirm(`Eliminar ${s.name}?`)) return;
    setError("");
    const { error } = await db.from("services").delete().eq("id", s.id);
    if (error) return setError("No se pudo eliminar el servicio");
    setItems(items.filter((item) => item.id !== s.id));
    if (form.id === s.id) resetForm();
  }

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <form onSubmit={save} className="space-y-4 rounded-2xl border border-border bg-surface p-5">
        <div className="space-y-1.5">
          <label className="block text-xs uppercase tracking-widest text-muted">Nombre</label>
          <input
            required
            placeholder="Ej. Corte de pelo"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full rounded-lg border border-border bg-surface2 p-3 text-text"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs uppercase tracking-widest text-muted">Descripción</label>
          <textarea
            placeholder="Detalle del servicio"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full rounded-lg border border-border bg-surface2 p-3 text-text"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="block text-xs uppercase tracking-widest text-muted">Duración del turno</label>
            <input
              type="number"
              min="5"
              step="5"
              value={form.duration_minutes}
              onChange={(e) => setForm({ ...form, duration_minutes: Number(e.target.value) })}
              className="w-full rounded-lg border border-border bg-surface2 p-3 text-text"
            />
            <p className="text-xs text-muted">Minutos que dura el servicio.</p>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs uppercase tracking-widest text-muted">Precio</label>
            <input
              type="number"
              min="0"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
              className="w-full rounded-lg border border-border bg-surface2 p-3 text-text"
            />
            <p className="text-xs text-muted">Valor total del servicio.</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button className="rounded-full bg-gold-gradient px-6 py-2.5 text-bg">
            {isEditing ? "Guardar cambios" : "Crear servicio"}
          </button>
          {isEditing && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-full border border-border px-6 py-2.5 text-text"
            >
              Cancelar edición
            </button>
          )}
        </div>

        {error && <p className="text-danger">{error}</p>}
      </form>

      <div className="space-y-2">
        {items.map((s) => (
          <div
            key={s.id}
            className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <p className="text-text">{s.name}</p>
              <p className="text-xs text-muted">
                Duración: {s.duration_minutes} min · Precio: ${(s.price ?? 0).toLocaleString("es-AR")}
              </p>
              <p className="text-xs text-muted">{s.active ? "Activo" : "Inactivo"}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setForm({ ...s, description: s.description ?? "", price: s.price ?? 0 })}
                className="rounded-full border border-border px-3 py-1.5 text-xs text-text"
              >
                Editar
              </button>
              <button
                type="button"
                onClick={() => toggle(s)}
                className={
                  s.active
                    ? "rounded-full border border-border px-3 py-1.5 text-xs text-success"
                    : "rounded-full border border-border px-3 py-1.5 text-xs text-muted"
                }
              >
                {s.active ? "Desactivar" : "Activar"}
              </button>
              <button
                type="button"
                onClick={() => remove(s)}
                className="rounded-full border border-danger/40 px-3 py-1.5 text-xs text-danger"
              >
                Eliminar
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
