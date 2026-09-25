"use client";

// Notas de sessão do mestre — ferramenta de mestre, fase 1.
// São PRIVADAS DO AUTOR (RLS por author_id, não por cargo): quem transferir o
// cargo de mestre um dia continua dono das suas notas, e o mestre novo não
// herda leitura. Fica sob o layout de /mesas/[id], então escrever aqui não
// derruba a presença de quem está na sessão.

import { use, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useMesaSala } from "@/components/mesa/MesaSalaProvider";
import { SoMestre } from "@/components/mesa/SoMestre";
import { BotaoConfirmar } from "@/components/ui/BotaoConfirmar";
import { createNote, deleteNote, listNotes, updateNote } from "@/lib/mesa/api";
import { comLimiteDeTempo } from "@/lib/utils/comLimiteDeTempo";
import {
  NOTA_CORPO_MAX,
  NOTA_TITULO_MAX,
  NotaSchema,
  ordenarNotas,
  rascunhoMudou,
  resumoDaNota,
  tituloExibido,
  type Nota,
} from "@/lib/mesa/notes";
import { registrarFalha } from "@/lib/log";

const campo =
  "w-full rounded-lg border border-line bg-canvas px-3 py-2.5 text-sm text-ink placeholder:text-inkSoft focus:border-brand/50 focus:outline-none focus:ring-2 focus:ring-brand/20 transition-colors";

