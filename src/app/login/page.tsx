"use client";

import { useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isValidUsername, usernameToEmail } from "@/lib/auth/username";
import { avisoDeErro, botaoPrimario, botaoSecundario, campo, rotulo } from "@/components/ui/estilos";

type Mode = "entrar" | "cadastrar";

const LABEL: Record<Mode, string> = {
  entrar: "Entrar",
  cadastrar: "Criar conta",
};

const SUBTITULO: Record<Mode, string> = {
  entrar: "Suas fichas e mesas te esperam.",
  cadastrar: "Só um nome de usuário e uma senha — sem email.",
};

export default function LoginPage() {
  const [mode, setMode] = useState<Mode>("entrar");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function goNext() {
    window.location.href =
      new URLSearchParams(window.location.search).get("next") ?? "/mesas";
  }

  function callbackUrl() {
    const next = new URLSearchParams(window.location.search).get("next") ?? "";
    return `${window.location.origin}/auth/callback${next ? `?next=${encodeURIComponent(next)}` : ""}`;
  }

  async function handleGoogle() {
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: callbackUrl() },
    });
    if (error) setError(error.message);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (mode === "cadastrar" && !isValidUsername(username)) {
      setError("Usuário deve ter 3–24 caracteres: letras minúsculas, números, _ ou -.");
      return;
    }

    setLoading(true);
    const supabase = createSupabaseBrowserClient();
    const email = usernameToEmail(username);

    if (mode === "entrar") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setLoading(false);
      if (error) return setError("Usuário ou senha incorretos.");
      // Sessão vive em cookie: recarrega para os Server Components verem o user.
      goNext();
      return;
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { username } },
    });
    setLoading(false);
    if (error) {
      if (error.message.toLowerCase().includes("already registered")) {
        return setError("Esse usuário já existe.");
      }
      return setError(error.message);
    }
    if (!data.session) {
      // Projeto ainda exige confirmação de email — sem email real pra confirmar,
      // a conta fica presa. Precisa desligar "Confirm email" no Supabase.
      return setError(
        "Conta criada, mas o projeto exige confirmação por email. Peça para desativar essa exigência nas configurações de Auth do Supabase."
      );
    }
    goNext();
  }

  return (
    <main className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-sm flex-col justify-center px-6 py-12">
      <p className="text-center font-serif text-2xl font-bold">
        <span className="text-brand">T20</span> <span className="text-ink">Tracker</span>
      </p>
      <p className="mt-2 text-center font-sans text-sm text-inkSoft">{SUBTITULO[mode]}</p>

      <div className="mt-8 rounded-2xl border border-line bg-surface p-6 shadow-sm sm:p-8">
        {/* Alternância no topo: antes "Criar uma conta" era um link cinza no
            rodapé do card, fácil de não ver. */}
        <div role="tablist" aria-label="Entrar ou criar conta" className="grid grid-cols-2 gap-1 rounded-full bg-canvas p-1">
          {(["entrar", "cadastrar"] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              onClick={() => {
                setMode(m);
                setError(null);
              }}
              className={`rounded-full py-2 font-sans text-sm font-semibold transition-colors ${
                mode === m ? "bg-surface text-ink shadow-sm" : "text-inkSoft hover:text-ink"
              }`}
            >
              {LABEL[m]}
            </button>
          ))}
        </div>

        <h1 className="sr-only">{LABEL[mode]}</h1>

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className={rotulo}>Nome de usuário</span>
            <input
              type="text"
              required
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className={campo}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={rotulo}>Senha</span>
            <input
              type="password"
              required
              minLength={8}
              autoComplete={mode === "entrar" ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={campo}
              aria-describedby="senha-dica"
            />
            <span id="senha-dica" className="font-sans text-xs text-inkSoft">
              Mínimo de 8 caracteres.
            </span>
          </label>
          {error && (
            <p role="alert" className={avisoDeErro}>
              {error}
            </p>
          )}
          <button type="submit" disabled={loading} className={`${botaoPrimario} mt-1 w-full`}>
            {loading ? "Enviando…" : LABEL[mode]}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3" aria-hidden>
          <span className="h-px flex-1 bg-line" />
          <span className="font-sans text-xs text-inkSoft">ou</span>
          <span className="h-px flex-1 bg-line" />
        </div>

        <button type="button" onClick={handleGoogle} className={`${botaoSecundario} w-full`}>
          Continuar com Google
        </button>
      </div>
    </main>
  );
}
