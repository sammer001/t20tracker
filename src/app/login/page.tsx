"use client";

import { useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isValidUsername, usernameToEmail } from "@/lib/auth/username";

type Mode = "entrar" | "cadastrar";

const LABEL: Record<Mode, string> = {
  entrar: "Entrar",
  cadastrar: "Criar conta",
};

const input =
  "rounded-lg border border-line bg-canvas p-2.5 font-sans text-sm text-ink placeholder:text-inkSoft focus:border-brand focus:outline-none";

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
    <main className="mx-auto flex min-h-screen max-w-sm items-center px-4 font-serif">
      <div className="w-full rounded-2xl border border-line bg-surface p-8">
        <h1 className="text-2xl font-bold text-ink">{LABEL[mode]}</h1>

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-3">
          <input
            type="text"
            required
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="nome de usuário"
            className={input}
          />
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
        </div>
      </div>
    </main>
  );
}
