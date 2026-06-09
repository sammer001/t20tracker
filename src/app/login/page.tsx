"use client";

import { useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const supabase = createSupabaseBrowserClient();
    const nextParam = new URLSearchParams(window.location.search).get("next");
    const redirectTo = `${window.location.origin}/auth/callback${
      nextParam ? `?next=${encodeURIComponent(nextParam)}` : ""
    }`;
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: redirectTo },
    });
    setLoading(false);
    if (error) setError(error.message);
    else setSent(true);
  }

  if (sent) {
    return (
      <main className="mx-auto max-w-sm p-8">
        <p className="text-surface">Confira seu email para o link de acesso.</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-sm p-8">
      <h1 className="mb-4 text-xl font-bold">Entrar</h1>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="seu@email.com"
          className="rounded border border-surface bg-canvas p-2"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded bg-brand p-2 font-medium disabled:opacity-50"
        >
          {loading ? "Enviando..." : "Enviar link mágico"}
        </button>
        {error && <p className="text-alert1">{error}</p>}
      </form>
    </main>
  );
}
