"use client";

import { useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type Mode = "entrar" | "cadastrar" | "recuperar";

const LABEL: Record<Mode, string> = {
  entrar: "Entrar",
  cadastrar: "Criar conta",
  recuperar: "Enviar link de recuperação",
};

const input =
  "rounded-lg border border-line bg-canvas p-2.5 font-sans text-sm text-ink placeholder:text-inkSoft focus:border-brand focus:outline-none";

export default function LoginPage() {
  const [mode, setMode] = useState<Mode>("entrar");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [sent, setSent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // O callback já existe e faz exchangeCodeForSession; só passamos o destino.
  function callbackUrl(next?: string) {
    const param =
      next ?? new URLSearchParams(window.location.search).get("next") ?? "";
    return `${window.location.origin}/auth/callback${
      param ? `?next=${encodeURIComponent(param)}` : ""
    }`;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const supabase = createSupabaseBrowserClient();

    if (mode === "entrar") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setLoading(false);
      if (error) return setError(error.message);
      // Sessão vive em cookie: recarrega para os Server Components verem o user.
      window.location.href =
        new URLSearchParams(window.location.search).get("next") ?? "/mesas";
      return;
    }

    if (mode === "cadastrar") {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: callbackUrl() },
      });
      setLoading(false);
      if (error) return setError(error.message);
      return setSent(`Confirme seu email em ${email} para ativar a conta.`);
    }

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: callbackUrl("/conta/senha"),
    });
    setLoading(false);
    if (error) return setError(error.message);
    setSent(`Enviamos um link de recuperação para ${email}.`);
  }

  async function handleGoogle() {
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: callbackUrl() },
    });
    if (error) setError(error.message);
  }

  if (sent) {
    return (
      <main className="mx-auto flex min-h-screen max-w-sm items-center px-4 font-serif">
        <div className="w-full rounded-2xl border border-line bg-surface p-8 text-center">
          <p className="text-lg font-bold text-brand">Confira seu email</p>
          <p className="mt-2 font-sans text-sm text-inkSoft">{sent}</p>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm items-center px-4 font-serif">
      <div className="w-full rounded-2xl border border-line bg-surface p-8">
        <h1 className="text-2xl font-bold text-ink">{LABEL[mode]}</h1>

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-3">
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="seu@email.com"
            className={input}
          />
          {mode !== "recuperar" && (
            <input
              type="password"
              required
              minLength={8}
              autoComplete={mode === "entrar" ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="senha (mín. 8 caracteres)"
              className={input}
            />
          )}
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-brand p-2.5 font-sans text-sm font-bold text-surface transition-colors hover:bg-brandDark disabled:opacity-50"
          >
            {loading ? "Enviando..." : LABEL[mode]}
          </button>
          {error && <p className="font-sans text-sm text-pv">{error}</p>}
        </form>

        <button
          type="button"
          onClick={handleGoogle}
          className="mt-3 w-full rounded-lg border border-line p-2.5 font-sans text-sm font-bold text-ink transition-colors hover:bg-canvas"
        >
          Continuar com Google
        </button>

        <div className="mt-6 flex flex-col gap-1 font-sans text-sm text-inkSoft">
          {mode !== "entrar" && (
            <button type="button" className="text-left hover:text-brand" onClick={() => setMode("entrar")}>
              Já tenho conta — entrar
            </button>
          )}
          {mode !== "cadastrar" && (
            <button type="button" className="text-left hover:text-brand" onClick={() => setMode("cadastrar")}>
              Criar uma conta
            </button>
          )}
          {mode !== "recuperar" && (
            <button type="button" className="text-left hover:text-brand" onClick={() => setMode("recuperar")}>
              Esqueci minha senha
            </button>
          )}
        </div>
      </div>
    </main>
  );
}
