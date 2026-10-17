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
import { ArrowRight, BookOpen, Check, Copy } from "lucide-react";
import { CabecalhoDePagina } from "@/components/ui/CabecalhoDePagina";
import { avisoDeErro, botaoPrimario, botaoSecundario, campo, pagina, rotulo, vazio } from "@/components/ui/estilos";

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
// O card inteiro abre a mesa; o código de convite é um botão à parte (copiar)
// que não deixa o clique vazar pro link.
function MesaCard({ mesa }: { mesa: Mesa }) {
  const [copied, setCopied] = useState(false);
  const arquivada = mesa.status === "archived";

  function copyCode() {
    navigator.clipboard.writeText(mesa.invite_code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  }

  return (
    <div
      className={`group relative flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5 transition-colors hover:border-brand/50 ${
        arquivada ? "opacity-75" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <Link
          href={`/mesas/${mesa.id}`}
          className="font-serif text-lg font-bold leading-tight text-ink after:absolute after:inset-0 after:rounded-2xl"
        >
          {mesa.name}
        </Link>
        <StatusBadge status={mesa.status} />
      </div>

      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={copyCode}
          aria-label={`Copiar código de convite ${mesa.invite_code}`}
          className="relative z-10 inline-flex items-center gap-2 rounded-lg border border-dashed border-line bg-canvas px-3 py-1.5 font-mono text-sm tracking-widest text-ink transition-colors hover:border-brand/50"
        >
          {mesa.invite_code}
          {copied ? (
            <Check className="h-3.5 w-3.5 text-ok" aria-hidden />
          ) : (
            <Copy className="h-3.5 w-3.5 text-inkSoft" aria-hidden />
          )}
        </button>
        <span aria-live="polite" className="sr-only">
          {copied ? "Código copiado" : ""}
        </span>
        <span className="inline-flex items-center gap-1 font-sans text-sm font-semibold text-brand">
          Abrir
          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
        </span>
      </div>
    </div>
  );
}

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
    if (!parsed.success) return setJoinError("Código (6 caracteres) e herói são obrigatórios.");
    setJoining(true);
    try {
      const m = await joinMesa(parsed.data.code, parsed.data.characterId);
      router.push(`/mesas/${m.mesa_id}`);
    } catch (err) {
      const msg = (err as Error).message;
      setJoinError(
        msg.includes("invalid_code") ? "Código inválido." :
        msg.includes("mesa_archived") ? "Esta mesa está arquivada." :
        msg.includes("character_not_owned") ? "Esse herói não é seu." :
        msg
      );
      setJoining(false);
    }
  }

  const activeMesas = mesas.filter((m) => m.status !== "archived");
  const archivedMesas = mesas.filter((m) => m.status === "archived");

  return (
    <main className={pagina}>
      <CabecalhoDePagina
        sobretitulo="Jogar Agora"
        titulo="Campanhas"
        descricao="Crie uma mesa e convide o grupo pelo código, ou entre na mesa de alguém."
      />

      <div className="flex flex-col gap-8 lg:flex-row lg:items-start">

        {/* ── Painel esquerdo: formulários ───────────────── */}
        <div className="w-full shrink-0 rounded-2xl border border-line bg-surface lg:w-96">
          {/* Abas: mesmo controle segmentado do login. */}
          <div className="p-4 pb-0">
            <div role="tablist" aria-label="Criar ou entrar em mesa" className="grid grid-cols-2 gap-1 rounded-full bg-canvas p-1">
              {(["criar", "entrar"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab}
                  onClick={() => setActiveTab(tab)}
                  className={`rounded-full py-2 font-sans text-sm font-semibold transition-colors ${
                    activeTab === tab ? "bg-surface text-ink shadow-sm" : "text-inkSoft hover:text-ink"
                  }`}
                >
                  {tab === "criar" ? "Criar mesa" : "Entrar com código"}
                </button>
              ))}
            </div>
          </div>

          {/* Criar mesa */}
          {activeTab === "criar" && (
            <form onSubmit={handleCreate} className="flex flex-col gap-5 p-6">
              <div>
                <h2 className="font-serif text-lg font-bold text-ink">Nova campanha</h2>
                <p className="mt-1 text-sm text-inkSoft">
                  Dê um nome à sua mesa e convide seus jogadores com o código gerado.
                </p>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className={rotulo}>
                  Nome da campanha
                </label>
                <input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Ex: A Maldição de Vectorius"
                  maxLength={80}
                  className={campo}
                />
              </div>

              {createError && (
                <p className={avisoDeErro}>
                  {createError}
                </p>
              )}

              <button
                type="submit"
                disabled={creating || !newName.trim()}
                className={botaoPrimario}
              >
                {creating ? "Criando…" : "Criar mesa"}
              </button>
            </form>
          )}

          {/* Entrar em mesa */}
          {activeTab === "entrar" && (
            <form onSubmit={handleJoin} className="flex flex-col gap-5 p-6">
              <div>
                <h2 className="font-serif text-lg font-bold text-ink">Entrar numa campanha</h2>
                <p className="mt-1 text-sm text-inkSoft">
                  Use o código de convite do mestre e escolha com qual herói entrar.
                </p>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className={rotulo}>
                  Código de convite
                </label>
                <input
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="XXXXXX"
                  maxLength={6}
                  className={`${campo} font-mono uppercase tracking-widest`}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className={rotulo}>
                  Herói
                </label>
                <select
                  value={characterId}
                  onChange={(e) => setCharacterId(e.target.value)}
                  className={campo}
                >
                  {characters.length === 0 && (
                    <option value="">{erroPersonagens ? "—" : "Nenhum herói criado"}</option>
                  )}
                  {characters.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} (nv {c.level})
                    </option>
                  ))}
                </select>
                {erroPersonagens ? (
                  <p role="alert" className="text-xs text-pv dark:text-alert2">
                    Não deu pra carregar seus heróis. Recarregue a página pra tentar de novo.
                  </p>
                ) : (
                  characters.length === 0 && (
                    <>
                      <PrecarregarAssistente />
                      <Link href="/herois/criar" prefetch className="text-xs text-brand hover:underline">
                        Criar herói →
                      </Link>
                    </>
                  )
                )}
              </div>

              {joinError && (
                <p className={avisoDeErro}>
                  {joinError}
                </p>
              )}

              <button
                type="submit"
                disabled={joining || !characterId || !code.trim()}
                className={botaoPrimario}
              >
                {joining ? "Entrando…" : "Entrar na mesa"}
              </button>
            </form>
          )}
        </div>

        {/* ── Painel direito: mesas ativas ──────────────── */}
        <div className="min-w-0 flex-1 flex flex-col gap-6">
          <div>
            <h2 className="font-serif text-xl font-bold text-ink">Mesas ativas</h2>
            <p className="mt-0.5 text-sm text-inkSoft">
              {erroMesas
                ? "Não foi possível carregar suas mesas."
                : activeMesas.length === 0
                ? "Nenhuma campanha ativa ainda."
                : `${activeMesas.length} campanha${activeMesas.length !== 1 ? "s" : ""} em andamento`}
            </p>
          </div>

          {loadingMesas ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
              {[0, 1].map((i) => (
                <div key={i} className="h-32 animate-pulse rounded-2xl border border-line bg-surface" />
              ))}
            </div>
          ) : erroMesas ? (
            <div
              role="alert"
              className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-pv/30 bg-pv/5 py-12 text-center"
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
                className={botaoSecundario}
              >
                Tentar de novo
              </button>
            </div>
          ) : activeMesas.length === 0 ? (
            <div className={`${vazio} flex flex-col items-center justify-center gap-3 py-14`}>
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-surface2 text-inkSoft">
                <BookOpen className="h-6 w-6" strokeWidth={1.5} aria-hidden />
              </div>
              <div>
                <p className="font-serif text-lg font-bold text-ink">Nenhuma campanha ainda</p>
                <p className="mt-1 text-sm text-inkSoft">
                  Crie sua primeira mesa ou entre com um código de convite.
                </p>
              </div>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
              {activeMesas.map((m) => (
                <MesaCard key={m.id} mesa={m} />
              ))}
            </div>
          )}

          {/* Arquivadas */}
          {archivedMesas.length > 0 && (
            <div className="flex flex-col gap-3">
              <h3 className="font-sans text-xs font-semibold uppercase tracking-wide text-inkSoft">Arquivadas</h3>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
                {archivedMesas.map((m) => (
                  <MesaCard key={m.id} mesa={m} />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
