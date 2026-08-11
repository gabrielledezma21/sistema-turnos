"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

export default function Navbar() {
  const supabase = createClient();
  const router = useRouter();
  const [email, setEmail] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadUser(userId: string | undefined, userEmail: string | undefined) {
      setEmail(userEmail ?? null);
      if (!userId) {
        setIsAdmin(false);
        return;
      }
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", userId)
        .single();
      setIsAdmin(profile?.role === "admin");
    }

    supabase.auth.getUser().then(({ data }) => {
      loadUser(data.user?.id, data.user?.email).finally(() => setLoading(false));
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      loadUser(session?.user?.id, session?.user?.email);
    });

    return () => listener.subscription.unsubscribe();
  }, [supabase]);

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-bg/80 backdrop-blur-md">
      <nav className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
        <Link href="/" className="font-display text-xl tracking-wide text-text">
          Ho<span className="text-gold">ra</span>rio
        </Link>

        <div className="flex items-center gap-6 font-body text-sm">
          <Link href="/reservar" className="text-muted transition hover:text-text">
            Reservar
          </Link>

          {!loading && email && (
            <Link href="/dashboard" className="text-muted transition hover:text-text">
              Mis turnos
            </Link>
          )}

          {!loading && isAdmin && (
            <Link
              href="/admin"
              className="text-muted transition hover:text-text"
            >
              Admin
            </Link>
          )}

          {!loading && email ? (
            <button
              onClick={handleSignOut}
              className="rounded-full border border-border px-4 py-1.5 text-text transition hover:border-gold hover:text-gold"
            >
              Salir
            </button>
          ) : (
            !loading && (
              <Link
                href="/login"
                className="rounded-full bg-gold-gradient px-4 py-1.5 font-medium text-bg transition hover:opacity-90"
              >
                Ingresar
              </Link>
            )
          )}
        </div>
      </nav>
    </header>
  );
}
