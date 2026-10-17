"use client";

import { useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { avisoDeErro, botaoPrimario, campo, rotulo } from "@/components/ui/estilos";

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
    <main className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-sm flex-col justify-center px-6 py-12">
      <div className="rounded-2xl border border-line bg-surface p-6 shadow-sm sm:p-8">
        <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">Conta</p>
        <h1 className="mt-2 font-serif text-2xl font-bold text-ink">Definir nova senha</h1>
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
          <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span className={rotulo}>Nova senha</span>
              <input
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={campo}
              />
              <span className="font-sans text-xs text-inkSoft">Mínimo de 8 caracteres.</span>
            </label>
            <button
              type="submit"
              disabled={loading}
              className={`${botaoPrimario} w-full`}
            >
              {loading ? "Salvando…" : "Salvar senha"}
            </button>
            {error && <p role="alert" className={avisoDeErro}>{error}</p>}
          </form>
        )}
      </div>
    </main>
  );
}
