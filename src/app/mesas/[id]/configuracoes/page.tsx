"use client";

// Configurações da mesa — ferramenta de mestre, fase 1.
// Fica sob o layout de /mesas/[id], então mexer aqui não derruba a presença de
// quem está na sessão.

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMesaSala } from "@/components/mesa/MesaSalaProvider";
import { SoMestre } from "@/components/mesa/SoMestre";
import { renameMesa, saveMesaConfig, setMesaStatus } from "@/lib/mesa/api";
import { CreateMesaSchema } from "@/lib/mesa/schemas";
import {
  AUSENTE_MINUTOS_MAX,
  AUSENTE_MINUTOS_MIN,
  NEED_GREED_SEGUNDOS_MAX,
  NEED_GREED_SEGUNDOS_MIN,
  validarConfig,
} from "@/lib/mesa/settings";

const campo =
  "w-full rounded-lg border border-line bg-canvas px-3 py-2.5 text-sm text-ink placeholder:text-inkSoft focus:border-brand/50 focus:outline-none focus:ring-2 focus:ring-brand/20 transition-colors";

export default function ConfiguracoesDaMesaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { mesaId, mesa, isMestre, config, recarregar } = useMesaSala();
  const router = useRouter();
  const pronta = mesaId === id;

  const [nome, setNome] = useState("");
  const [ausenteMin, setAusenteMin] = useState(String(config.ausenteAposMinutos));
  const [comTimer, setComTimer] = useState(config.needGreedTimeoutSeconds !== null);
  const [timerSeg, setTimerSeg] = useState(String(config.needGreedTimeoutSeconds ?? 30));
  const [erro, setErro] = useState<string | null>(null);
  const [salvo, setSalvo] = useState(false);
  const [salvando, setSalvando] = useState(false);

  // Espelha o que veio do banco quando (e se) chegar — sem pisar no que o
  // mestre já estiver digitando não é problema aqui: a tela só recarrega
  // depois de salvar.
  useEffect(() => {
    setNome(mesa.nome ?? "");
  }, [mesa.nome]);
  useEffect(() => {
    setAusenteMin(String(config.ausenteAposMinutos));
    setComTimer(config.needGreedTimeoutSeconds !== null);
    setTimerSeg(String(config.needGreedTimeoutSeconds ?? 30));
  }, [config.ausenteAposMinutos, config.needGreedTimeoutSeconds]);

  if (!pronta || !isMestre) return <SoMestre mesaId={id} pronta={pronta} />;

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    setSalvo(false);

    const nomeOk = CreateMesaSchema.safeParse({ name: nome });
    if (!nomeOk.success) return setErro("Nome da mesa: 1 a 80 caracteres.");

    const configOk = validarConfig({
      ausenteAposMinutos: Number(ausenteMin),
      needGreedTimeoutSeconds: comTimer ? Number(timerSeg) : null,
    });
    if (!configOk) {
      return setErro(
        `Valores fora da faixa: ausente entre ${AUSENTE_MINUTOS_MIN} e ${AUSENTE_MINUTOS_MAX} min; ` +
          `timer entre ${NEED_GREED_SEGUNDOS_MIN} e ${NEED_GREED_SEGUNDOS_MAX} s.`
      );
    }

    setSalvando(true);
    try {
      if (nomeOk.data.name !== mesa.nome) await renameMesa(id, nomeOk.data.name);
      await saveMesaConfig(id, configOk);
      setSalvo(true);
      recarregar();
    } catch (err) {
      setErro((err as Error).message);
    } finally {
      setSalvando(false);
    }
  }

  async function alternarArquivo() {
    const proximo = mesa.status === "archived" ? "active" : "archived";
    setErro(null);
    try {
      await setMesaStatus(id, proximo);
      recarregar();
    } catch (err) {
      setErro((err as Error).message);
    }
  }

  return (
    <main className="mx-auto max-w-2xl p-8">
      <Link href={`/mesas/${id}`} className="text-sm font-medium text-brand hover:underline">
        ← Voltar pra sala
      </Link>
      <h1 className="mb-6 mt-2 font-serif text-2xl font-bold text-ink">Configurações da mesa</h1>

      {/* noValidate: com a validação nativa ligada, o browser barra o submit
          antes do nosso `validarConfig` rodar e mostra a mensagem DELE, em
          inglês e sem dizer a faixa dos dois campos. min/max seguem no input
          só pelas setinhas do spinner. */}
      <form onSubmit={salvar} noValidate className="flex flex-col gap-6">
        <section className="flex flex-col gap-1.5">
          <label htmlFor="nome" className="text-xs font-medium uppercase tracking-wide text-inkSoft">
            Nome da campanha
          </label>
          <input
            id="nome"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            maxLength={80}
            className={campo}
          />
        </section>

        <section className="flex flex-col gap-1.5">
          <label htmlFor="ausente" className="text-xs font-medium uppercase tracking-wide text-inkSoft">
            Marcar como ausente após
          </label>
          <div className="flex items-center gap-2">
            <input
              id="ausente"
              type="number"
              min={AUSENTE_MINUTOS_MIN}
              max={AUSENTE_MINUTOS_MAX}
              value={ausenteMin}
              onChange={(e) => setAusenteMin(e.target.value)}
              className={`${campo} w-24`}
            />
            <span className="text-sm text-inkSoft">minutos sem interação</span>
          </div>
          <p className="text-xs text-inkSoft">
            Vale pra todo mundo da mesa. Quem fecha a aba ou cai da internet aparece off-line na hora,
            independentemente disto.
          </p>
        </section>

        <section className="flex flex-col gap-1.5">
          <span className="text-xs font-medium uppercase tracking-wide text-inkSoft">
            Votação de espólios (need/greed)
          </span>
          <label className="flex items-center gap-2 text-sm text-ink">
            <input
              type="checkbox"
              checked={comTimer}
              onChange={(e) => setComTimer(e.target.checked)}
              className="h-4 w-4"
            />
            Encerrar a votação por tempo
          </label>
          {comTimer && (
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={NEED_GREED_SEGUNDOS_MIN}
                max={NEED_GREED_SEGUNDOS_MAX}
                value={timerSeg}
                onChange={(e) => setTimerSeg(e.target.value)}
                aria-label="Segundos de votação"
                className={`${campo} w-24`}
              />
              <span className="text-sm text-inkSoft">segundos</span>
            </div>
          )}
          <p className="text-xs text-inkSoft">
            Sem timer, a votação fecha quando todos votam (ou quando você encerra na mão).
            Esta regra fica guardada desde já, mas só entra em jogo quando o baú de espólios existir.
          </p>
        </section>

        {erro && (
          <p className="rounded-lg border border-alert2/30 bg-alert2/10 px-3 py-2 text-sm text-alert2">
            {erro}
          </p>
        )}
        {salvo && !erro && <p className="text-sm text-ok">Configurações salvas.</p>}

        <button
          type="submit"
          disabled={salvando}
          className="self-start rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {salvando ? "Salvando…" : "Salvar configurações"}
        </button>
      </form>

      <section className="mt-10 border-t border-line pt-6">
        <h2 className="font-semibold text-ink">Status da campanha</h2>
        <p className="mt-1 text-sm text-inkSoft">
          {mesa.status === "archived"
            ? "Esta mesa está arquivada: ninguém novo entra pelo código de convite."
            : "Arquivar fecha a mesa pra novas entradas. Dá pra reabrir depois."}
        </p>
        <button
          onClick={alternarArquivo}
          className="mt-3 rounded-lg border border-line bg-canvas px-3 py-1.5 text-sm text-inkSoft transition-colors hover:border-brand/40 hover:text-brand"
        >
          {mesa.status === "archived" ? "Reabrir mesa" : "Arquivar mesa"}
        </button>
      </section>

      <section className="mt-10 border-t border-line pt-6">
        <h2 className="font-semibold text-ink">Transferir o cargo de mestre</h2>
        <p className="mt-1 text-sm text-inkSoft">
          Ainda não implementado. Envolve escolher um jogador, decidir se ele precisa aceitar e dar
          ao mestre antigo uma tela pra escolher com qual personagem vai jogar.
        </p>
      </section>

      <button
        onClick={() => router.push(`/mesas/${id}`)}
        className="mt-10 text-sm font-medium text-brand hover:underline"
      >
        ← Voltar pra sala
      </button>
    </main>
  );
}
