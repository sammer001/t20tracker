"use client";

// Iniciativa — ordem de turno compartilhada.
// O mestre monta e conduz; todo mundo da mesa vê ao vivo. Fica sob o layout de
// /mesas/[id], então acompanhar o combate não derruba a presença de ninguém.

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useMesaSala } from "@/components/mesa/MesaSalaProvider";
import { IniciativaLista } from "@/components/mesa/IniciativaLista";
import { BotaoConfirmar } from "@/components/ui/BotaoConfirmar";
import {
  addEntradaDeIniciativa,
  getIniciativa,
  limparIniciativa,
  listEntradasDeIniciativa,
  removeEntradaDeIniciativa,
  rolarMinhaIniciativa,
  salvarEstadoDaIniciativa,
  updateEntradaDeIniciativa,
} from "@/lib/mesa/api";
import {
  proximoTurno,
  turnoAnterior,
  type EntradaDeIniciativa,
  validarEntrada,
  validarMonstro,
  type EstadoDaIniciativa,
} from "@/lib/mesa/iniciativa";
import { TABELAS_DA_INICIATIVA, useMesaAoVivo } from "@/hooks/useMesaAoVivo";
import { comLimiteDeTempo } from "@/lib/utils/comLimiteDeTempo";
import { rollFormula } from "@/lib/dice";
import { registrarFalha } from "@/lib/log";

const campo =
  "rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-inkSoft focus:border-brand/50 focus:outline-none focus:ring-2 focus:ring-brand/20 transition-colors";

