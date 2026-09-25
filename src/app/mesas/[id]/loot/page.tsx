"use client";

// Baú de espólios — fase 1 da spec de loot.
// Mestre e jogador usam a MESMA tela; a RLS decide o que cada um recebe (o
// jogador só enxerga baú liberado) e o `isMestre` decide o que aparece de
// controle. Fica sob o layout de /mesas/[id], então mexer no baú não derruba a
// presença de ninguém.

import { use, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useMesaSala } from "@/components/mesa/MesaSalaProvider";
import { BauCard, CatalogoDeItensDatalist } from "@/components/mesa/BauCard";
import {
  abrirDisputa,
  addLootItem,
  cancelarDisputa,
  createLootContainer,
  deleteLootContainer,
  dividirTibaresDoLoot,
  encerrarDisputa,
  listDisputes,
  listLootContainers,
  listLootItems,
  listEntradasDeIniciativa,
  listVotes,
  pegarItemDoLoot,
  removeLootItem,
  updateLootContainer,
  votarNaDisputa,
} from "@/lib/mesa/api";
import {
  BauSchema,
  bauVisivelPara,
  dividirTibares,
  mensagemDeErroDoLoot,
  type BauDeEspolios,
  type ItemDoBau,
  type JogadorDaDivisao,
} from "@/lib/mesa/loot";
import { comLimiteDeTempo } from "@/lib/utils/comLimiteDeTempo";
import { DisputaPanel } from "@/components/mesa/DisputaPanel";
import {
  mensagemDeErroDaDisputa,
  type Disputa,
  type EscolhaNeedGreed,
  type VotoDaDisputa,
} from "@/lib/mesa/needGreed";
import { TABELAS_DO_LOOT, useMesaAoVivo } from "@/hooks/useMesaAoVivo";
import { ordenarJogadoresPorIniciativa, type EntradaDeIniciativa } from "@/lib/mesa/iniciativa";
import { registrarFalha } from "@/lib/log";

const campo =
  "rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-inkSoft focus:border-brand/50 focus:outline-none focus:ring-2 focus:ring-brand/20 transition-colors";

