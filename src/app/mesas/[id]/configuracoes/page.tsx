"use client";

// Configurações da mesa — ferramenta de mestre, fase 1.
// Fica sob o layout de /mesas/[id], então mexer aqui não derruba a presença de
// quem está na sessão.

import { use, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMesaSala } from "@/components/mesa/MesaSalaProvider";
import { SoMestre } from "@/components/mesa/SoMestre";
import { renameMesa, saveMesaConfig, setMesaStatus, transferirMestre } from "@/lib/mesa/api";
import { BotaoConfirmar } from "@/components/ui/BotaoConfirmar";
import { candidatosAMestre, nomeNaMesa } from "@/lib/mesa/papel";
import { CreateMesaSchema } from "@/lib/mesa/schemas";
import { CORE_BOOK } from "@/lib/constants/books";
import { LIVROS_CONHECIDOS } from "@/lib/mesa/catalogo";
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
  const { mesaId, mesa, roster, isMestre, config, recarregar } = useMesaSala();
  const router = useRouter();
  const pronta = mesaId === id;

  const [nome, setNome] = useState(mesa.nome ?? "");
  const [ausenteMin, setAusenteMin] = useState(String(config.ausenteAposMinutos));
  const [comTimer, setComTimer] = useState(config.needGreedTimeoutSeconds !== null);
  const [timerSeg, setTimerSeg] = useState(String(config.needGreedTimeoutSeconds ?? 30));
  // Dois estados pro catálogo porque `null` (sem restrição) e lista são coisas
  // diferentes: desmarcar "restringir" tem que voltar pro null, não pra uma
  // lista com tudo marcado — mesa sem restrição segue valendo livro novo que
  // apareça depois.
  const [restringeLivros, setRestringeLivros] = useState(config.livrosPermitidos !== null);
  const [livros, setLivros] = useState<string[]>(config.livrosPermitidos ?? [...LIVROS_CONHECIDOS]);
  const [erro, setErro] = useState<string | null>(null);
  const [transferindo, setTransferindo] = useState(false);
  const [salvo, setSalvo] = useState(false);
  const [salvando, setSalvando] = useState(false);

  // O formulário espelha o banco sempre que o que VEIO do banco muda: na
  // primeira carga (a sala começa com CONFIG_PADRAO e troca quando a leitura
  // chega) e depois de salvar (recarregar()). A regra, explícita: mudança na
  // ORIGEM reescreve o formulário; digitação não mexe na origem. Se um dia a
  // origem passar a mudar sozinha (realtime), isto pisaria no que o mestre
  // digita — e é aqui que se decide o que fazer.
  //
  // Ajuste durante o render, não em efeito: o efeito pintava um frame com o
  // formulário velho antes de reescrever.
  const origem = JSON.stringify([
    mesa.nome,
    config.ausenteAposMinutos,
    config.needGreedTimeoutSeconds,
    config.livrosPermitidos,
  ]);
  const [origemVista, setOrigemVista] = useState(origem);
  if (origem !== origemVista) {
    setOrigemVista(origem);
    setNome(mesa.nome ?? "");
    setAusenteMin(String(config.ausenteAposMinutos));
    setComTimer(config.needGreedTimeoutSeconds !== null);
    setTimerSeg(String(config.needGreedTimeoutSeconds ?? 30));
    setRestringeLivros(config.livrosPermitidos !== null);
    if (config.livrosPermitidos !== null) setLivros(config.livrosPermitidos);
  }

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
      // O Livro Básico entra sempre: é o núcleo do sistema, não um suplemento.
      livrosPermitidos: restringeLivros ? [...new Set([CORE_BOOK, ...livros])] : null,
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

  async function passarOCargo(novoMestreUserId: string, nome: string) {
    setErro(null);
    setTransferindo(true);
    try {
      await transferirMestre(id, novoMestreUserId);
      // Daqui em diante quem manda é outro: volta pra sala, que já vai
      // perguntar com qual personagem este ex-mestre vai jogar.
      recarregar();
      router.push(`/mesas/${id}`);
    } catch (e) {
      const bruto = (e as Error).message;
      setErro(
        bruto.includes("novo_mestre_nao_e_membro")
          ? `${nome} não está mais nesta mesa.`
          : bruto.includes("not_the_mestre")
            ? "Só o mestre atual transfere o cargo."
            : bruto
      );
    } finally {
      setTransferindo(false);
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

        <section className="flex flex-col gap-1.5">
          <span className="text-xs font-medium uppercase tracking-wide text-inkSoft">
            Livros desta campanha
          </span>
          <label className="flex items-center gap-2 text-sm text-ink">
            <input
              type="checkbox"
              checked={restringeLivros}
              onChange={(e) => setRestringeLivros(e.target.checked)}
              className="h-4 w-4"
            />
            Limitar o conteúdo a livros escolhidos
          </label>

          {restringeLivros && (
            <ul className="mt-1 flex flex-col gap-1.5">
              {LIVROS_CONHECIDOS.map((livro) => {
                const fixo = livro === CORE_BOOK;
                return (
                  <li key={livro}>
                    <label className="flex items-center gap-2 text-sm text-ink">
                      <input
                        type="checkbox"
                        checked={fixo || livros.includes(livro)}
                        disabled={fixo}
                        onChange={(e) =>
                          setLivros((atual) =>
                            e.target.checked
                              ? [...new Set([...atual, livro])]
                              : atual.filter((l) => l !== livro)
                          )
                        }
                        className="h-4 w-4"
                      />
                      {livro}
                      {fixo && <span className="text-xs text-inkSoft">(sempre vale)</span>}
                    </label>
                  </li>
                );
              })}
            </ul>
          )}

          <p className="text-xs text-inkSoft">
            {restringeLivros
              ? "Quem criar personagem pela sala só vê raças e classes destes livros. Fichas que já existem não mudam."
              : "Sem limite: cada jogador usa o que tem. Marcar acima fecha a campanha nos livros que você escolher."}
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
          Quem receber passa a conduzir a mesa: ferramentas do mestre, baús, iniciativa e
          configurações. Você vira jogador comum e escolhe um personagem pra jogar (ou entra como
          espectador). O conteúdo da campanha fica — só as suas notas de sessão continuam
          privadas suas.
        </p>

        {candidatosAMestre(roster).length === 0 ? (
          <p className="mt-3 rounded-lg border border-dashed border-line p-3 text-sm text-inkSoft">
            Ninguém mais na mesa pra receber o cargo.
          </p>
        ) : (
          <ul className="mt-3 flex flex-col gap-1.5">
            {candidatosAMestre(roster).map((candidato) => (
              <li
                key={candidato.user_id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-surface px-3 py-2"
              >
                <span className="min-w-0">
                  <span className="font-medium text-ink">{nomeNaMesa(candidato)}</span>
                  <span className="ml-1.5 text-sm text-inkSoft">
                    {candidato.character_name ? candidato.display_name : "sem personagem"}
                  </span>
                </span>
                <BotaoConfirmar
                  onConfirmar={() => passarOCargo(candidato.user_id, nomeNaMesa(candidato))}
                  pergunta={`Passar o cargo pra ${nomeNaMesa(candidato)}? Você vira jogador.`}
                  confirmar="Sim, transferir"
                  disabled={transferindo}
                  className="rounded-lg border border-line px-3 py-1.5 text-sm text-inkSoft transition-colors hover:border-brand/40 hover:text-brand disabled:opacity-50"
                >
                  Passar o cargo
                </BotaoConfirmar>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-2 text-xs text-inkSoft">
          A transferência é imediata e não precisa de aceite — mas é reversível: quem recebeu pode
          devolver por esta mesma tela.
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