export default function IniciativaDaMesaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { mesaId, roster, meuUserId, isMestre } = useMesaSala();
  const pronta = mesaId === id;

  const [entradas, setEntradas] = useState<EntradaDeIniciativa[]>([]);
  const [estado, setEstado] = useState<EstadoDaIniciativa | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erroAoCarregar, setErroAoCarregar] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [nome, setNome] = useState("");
  const [valor, setValor] = useState("");
  const [minhaRolagem, setMinhaRolagem] = useState<string | null>(null);
  const [detalharMonstro, setDetalharMonstro] = useState(false);
  const [pvMax, setPvMax] = useState("");
  const [pmMax, setPmMax] = useState("");
  const [defesa, setDefesa] = useState("");
  const [ataque, setAtaque] = useState("");

  // Vale pra qualquer um com personagem vinculado — inclusive o mestre, que
  // agora pode ter o próprio personagem de apoio na mesa (ver
  // FerramentasDoMestre). Só quem conduz a mesa SEM personagem fica de fora.
  const souJogadorComFicha = roster.some((r) => r.user_id === meuUserId && !!r.character_id);
  const jaRolei = entradas.some((e) => e.user_id === meuUserId);

  const carregar = useCallback(() => {
    if (!pronta) return;
    setErroAoCarregar(false);
    comLimiteDeTempo(
      Promise.all([listEntradasDeIniciativa(id), getIniciativa(id)]),
      10_000
    )
      .then(([lista, st]) => {
        setEntradas(lista);
        setEstado(st);
      })
      .catch((e) => {
        registrarFalha("mesa/iniciativa: carregar", e);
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

  // Ordem de turno só serve se todos veem a mesma — e na hora.
  useMesaAoVivo(pronta ? id : null, TABELAS_DA_INICIATIVA, carregar, "iniciativa");

  const ERROS: Record<string, string> = {
    combate_ja_comecou:
      "O combate já começou — peça pro mestre te encaixar na ordem.",
    sem_personagem: "Você está na mesa sem personagem, então não tem iniciativa pra rolar.",
    not_a_member: "Você não está nesta mesa.",
    character_not_owned: "Esse personagem não é seu.",
  };

  async function acao<T>(fn: () => Promise<T>, depois?: (r: T) => void) {
    setErro(null);
    setOcupado(true);
    try {
      const r = await fn();
      depois?.(r);
    } catch (e) {
      const bruto = (e as Error).message;
      setErro(ERROS[bruto] ?? bruto);
      carregar();
    } finally {
      setOcupado(false);
    }
  }

  function limparFormulario() {
    setNome("");
    setValor("");
    setPvMax("");
    setPmMax("");
    setDefesa("");
    setAtaque("");
  }

  async function adicionar(e: React.FormEvent) {
    e.preventDefault();

    if (!detalharMonstro) {
      const entrada = validarEntrada({ nome, valor: Number(valor) });
      if (!entrada) {
        return setErro("Nome de 1 a 60 caracteres e iniciativa inteira entre -20 e 100.");
      }
      return acao(
        () => addEntradaDeIniciativa(id, entrada),
        (nova) => {
          setEntradas((atuais) => [...atuais, nova]);
          limparFormulario();
        }
      );
    }

    const monstro = validarMonstro({
      nome,
      valor: Number(valor),
      pvMax: Number(pvMax),
      pmMax: pmMax.trim() === "" ? null : Number(pmMax),
      defesa: defesa.trim() === "" ? null : Number(defesa),
      ataque: ataque.trim() === "" ? null : ataque,
    });
    if (!monstro) {
      return setErro(
        "Nome de 1 a 60, iniciativa entre -20 e 100, e PV de 1 a 9999 (PM, Defesa e Ataque são opcionais)."
      );
    }
    await acao(
      () =>
        addEntradaDeIniciativa(id, {
          nome: monstro.nome,
          valor: monstro.valor,
          pv_atual: monstro.pvMax,
          pv_max: monstro.pvMax,
          pm_atual: monstro.pmMax,
          pm_max: monstro.pmMax,
          defesa: monstro.defesa,
          ataque: monstro.ataque,
        }),
      (nova) => {
        setEntradas((atuais) => [...atuais, nova]);
        limparFormulario();
      }
    );
  }

  /**
   * Preenche quem faltou. Só entra quem NÃO está na ordem — nunca por cima de
   * uma rolagem do jogador —, e com d20 puro: o bônus da ficha é coisa de quem
   * rola a própria, e o mestre pode ajustar o número na mão depois.
   */
  async function trazerJogadores() {
    const faltando = roster.filter(
      (r) =>
        r.role === "jogador" &&
        r.character_id &&
        !entradas.some((e) => e.character_id === r.character_id)
    );
    if (faltando.length === 0) return setErro("Todos os jogadores com personagem já estão na ordem.");
    await acao(
      async () => {
        const novas: EntradaDeIniciativa[] = [];
        for (const r of faltando) {
          novas.push(
            await addEntradaDeIniciativa(id, {
              nome: r.character_name ?? r.display_name,
              valor: rollFormula("1d20").total,
              character_id: r.character_id,
              user_id: r.user_id,
            })
          );
        }
        return novas;
      },
      (novas) => setEntradas((atuais) => [...atuais, ...novas])
    );
  }

  function mover(calcular: typeof proximoTurno) {
    const proximo = calcular(entradas, { rodada: estado?.rodada ?? 1, turno_de: estado?.turno_de ?? null });
    return acao(
      () => salvarEstadoDaIniciativa(id, { rodada: proximo.rodada, turno_de: proximo.turnoDe }),
      () =>
        setEstado((atual) => ({
          mesa_id: id,
          rodada: proximo.rodada,
          turno_de: proximo.turnoDe,
          atualizada_em: new Date().toISOString(),
          ...(atual ? {} : {}),
        }))
    );
  }

  return (
    <main className="mx-auto max-w-2xl p-8">
      <Link href={`/mesas/${id}`} className="text-sm font-medium text-brand hover:underline">
        ← Voltar pra sala
      </Link>
      <h1 className="mt-2 font-serif text-2xl font-bold text-ink">Iniciativa</h1>
      <p className="mb-6 mt-1 text-sm text-inkSoft">
        {isMestre
          ? "Cada jogador rola a própria (com o bônus da ficha) e aparece aqui na hora; monstros e ausentes entram pela sua mão. A ordem também decide quem leva o resto na divisão de tibares."
          : "A ordem do combate, ao vivo. Quem conduz é o mestre."}
      </p>

      {isMestre && (
        <div className="mb-6 flex flex-col gap-3">
          <form onSubmit={adicionar} noValidate className="flex flex-wrap gap-2">
            <input
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Nome (ex: Ogro, Capanga 2)"
              maxLength={60}
              aria-label="Nome na ordem de iniciativa"
              className={`${campo} min-w-0 flex-1`}
            />
            <input
              type="number"
              value={valor}
              onChange={(e) => setValor(e.target.value)}
              placeholder="d20"
              aria-label="Valor da iniciativa"
              className={`${campo} w-24`}
            />
            <button
              type="button"
              onClick={() => setValor(String(rollFormula("1d20").total))}
              className="rounded-lg border border-line px-3 py-2 text-sm text-inkSoft transition-colors hover:border-brand/40 hover:text-brand"
            >
              Rolar d20
            </button>
            <button
              type="submit"
              disabled={ocupado}
              className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              Adicionar
            </button>
          </form>

          <button
            type="button"
            onClick={() => setDetalharMonstro((v) => !v)}
            aria-expanded={detalharMonstro}
            className="self-start text-sm font-medium text-brand hover:underline"
          >
            {detalharMonstro
              ? "Adicionar sem detalhar (só nome e iniciativa)"
              : "Criar monstro com PV, PM, Defesa e Ataque"}
          </button>

          {detalharMonstro && (
            <div className="flex flex-wrap gap-2 rounded-lg border border-line bg-surface p-3">
              <input
                type="number"
                value={pvMax}
                onChange={(e) => setPvMax(e.target.value)}
                placeholder="PV"
                min={1}
                aria-label="PV do monstro"
                className={`${campo} w-20`}
              />
              <input
                type="number"
                value={pmMax}
                onChange={(e) => setPmMax(e.target.value)}
                placeholder="PM"
                min={0}
                aria-label="PM do monstro"
                className={`${campo} w-20`}
              />
              <input
                type="number"
                value={defesa}
                onChange={(e) => setDefesa(e.target.value)}
                placeholder="Defesa"
                min={0}
                aria-label="Defesa do monstro"
                className={`${campo} w-24`}
              />
              <input
                value={ataque}
                onChange={(e) => setAtaque(e.target.value)}
                placeholder="Ataque (ex: Garra +8, 1d6+4)"
                maxLength={120}
                aria-label="Ataque do monstro"
                className={`${campo} min-w-[12rem] flex-1`}
              />
              <p className="w-full text-xs text-inkSoft">
                Só PV é obrigatório aqui — preenche o resto com o que tiver do bestiário.
              </p>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              onClick={trazerJogadores}
              disabled={ocupado}
              className="rounded-lg border border-line px-3 py-1.5 text-sm text-inkSoft transition-colors hover:border-brand/40 hover:text-brand disabled:opacity-50"
            >
              Preencher quem faltou (d20 puro)
            </button>
            {entradas.length > 0 && (
              <BotaoConfirmar
                onConfirmar={() =>
                  acao(
                    () => limparIniciativa(id),
                    () => {
                      setEntradas([]);
                      setEstado(null);
                    }
                  )
                }
                pergunta="Encerrar o combate e limpar a ordem?"
                confirmar="Sim, encerrar"
                disabled={ocupado}
                className="rounded-lg border border-line px-3 py-1.5 text-sm text-inkSoft transition-colors hover:border-alert2/40 hover:text-alert2 disabled:opacity-50"
              >
                Encerrar combate
              </BotaoConfirmar>
            )}
          </div>
        </div>
      )}

      {/* Quem tem personagem rola o DELE: 1d20 + o modificador de Iniciativa
          da ficha, calculado no servidor pelo mesmo motor da ficha. Sem isto,
          a ordem ignorava treinamento, DES e itens — não era a iniciativa de
          ninguém. Vale pro mestre também, quando ele tem personagem na mesa. */}
      {souJogadorComFicha && (
        <div className="mb-6 flex flex-col gap-2 rounded-xl border border-line bg-surface p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-ink">
              {jaRolei
                ? "Você já está na ordem desta rodada de combate."
                : "Role a sua iniciativa — vale o bônus da sua ficha."}
            </p>
            <button
              onClick={() =>
                acao(
                  () => rolarMinhaIniciativa(id),
                  ({ entrada, rolagem }) => {
                    setEntradas((atuais) => [
                      ...atuais.filter((e) => e.id !== entrada.id && e.user_id !== meuUserId),
                      entrada,
                    ]);
                    setMinhaRolagem(
                      `d20 ${rolagem.dado} ${rolagem.bonus >= 0 ? "+" : ""}${rolagem.bonus} = ${rolagem.total}`
                    );
                  }
                )
              }
              disabled={ocupado}
              className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {jaRolei ? "Rolar de novo" : "Rolar minha iniciativa"}
            </button>
          </div>
          {minhaRolagem && (
            <p className="text-sm text-inkSoft" aria-live="polite">
              Sua rolagem: <strong className="text-ink">{minhaRolagem}</strong>
            </p>
          )}
        </div>
      )}

      {erro && (
        <p className="mb-4 rounded-lg border border-alert2/30 bg-alert2/10 px-3 py-2 text-sm text-alert2">
          {erro}
        </p>
      )}

      {carregando ? (
        <p className="text-sm text-inkSoft">Carregando…</p>
      ) : erroAoCarregar ? (
        <div className="rounded-lg border border-line bg-surface2 p-3 text-sm text-inkSoft">
          <p>Não deu pra carregar a ordem de turno.</p>
          <button onClick={carregar} className="mt-2 font-medium text-brand hover:underline">
            Tentar de novo
          </button>
        </div>
      ) : (
        <IniciativaLista
          entradas={entradas}
          estado={estado}
          isMestre={isMestre}
          meuUserId={meuUserId}
          ocupado={ocupado}
          onPassarTurno={() => mover(proximoTurno)}
          onVoltarTurno={() => mover(turnoAnterior)}
          onRemover={(entrada) =>
            acao(
              () => removeEntradaDeIniciativa(entrada.id),
              () => setEntradas((atuais) => atuais.filter((x) => x.id !== entrada.id))
            )
          }
          onEditarValor={(entrada, novoValor) =>
            acao(
              () => updateEntradaDeIniciativa(entrada.id, { valor: novoValor }),
              () =>
                setEntradas((atuais) =>
                  atuais.map((x) => (x.id === entrada.id ? { ...x, valor: novoValor } : x))
                )
            )
          }
          onAjustarVitaisDoMonstro={(entrada, vitais) =>
            acao(
              () => updateEntradaDeIniciativa(entrada.id, vitais),
              () =>
                setEntradas((atuais) =>
                  atuais.map((x) => (x.id === entrada.id ? { ...x, ...vitais } : x))
                )
            )
          }
        />
      )}
    </main>
  );
}