export default function NotasDaMesaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { mesaId, isMestre, meuUserId } = useMesaSala();
  const pronta = mesaId === id;

  const [notas, setNotas] = useState<Nota[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [selecionada, setSelecionada] = useState<string | null>(null);
  const [titulo, setTitulo] = useState("");
  const [corpo, setCorpo] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [erroAoCarregar, setErroAoCarregar] = useState(false);
  const [salvando, setSalvando] = useState(false);

  // Limite de tempo: com o Supabase fora do ar a chamada pode não resolver
  // nunca, e um "Carregando…" eterno não conta a ninguém o que aconteceu.
  const carregar = useCallback(() => {
    if (!pronta) return;
    setCarregando(true);
    setErroAoCarregar(false);
    comLimiteDeTempo(listNotes(id), 10_000)
      .then((lista) => setNotas(ordenarNotas(lista)))
      .catch((e) => {
        registrarFalha("mesa/notas: carregar", e);
        setErroAoCarregar(true);
      })
      .finally(() => setCarregando(false));
  }, [id, pronta]);

  // Busca ao montar (e de novo quando `carregar` muda — outra mesa). O lint
  // acusa porque carregar() liga o "carregando" de forma síncrona; é fetch em
  // efeito, que a regra não distingue de estado derivado (triagem da
  // auditoria, item 4.9).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    carregar();
  }, [carregar]);

  const notaAtual = useMemo(
    () => notas.find((n) => n.id === selecionada) ?? null,
    [notas, selecionada]
  );

  const sujo = notaAtual
    ? rascunhoMudou(notaAtual, { title: titulo, body: corpo })
    : titulo.trim() !== "" || corpo.trim() !== "";

  if (!pronta || !isMestre) return <SoMestre mesaId={id} pronta={pronta} />;

  function abrir(nota: Nota) {
    setErro(null);
    setSelecionada(nota.id);
    setTitulo(nota.title);
    setCorpo(nota.body);
  }

  function novaNota() {
    setErro(null);
    setSelecionada(null);
    setTitulo("");
    setCorpo("");
  }

  async function salvar() {
    setErro(null);
    const rascunho = { title: titulo, body: corpo };
    const valida = NotaSchema.safeParse(rascunho);
    if (!valida.success) {
      return setErro(
        titulo.trim() === "" && corpo.trim() === ""
          ? "Uma nota precisa de título ou texto."
          : `Título até ${NOTA_TITULO_MAX} caracteres, texto até ${NOTA_CORPO_MAX}.`
      );
    }

    setSalvando(true);
    try {
      if (notaAtual) {
        const atualizada = await updateNote(notaAtual.id, rascunho);
        setNotas((atuais) => ordenarNotas(atuais.map((n) => (n.id === atualizada.id ? atualizada : n))));
      } else {
        const criada = await createNote(id, meuUserId!, rascunho);
        setNotas((atuais) => ordenarNotas([criada, ...atuais]));
        setSelecionada(criada.id);
      }
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setSalvando(false);
    }
  }

  async function apagar(nota: Nota) {
    setErro(null);
    try {
      await deleteNote(nota.id);
      setNotas((atuais) => atuais.filter((n) => n.id !== nota.id));
      if (selecionada === nota.id) novaNota();
    } catch (e) {
      setErro((e as Error).message);
    }
  }

  return (
    <main className="mx-auto max-w-4xl p-8">
      <Link href={`/mesas/${id}`} className="text-sm font-medium text-brand hover:underline">
        ← Voltar pra sala
      </Link>
      <h1 className="mt-2 font-serif text-2xl font-bold text-ink">Notas de sessão</h1>
      <p className="mb-6 mt-1 text-sm text-inkSoft">
        Só você lê estas notas. Elas continuam suas mesmo que o cargo de mestre mude de mãos.
      </p>

      <div className="flex flex-col gap-6 md:flex-row md:items-start">
        {/* ── Lista ─────────────────────────────────────────── */}
        <aside className="w-full shrink-0 md:w-64">
          <button
            onClick={novaNota}
            className="mb-3 w-full rounded-lg bg-brand px-3 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
          >
            Nova nota
          </button>

          {carregando ? (
            <p className="text-sm text-inkSoft">Carregando…</p>
          ) : erroAoCarregar ? (
            <div className="rounded-lg border border-line bg-surface2 p-3 text-sm text-inkSoft">
              <p>Não deu pra carregar suas notas.</p>
              <button onClick={carregar} className="mt-2 font-medium text-brand hover:underline">
                Tentar de novo
              </button>
            </div>
          ) : notas.length === 0 ? (
            <p className="rounded-lg border border-dashed border-line p-3 text-sm text-inkSoft">
              Nenhuma nota ainda. A primeira pode ser o gancho da próxima sessão.
            </p>
          ) : (
            <ul className="flex flex-col gap-1.5">
              {notas.map((n) => {
                const ativa = n.id === selecionada;
                return (
                  <li key={n.id}>
                    <button
                      onClick={() => abrir(n)}
                      aria-current={ativa ? "true" : undefined}
                      className={`w-full rounded-lg border px-3 py-2 text-left transition-colors ${
                        ativa ? "border-brand/40 bg-brand/5" : "border-line bg-surface hover:border-brand/30"
                      }`}
                    >
                      <span className="block truncate text-sm font-medium text-ink">
                        {tituloExibido(n)}
                      </span>
                      {resumoDaNota(n) && (
                        <span className="block truncate text-xs text-inkSoft">{resumoDaNota(n)}</span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>

        {/* ── Editor ────────────────────────────────────────── */}
        <section className="min-w-0 flex-1">
          <div className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4">
            <input
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder="Título (opcional)"
              maxLength={NOTA_TITULO_MAX}
              aria-label="Título da nota"
              className={campo}
            />
            <textarea
              value={corpo}
              onChange={(e) => setCorpo(e.target.value)}
              placeholder="O que aconteceu, o que vem por aí, o que o vilão está tramando…"
              maxLength={NOTA_CORPO_MAX}
              rows={14}
              aria-label="Texto da nota"
              className={`${campo} resize-y font-mono`}
            />

            {erro && (
              <p className="rounded-lg border border-alert2/30 bg-alert2/10 px-3 py-2 text-sm text-alert2">
                {erro}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={salvar}
                disabled={salvando || !sujo}
                className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {salvando ? "Salvando…" : notaAtual ? "Salvar alterações" : "Criar nota"}
              </button>
              <span className="text-xs text-inkSoft">
                {sujo ? "Alterações não salvas" : notaAtual ? "Tudo salvo" : "Nota em branco"}
              </span>
              {notaAtual && (
                <span className="ml-auto">
                  <BotaoConfirmar
                    onConfirmar={() => apagar(notaAtual)}
                    pergunta={`Apagar "${tituloExibido(notaAtual)}"? Não tem volta.`}
                    className="rounded-lg border border-line px-3 py-1.5 text-sm text-inkSoft transition-colors hover:border-alert2/40 hover:text-alert2"
                  >
                    Apagar nota
                  </BotaoConfirmar>
                </span>
              )}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
