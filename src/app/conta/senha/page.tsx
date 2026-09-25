"use client";

import { useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

// Destino do link de recuperação: o callback já trocou o code por sessão, então
// updateUser aqui vale para o usuário logado. Também serve para trocar a senha
// voluntariamente.
export default function TrocarSenhaPage() {
  const [password, setPassword] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) return setError(error.message);
    setDone(true);
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm items-center px-4 font-serif">
      <div className="w-full rounded-2xl border border-line bg-surface p-8">
        <h1 className="text-2xl font-bold text-ink">Definir nova senha</h1>
        {done ? (
          <p className="mt-4 font-sans text-sm text-inkSoft">
            Senha atualizada.{" "}
            {/* Recarga completa de propósito: o layout (server) lê a sessão
                para montar a nav, e numa navegação client-side ele não
                re-renderiza — ficaria com a sessão de antes da troca. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/mesas" className="text-brand hover:underline">
              Ir para minhas mesas
            </a>
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-3">
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="nova senha (mín. 8 caracteres)"
              className="rounded-lg border border-line bg-canvas p-2.5 font-sans text-sm text-ink placeholder:text-inkSoft focus:border-brand focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-brand p-2.5 font-sans text-sm font-bold text-surface transition-colors hover:bg-brandDark disabled:opacity-50"
            >
              {loading ? "Salvando..." : "Salvar senha"}
            </button>
            {error && <p className="font-sans text-sm text-pv">{error}</p>}
          </form>
        )}
      </div>
    </main>
  );
}