export default function LootDaMesaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { mesaId, roster, meuUserId, isMestre } = useMesaSala();
  const pronta = mesaId === id;

  const [baus, setBaus] = useState<BauDeEspolios[]>([]);
  const [itens, setItens] = useState<ItemDoBau[]>([]);
  const [disputas, setDisputas] = useState<Disputa[]>([]);
  const [iniciativa, setIniciativa] = useState<EntradaDeIniciativa[]>([]);
  const [votos, setVotos] = useState<VotoDaDisputa[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erroAoCarregar, setErroAoCarregar] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [novoNome, setNovoNome] = useState("Espólios");
  const [novoTibares, setNovoTibares] = useState("0");

  const carregar = useCallback(() => {
    if (!pronta) return;
    setCarregando(true);
    setErroAoCarregar(false);
    comLimiteDeTempo(
      listLootContainers(id).then(async (lista) => {
        const ids = lista.map((b) => b.id);
        const [linhas, brigas, ordem] = await Promise.all([
          listLootItems(ids),
          listDisputes(ids),
          // A ordem de iniciativa decide quem leva o RESTO da divisão de
          // tibares (regra da spec) — a previsão da tela precisa dela pra não
          // apontar a pessoa errada.
          listEntradasDeIniciativa(id),
        ]);
        return { lista, linhas, brigas, ordem, votos: await listVotes(brigas.map((d) => d.id)) };
      }),
      10_000
    )
      .then(({ lista, linhas, brigas, ordem, votos: v }) => {
        setBaus(lista);
        setItens(linhas);
        setDisputas(brigas);
        setIniciativa(ordem);
        setVotos(v);
      })
      .catch((e) => {
        registrarFalha("mesa/loot: carregar", e);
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

  // Votação é coisa de tempo real: sem isto, o jogador só descobriria a disputa
  // (e o resultado) recarregando a página.
  useMesaAoVivo(pronta ? id : null, TABELAS_DO_LOOT, carregar, "loot");

  // Jogadores com personagem, na ordem de entrada na campanha — a mesma que o
  // banco usa pra decidir quem leva o resto da divisão (get_mesa_roster já
  // ordena por joined_at).
  // Ordem que decide quem leva o resto: iniciativa quando há combate rolando,
  // senão a ordem de entrada na campanha (que é como o roster já vem). Mesmo
  // critério do ORDER BY de dividir_tibares_do_loot.
  const jogadores = useMemo<JogadorDaDivisao[]>(() => {
    const daMesa = roster
      .filter((r) => r.role === "jogador" && r.character_id)
      .map((r) => ({
        userId: r.user_id,
        characterId: r.character_id!,
        nome: r.character_name ?? r.display_name,
      }));
    return ordenarJogadoresPorIniciativa(daMesa, iniciativa);
  }, [roster, iniciativa]);

  const temPersonagem = useMemo(
    () => roster.some((r) => r.user_id === meuUserId && !!r.character_id),
    [roster, meuUserId]
  );

  const nomeDeQuemPegou = useCallback(
    (item: ItemDoBau) => {
      if (!item.claimed_character_id) return null;
      const dono = roster.find((r) => r.character_id === item.claimed_character_id);
      return dono?.character_name ?? dono?.display_name ?? null;
    },
    [roster]
  );

  const disputaAberta = useCallback(
    (item: ItemDoBau) =>
      disputas.find((d) => d.item_id === item.id && d.status === "aberta") ?? null,
    [disputas]
  );

  const disputaDoItem = useCallback(
    (item: ItemDoBau) => disputas.find((d) => d.item_id === item.id) ?? null,
    [disputas]
  );

  const nomePorUsuario = useCallback(
    (userId: string) => {
      const linha = roster.find((r) => r.user_id === userId);
      return linha?.character_name ?? linha?.display_name ?? "Alguém";
    },
    [roster]
  );

  const itensDoBau = useCallback(
    (bauId: string) => itens.filter((i) => i.container_id === bauId),
    [itens]
  );

  const visiveis = useMemo(
    () => baus.filter((b) => bauVisivelPara(b, itensDoBau(b.id), isMestre)),
    [baus, itensDoBau, isMestre]
  );

  async function acao<T>(fn: () => Promise<T>, depois?: (r: T) => void) {
    setErro(null);
    setAviso(null);
    setOcupado(true);
    try {
      const r = await fn();
      depois?.(r);
    } catch (e) {
      setErro(mensagemDeErroDaDisputa(e) ?? mensagemDeErroDoLoot(e));
      carregar(); // o estado da tela pode ter ficado velho (item já pego, baú apagado)
    } finally {
      setOcupado(false);
    }
  }

  async function criarBau(e: React.FormEvent) {
    e.preventDefault();
    const parsed = BauSchema.safeParse({ nome: novoNome, tibares: Number(novoTibares) });
    if (!parsed.success) {
      return setErro("Nome de 1 a 80 caracteres e tibares inteiros (0 ou mais).");
    }
    await acao(
      () => createLootContainer(id, parsed.data.nome, parsed.data.tibares),
      (bau) => {
        setBaus((atuais) => [bau, ...atuais]);
        setNovoNome("Espólios");
        setNovoTibares("0");
      }
    );
  }

  return (
    <main className="mx-auto max-w-3xl p-8">
      <Link href={`/mesas/${id}`} className="text-sm font-medium text-brand hover:underline">
        ← Voltar pra sala
      </Link>
      <h1 className="mt-2 font-serif text-2xl font-bold text-ink">Espólios</h1>
      <p className="mb-6 mt-1 text-sm text-inkSoft">
        {isMestre
          ? "Monte o baú, libere quando quiser e deixe o grupo se servir. O que for pego vai direto pra mochila do personagem."
          : "O que o mestre liberar aparece aqui. Pegar um item o manda pra mochila do seu personagem."}
      </p>

      <CatalogoDeItensDatalist />

      {isMestre && (
        <form onSubmit={criarBau} noValidate className="mb-6 flex flex-wrap gap-2">
          <input
            value={novoNome}
            onChange={(e) => setNovoNome(e.target.value)}
            placeholder="Nome do baú"
            maxLength={80}
            aria-label="Nome do novo baú"
            className={`${campo} min-w-0 flex-1`}
          />
          <input
            type="number"
            min={0}
            value={novoTibares}
            onChange={(e) => setNovoTibares(e.target.value)}
            aria-label="Tibares do novo baú"
            className={`${campo} w-28`}
          />
          <button
            type="submit"
            disabled={ocupado}
            className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            Novo baú
          </button>
        </form>
      )}

      {erro && (
        <p className="mb-4 rounded-lg border border-alert2/30 bg-alert2/10 px-3 py-2 text-sm text-alert2">
          {erro}
        </p>
      )}
      {aviso && (
        <p className="mb-4 rounded-lg border border-ok/30 bg-ok/10 px-3 py-2 text-sm text-ok" aria-live="polite">
          {aviso}
        </p>
      )}

      {carregando ? (
        <p className="text-sm text-inkSoft">Carregando…</p>
      ) : erroAoCarregar ? (
        <div className="rounded-lg border border-line bg-surface2 p-3 text-sm text-inkSoft">
          <p>Não deu pra carregar os espólios.</p>
          <button onClick={carregar} className="mt-2 font-medium text-brand hover:underline">
            Tentar de novo
          </button>
        </div>
      ) : visiveis.length === 0 ? (
        <p className="rounded-lg border border-dashed border-line p-4 text-sm text-inkSoft">
          {isMestre
            ? "Nenhum baú ainda. Crie um quando o grupo limpar o covil."
            : "O mestre ainda não liberou nenhum espólio."}
        </p>
      ) : (
        <div className="flex flex-col gap-4">
          {visiveis.map((bau) => (
            <BauCard
              key={bau.id}
              bau={bau}
              itens={itensDoBau(bau.id)}
              isMestre={isMestre}
              jogadores={jogadores}
              temPersonagem={temPersonagem}
              meuUserId={meuUserId}
              nomeDeQuemPegou={nomeDeQuemPegou}
              ocupado={ocupado}
              emDisputa={(item) => disputaAberta(item) !== null}
              onDisputar={(item) =>
                acao(() => abrirDisputa(item.id), (nova) => setDisputas((ds) => [nova, ...ds]))
              }
              painelDeDisputa={(item) => {
                const disputa = disputaDoItem(item);
                if (!disputa) return null;
                return (
                  <DisputaPanel
                    disputa={disputa}
                    votos={votos.filter((v) => v.dispute_id === disputa.id)}
                    elegiveis={jogadores.map((j) => ({ userId: j.userId, nome: j.nome }))}
                    meuUserId={meuUserId}
                    isMestre={isMestre}
                    nomePorUsuario={nomePorUsuario}
                    ocupado={ocupado}
                    onVotar={(escolha: EscolhaNeedGreed) =>
                      acao(
                        () => votarNaDisputa(disputa.id, escolha),
                        (voto) => setVotos((vs) => [...vs.filter((v) => v.id !== voto.id), voto])
                      )
                    }
                    onEncerrar={() =>
                      acao(
                        () => encerrarDisputa(disputa.id),
                        () => carregar()
                      )
                    }
                    onCancelar={() =>
                      acao(
                        () => cancelarDisputa(disputa.id),
                        () => setDisputas((ds) => ds.filter((d) => d.id !== disputa.id))
                      )
                    }
                  />
                );
              }}
              onPegar={(item) =>
                acao(
                  () => pegarItemDoLoot(item.id),
                  (atualizado) => {
                    setItens((atuais) => atuais.map((i) => (i.id === atualizado.id ? atualizado : i)));
                    setAviso(`${item.item_nome} foi pra sua mochila.`);
                  }
                )
              }
              onLiberar={(liberado) =>
                acao(
                  () => updateLootContainer(bau.id, { visible_to_players: liberado }),
                  () =>
                    setBaus((atuais) =>
                      atuais.map((b) => (b.id === bau.id ? { ...b, visible_to_players: liberado } : b))
                    )
                )
              }
              onSalvarTibares={(valor) =>
                acao(
                  () => updateLootContainer(bau.id, { tibares: valor }),
                  () => setBaus((atuais) => atuais.map((b) => (b.id === bau.id ? { ...b, tibares: valor } : b)))
                )
              }
              onSalvarLimite={(limite) =>
                acao(
                  () => updateLootContainer(bau.id, { limite_por_jogador: limite }),
                  () =>
                    setBaus((atuais) =>
                      atuais.map((b) => (b.id === bau.id ? { ...b, limite_por_jogador: limite } : b))
                    )
                )
              }
              onAdicionarItem={(nome, quantidade) =>
                acao(
                  () => addLootItem(bau.id, nome, quantidade),
                  (novo) => setItens((atuais) => [...atuais, novo])
                )
              }
              onRemoverItem={(item) =>
                acao(
                  () => removeLootItem(item.id),
                  () => setItens((atuais) => atuais.filter((i) => i.id !== item.id))
                )
              }
              onDividirTibares={() => {
                const previsto = dividirTibares(bau.tibares, jogadores);
                const comResto = previsto.find((q) => q.levouResto);
                return acao(
                  () => dividirTibaresDoLoot(bau.id),
                  () => {
                    setBaus((atuais) => atuais.map((b) => (b.id === bau.id ? { ...b, tibares: 0 } : b)));
                    setAviso(
                      comResto
                        ? `Tibares divididos. ${comResto.nome} levou T$ ${comResto.valor} — o resto da divisão.`
                        : "Tibares divididos em partes iguais."
                    );
                  }
                );
              }}
              onApagar={() =>
                acao(
                  () => deleteLootContainer(bau.id),
                  () => {
                    setBaus((atuais) => atuais.filter((b) => b.id !== bau.id));
                    setItens((atuais) => atuais.filter((i) => i.container_id !== bau.id));
                  }
                )
              }
            />
          ))}
        </div>
      )}
    </main>
  );
}
