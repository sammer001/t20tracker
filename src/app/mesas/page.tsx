"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { PrecarregarAssistente } from "@/components/character-sheet/CharacterSheetLoader";
import { listMyMesas } from "@/lib/mesa/api";
import { createMesa } from "@/lib/mesa/api";
import { joinMesa } from "@/lib/mesa/api";
import { CreateMesaSchema, JoinMesaSchema } from "@/lib/mesa/schemas";
import { useRouter } from "next/navigation";
import { registrarFalha } from "@/lib/log";

type Mesa = { id: string; name: string; invite_code: string; status: string };
type Character = { id: string; name: string; level: number };

// ─── Status badge ──────────────────────────────────────────────
function StatusBadge({ status }: { status: string }) {
  if (status === "archived")
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-line bg-surface2 px-2 py-0.5 text-xs font-medium text-inkSoft">
        Arquivada
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-ok/30 bg-ok/10 px-2 py-0.5 text-xs font-medium text-ok">
      <span className="inline-block h-1.5 w-1.5 rounded-full bg-ok" />
      Ativa
    </span>
  );
}

// ─── Mesa card ────────────────────────────────────────────────
function MesaCard({ mesa }: { mesa: Mesa }) {
  const [copied, setCopied] = useState(false);

  function copyCode() {
    navigator.clipboard.writeText(mesa.invite_code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-5 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between gap-2">
        <Link
          href={`/mesas/${mesa.id}`}
          className="font-semibold text-ink hover:text-brand transition-colors leading-tight"
        >
          {mesa.name}
        </Link>
        <StatusBadge status={mesa.status} />
      </div>

      <div className="flex items-center gap-2">
        <span className="text-xs text-inkSoft">Código:</span>
        <button
          onClick={copyCode}
          title="Copiar código"
          className="group flex items-center gap-1.5 rounded-md border border-line bg-canvas px-2.5 py-1 font-mono text-sm tracking-widest text-inkSoft transition-colors hover:border-brand/40 hover:text-brand"
        >
          {mesa.invite_code}
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 16 16"
            fill="currentColor"
            className="h-3.5 w-3.5 opacity-50 group-hover:opacity-100"
          >
            <path d="M5.5 3.5A1.5 1.5 0 0 1 7 2h2.879a1.5 1.5 0 0 1 1.06.44l2.122 2.12a1.5 1.5 0 0 1 .439 1.061V9.5A1.5 1.5 0 0 1 12 11V9.5a3 3 0 0 0-.879-2.121L9 5.257A3 3 0 0 0 6.878 4.38H5.5v-.879Z" />
            <path d="M4 4.5A1.5 1.5 0 0 0 2.5 6v6A1.5 1.5 0 0 0 4 13.5h5A1.5 1.5 0 0 0 10.5 12v-1.379a3 3 0 0 1-.44.129A.5.5 0 0 1 10 10.5v-1A1.5 1.5 0 0 0 8.5 8h-1A1.5 1.5 0 0 0 6 9.5v1a.5.5 0 0 1-.06.24 3 3 0 0 1-.44-.129V6A1.5 1.5 0 0 0 4 4.5Z" />
          </svg>
        </button>
        {copied && <span className="text-xs text-ok">Copiado!</span>}
      </div>

      <Link
        href={`/mesas/${mesa.id}`}
        className="mt-1 inline-flex items-center gap-1 self-start text-sm font-medium text-brand hover:underline"
      >
        Abrir mesa
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" className="h-3.5 w-3.5">
          <path fillRule="evenodd" d="M6.22 4.22a.75.75 0 0 1 1.06 0l3.25 3.25a.75.75 0 0 1 0 1.06l-3.25 3.25a.75.75 0 0 1-1.06-1.06L9.19 8 6.22 5.03a.75.75 0 0 1 0-1.06Z" clipRule="evenodd" />
        </svg>
      </Link>
    </div>
  );
}

// ─── Campo de formulário ───────────────────────────────────────
const fieldClass =
  "w-full rounded-lg border border-line bg-canvas px-3 py-2.5 text-sm text-ink placeholder:text-inkSoft focus:border-brand/50 focus:outline-none focus:ring-2 focus:ring-brand/20 transition-colors";

// ─── Página ───────────────────────────────────────────────────
export default function MesasPage() {
  const router = useRouter();
  const [mesas, setMesas] = useState<Mesa[]>([]);
  const [loadingMesas, setLoadingMesas] = useState(true);
  // Falha ao carregar ≠ não ter mesas. Antes a falha virava lista vazia e a
  // tela dizia "Nenhuma campanha ainda" — mentira para quem tem cinco.
  const [erroMesas, setErroMesas] = useState(false);
  const [activeTab, setActiveTab] = useState<"criar" | "entrar">("criar");

  // Criar mesa
  const [newName, setNewName] = useState("");
  const [createError, setCreateError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  // Entrar em mesa
  const [code, setCode] = useState("");
  const [characters, setCharacters] = useState<Character[]>([]);
  const [erroPersonagens, setErroPersonagens] = useState(false);
  const [characterId, setCharacterId] = useState("");
  const [joinError, setJoinError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);

  // Só estado ASSÍNCRONO aqui (nos callbacks da promise): é o que deixa a
  // mesma função servir ao efeito de montagem e ao "tentar de novo".
  const buscarMesas = useCallback(() => {
    listMyMesas()
      .then((d) => {
        setMesas(d as Mesa[]);
        setErroMesas(false);
      })
      .catch((e) => {
        registrarFalha("mesas: lista", e);
        setErroMesas(true);
      })
      .finally(() => setLoadingMesas(false));
  }, []);

  useEffect(() => {
    buscarMesas();
  }, [buscarMesas]);

  function tentarCarregarMesasDeNovo() {
    setLoadingMesas(true);
    buscarMesas();
  }

  useEffect(() => {
    fetch("/api/characters")
      // Resposta de erro também é falha: antes `r.ok ? … : []` transformava
      // um 500 em "Nenhum personagem criado".
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`GET /api/characters → ${r.status}`))))
      .then((data: Character[]) => {
        setCharacters(data);
        if (data[0]) setCharacterId(data[0].id);
      })
      .catch((e) => {
        registrarFalha("mesas: personagens", e);
        setErroPersonagens(true);
      });
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreateError(null);
    const parsed = CreateMesaSchema.safeParse({ name: newName });
    if (!parsed.success) return setCreateError("Nome inválido (1–80 caracteres).");
    setCreating(true);
    try {
      const mesa = await createMesa(parsed.data.name);
      router.push(`/mesas/${mesa.id}`);
    } catch (err) {
      setCreateError((err as Error).message);
      setCreating(false);
    }
  }

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    setJoinError(null);
    const parsed = JoinMesaSchema.safeParse({ code: code.toUpperCase(), characterId });
    if (!parsed.success) return setJoinError("Código (6 caracteres) e personagem são obrigatórios.");
    setJoining(true);
    try {
      const m = await joinMesa(parsed.data.code, parsed.data.characterId);
      router.push(`/mesas/${m.mesa_id}`);
    } catch (err) {
      const msg = (err as Error).message;
      setJoinError(
        msg.includes("invalid_code") ? "Código inválido." :
        msg.includes("mesa_archived") ? "Esta mesa está arquivada." :
        msg.includes("character_not_owned") ? "Esse personagem não é seu." :
        msg
      );
      setJoining(false);
    }
  }

  const activeMesas = mesas.filter((m) => m.status !== "archived");
  const archivedMesas = mesas.filter((m) => m.status === "archived");

  return (
    <main className="min-h-screen bg-canvas">
      {/* Cabeçalho */}
      <div className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <div>
            <h1 className="font-serif text-2xl font-bold text-ink">Gerenciador de Campanhas</h1>
            <p className="mt-0.5 text-sm text-inkSoft">Crie mesas, convide jogadores e organize suas aventuras.</p>
          </div>
          <form action="/auth/signout" method="post">
            <button
              type="submit"
              className="rounded-lg border border-line bg-canvas px-4 py-2 text-sm font-medium text-inkSoft transition-colors hover:border-brand/40 hover:text-brand"
            >
              Sair
            </button>
          </form>
        </div>
      </div>

      {/* Conteúdo */}
      <div className="mx-auto max-w-6xl px-6 py-8">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-start">

          {/* ── Painel esquerdo: formulários ───────────────── */}
          <div className="w-full shrink-0 rounded-2xl border border-line bg-surface shadow-sm lg:w-96">
            {/* Abas */}
            <div className="flex border-b border-line">
              {(["criar", "entrar"] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={[
                    "flex-1 py-3.5 text-sm font-medium transition-colors",
                    activeTab === tab
                      ? "border-b-2 border-brand text-brand"
                      : "text-inkSoft hover:text-ink",
                  ].join(" ")}
                >
                  {tab === "criar" ? "Inaugurar Mesa" : "Entrar em Mesa"}
                </button>
              ))}
            </div>

            {/* Criar mesa */}
            {activeTab === "criar" && (
              <form onSubmit={handleCreate} className="flex flex-col gap-5 p-6">
                <div>
                  <h2 className="text-base font-semibold text-ink">Nova Campanha</h2>
                  <p className="mt-1 text-sm text-inkSoft">
                    Dê um nome à sua mesa e convide seus jogadores com o código gerado.
                  </p>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium uppercase tracking-wide text-inkSoft">
                    Nome da campanha
                  </label>
                  <input
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Ex: A Maldição de Vectorius"
                    maxLength={80}
                    className={fieldClass}
                  />
                </div>

                {createError && (
                  <p className="rounded-lg border border-alert2/30 bg-alert2/10 px-3 py-2 text-sm text-alert2">
                    {createError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={creating || !newName.trim()}
                  className="flex items-center justify-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                >
                  {creating ? "Criando…" : "Inaugurar Mesa"}
                </button>
              </form>
            )}

            {/* Entrar em mesa */}
            {activeTab === "entrar" && (
              <form onSubmit={handleJoin} className="flex flex-col gap-5 p-6">
                <div>
                  <h2 className="text-base font-semibold text-ink">Entrar em Campanha</h2>
                  <p className="mt-1 text-sm text-inkSoft">
                    Use o código de convite do mestre e escolha com qual personagem entrar.
                  </p>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium uppercase tracking-wide text-inkSoft">
                    Código de convite
                  </label>
                  <input
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="XXXXXX"
                    maxLength={6}
                    className={`${fieldClass} font-mono uppercase tracking-widest`}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium uppercase tracking-wide text-inkSoft">
                    Personagem
                  </label>
                  <select
                    value={characterId}
                    onChange={(e) => setCharacterId(e.target.value)}
                    className={fieldClass}
                  >
                    {characters.length === 0 && (
                      <option value="">{erroPersonagens ? "—" : "Nenhum personagem criado"}</option>
                    )}
                    {characters.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} (nv {c.level})
                      </option>
                    ))}
                  </select>
                  {erroPersonagens ? (
                    <p role="alert" className="text-xs text-alert2">
                      Não deu pra carregar seus personagens. Recarregue a página pra tentar de novo.
                    </p>
                  ) : (
                    characters.length === 0 && (
                      <>
                        <PrecarregarAssistente />
                        <Link href="/personagens/criar" prefetch className="text-xs text-brand hover:underline">
                          Criar personagem →
                        </Link>
                      </>
                    )
                  )}
                </div>

                {joinError && (
                  <p className="rounded-lg border border-alert2/30 bg-alert2/10 px-3 py-2 text-sm text-alert2">
                    {joinError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={joining || !characterId || !code.trim()}
                  className="flex items-center justify-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                >
                  {joining ? "Entrando…" : "Entrar na Mesa"}
                </button>
              </form>
            )}
          </div>

          {/* ── Painel direito: mesas ativas ──────────────── */}
          <div className="min-w-0 flex-1 flex flex-col gap-6">
            <div>
              <h2 className="text-lg font-semibold text-ink">Mesas Ativas</h2>
              <p className="mt-0.5 text-sm text-inkSoft">
                {erroMesas
                  ? "Não foi possível carregar suas mesas."
                  : activeMesas.length === 0
                  ? "Nenhuma campanha ativa ainda."
                  : `${activeMesas.length} campanha${activeMesas.length !== 1 ? "s" : ""} em andamento`}
              </p>
            </div>

            {loadingMesas ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {[0, 1].map((i) => (
                  <div key={i} className="h-32 animate-pulse rounded-xl bg-surface border border-line" />
                ))}
              </div>
            ) : erroMesas ? (
              <div
                role="alert"
                className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-alert2/30 bg-alert2/5 py-12 text-center"
              >
                <div>
                  <p className="font-medium text-ink">Não deu pra carregar suas mesas</p>
                  <p className="mt-1 text-sm text-inkSoft">
                    Pode ser a conexão ou o servidor. Suas mesas continuam lá.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={tentarCarregarMesasDeNovo}
                  className="rounded-lg border border-line bg-canvas px-4 py-2 text-sm font-medium text-ink transition-colors hover:border-brand/40 hover:text-brand"
                >
                  Tentar de novo
                </button>
              </div>
            ) : activeMesas.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-line py-16 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-surface2 text-inkSoft">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-6 w-6">
                    <path d="M11.25 4.533A9.707 9.707 0 0 0 6 3a9.735 9.735 0 0 0-3.25.555.75.75 0 0 0-.5.707v14.25a.75.75 0 0 0 1 .707A8.237 8.237 0 0 1 6 18.75c1.995 0 3.823.707 5.25 1.878V4.533ZM12.75 20.628A8.214 8.214 0 0 1 18 18.75c.966 0 1.89.166 2.75.47a.75.75 0 0 0 1-.708V4.262a.75.75 0 0 0-.5-.707A9.735 9.735 0 0 0 18 3a9.707 9.707 0 0 0-5.25 1.533v16.095Z" />
                  </svg>
                </div>
                <div>
                  <p className="font-medium text-ink">Nenhuma campanha ainda</p>
                  <p className="mt-1 text-sm text-inkSoft">
                    Inaugure sua primeira mesa ou entre com um código de convite.
                  </p>
                </div>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {activeMesas.map((m) => (
                  <MesaCard key={m.id} mesa={m} />
                ))}
              </div>
            )}

            {/* Arquivadas */}
            {archivedMesas.length > 0 && (
              <div className="flex flex-col gap-3">
                <h3 className="text-sm font-medium text-inkSoft">Arquivadas</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  {archivedMesas.map((m) => (
                    <MesaCard key={m.id} mesa={m} />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
