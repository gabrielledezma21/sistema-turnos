"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function SignupPage() {
  const supabase = createClient();
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    });

    setLoading(false);

    if (error) {
      setError(error.message === "User already registered" ? "Ese email ya está registrado." : "No pudimos crear tu cuenta.");
      return;
    }

    setSuccess(true);
    setTimeout(() => router.push("/login"), 2500);
  }

  return (
    <div className="mx-auto max-w-sm">
      <div className="rounded-2xl border border-border bg-surface p-8 shadow-premium">
        <h1 className="font-display text-2xl text-text">Creá tu cuenta</h1>
        <p className="mt-1 text-sm text-muted">Reservá turnos en segundos.</p>

        {success ? (
          <p className="mt-6 rounded-lg border border-success/40 bg-success/10 p-4 text-sm text-success">
            Cuenta creada. Revisá tu email para confirmar y te llevamos al login…
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
            <div>
              <label className="mb-1.5 block text-xs uppercase tracking-widest text-muted">
                Nombre completo
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-lg border border-border bg-surface2 px-4 py-2.5 text-text outline-none transition focus:border-gold"
                placeholder="Tu nombre"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs uppercase tracking-widest text-muted">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-border bg-surface2 px-4 py-2.5 text-text outline-none transition focus:border-gold"
                placeholder="vos@email.com"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs uppercase tracking-widest text-muted">
                Contraseña
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-border bg-surface2 px-4 py-2.5 text-text outline-none transition focus:border-gold"
                placeholder="Mínimo 6 caracteres"
              />
            </div>

            {error && <p className="text-sm text-danger">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="mt-2 rounded-full bg-gold-gradient px-6 py-2.5 font-medium text-bg transition hover:opacity-90 disabled:opacity-50"
            >
              {loading ? "Creando cuenta…" : "Crear cuenta"}
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-muted">
          ¿Ya tenés cuenta?{" "}
          <Link href="/login" className="text-gold hover:underline">
            Ingresá
          </Link>
        </p>
      </div>
    </div>
  );
}
