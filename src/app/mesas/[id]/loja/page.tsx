"use client";

// Lojas da mesa — o mestre abre quando o grupo chega na cidade.
//
// Mestre e jogador usam a MESMA tela, como no baú: a RLS decide o que cada um
// recebe (loja fechada não chega ao jogador) e `isMestre` decide os controles.
// Fica sob o layout de /mesas/[id], então negociar não derruba a presença.

import { use, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useMesaSala } from "@/components/mesa/MesaSalaProvider";
import { CatalogoDeItensDatalist } from "@/components/mesa/BauCard";
import { LojaCard } from "@/components/mesa/LojaCard";
import { VenderPanel } from "@/components/mesa/VenderPanel";
import {
  addItemNaLoja,
  comprarNaLoja,
  createLoja,
  deleteLoja,
  getMinhaMochila,
  listItensDasLojas,
  listLojas,
  removeItemDaLoja,
  updateItemDaLoja,
  updateLoja,
  venderNaLoja,
} from "@/lib/mesa/api";
import {
  erroDaLoja,
  formatarPreco,
  TAXA_RECOMPRA_PADRAO,
  type ItemDaLoja,
  type ItemVendavel,
  type Loja,
} from "@/lib/mesa/loja";
import { comLimiteDeTempo } from "@/lib/utils/comLimiteDeTempo";
import { TABELAS_DA_LOJA, useMesaAoVivo } from "@/hooks/useMesaAoVivo";
import { registrarFalha } from "@/lib/log";

const campo =
  "rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-inkSoft focus:border-brand/50 focus:outline-none focus:ring-2 focus:ring-brand/20 transition-colors";

export default function LojasDaMesaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { mesaId, roster, meuUserId, isMestre } = useMesaSala();
  const pronta = mesaId === id;

  const [lojas, setLojas] = useState<Loja[]>([]);
  const [itens, setItens] = useState<ItemDaLoja[]>([]);
  const [mochila, setMochila] = useState<{ tibares: number; itens: ItemVendavel[] }>({
    tibares: 0,
    itens: [],
  });
  const [carregando, setCarregando] = useState(true);
  const [erroAoCarregar, setErroAoCarregar] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [novoNome, setNovoNome] = useState("Loja");
  const [novaDescricao, setNovaDescricao] = useState("");

  const meuPersonagem = useMemo(
    () => roster.find((r) => r.user_id === meuUserId)?.character_id ?? null,
    [roster, meuUserId]
  );

  const carregar = useCallback(() => {
    if (!pronta) return;
    setCarregando(true);
    setErroAoCarregar(false);
    comLimiteDeTempo(
      listLojas(id).then(async (lista) => ({
        lista,
        linhas: await listItensDasLojas(lista.map((l) => l.id)),
        // A carteira e a mochila vêm da própria ficha: é o que a aba de venda
        // mostra e o que decide se o botão de comprar acende.
        mochila: meuPersonagem
          ? await getMinhaMochila(meuPersonagem)
          : { tibares: 0, itens: [] as ItemVendavel[] },
      })),
      10_000
    )
      .then(({ lista, linhas, mochila: m }) => {
        setLojas(lista);
        setItens(linhas);
        setMochila(m);
      })
      .catch((e) => {
        registrarFalha("mesa/loja: carregar", e);
        setErroAoCarregar(true);
      })
      .finally(() => setCarregando(false));
  }, [id, pronta, meuPersonagem]);

  // Busca ao montar (e de novo quando `carregar` muda — outra mesa). O lint
  // acusa porque carregar() liga o "carregando" de forma síncrona; é fetch em
  // efeito, que a regra não distingue de estado derivado (triagem da
  // auditoria, item 4.9).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    carregar();
  }, [carregar]);

  // Sem isto, o jogador que comprou a última poção e o que ficou olhando a
  // prateleira veriam estoques diferentes até recarregar a página.
  useMesaAoVivo(pronta ? id : null, TABELAS_DA_LOJA, carregar, "loja");

  async function agir(acao: () => Promise<void>) {
    setErro(null);
    setAviso(null);
    setOcupado(true);
    try {
      await acao();
      carregar();
    } catch (e) {
      setErro(erroDaLoja(String((e as Error).message)));
    } finally {
      setOcupado(false);
    }
  }

  async function abrirLoja(e: React.FormEvent) {
    e.preventDefault();
    const nome = novoNome.trim();
    if (nome.length < 1 || nome.length > 80) return setErro("Nome da loja: 1 a 80 caracteres.");
    await agir(async () => {
      await createLoja(id, {
        nome,
        descricao: novaDescricao.trim(),
        taxa_recompra: TAXA_RECOMPRA_PADRAO,
      });
      setNovoNome("Loja");
      setNovaDescricao("");
    });
  }

  if (!pronta) {
    return (
      <main className="mx-auto max-w-2xl p-8">
        <p className="text-sm text-inkSoft">Carregando…</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-2xl p-8">
      <Link href={`/mesas/${id}`} className="text-sm font-medium text-brand hover:underline">
        ← Voltar pra sala
      </Link>
      <h1 className="mb-1 mt-2 font-serif text-2xl font-bold text-ink">Lojas</h1>
      <p className="mb-6 text-sm text-inkSoft">
        {isMestre
          ? "Monte a prateleira com a loja fechada e abra quando o grupo chegar na cidade."
          : `Você tem ${formatarPreco(mochila.tibares * 100)}. Comprar e vender mexe direto na sua ficha.`}
      </p>

      {erro && (
        <p className="mb-3 rounded-lg border border-alert2/30 bg-alert2/10 px-3 py-2 text-sm text-alert2">
          {erro}
        </p>
      )}
      {aviso && !erro && (
        <p className="mb-3 rounded-lg border border-ok/30 bg-ok/10 px-3 py-2 text-sm text-ok">
          {aviso}
        </p>
      )}

      {erroAoCarregar && (
        <p className="mb-3 rounded-lg border border-alert2/30 bg-alert2/10 px-3 py-2 text-sm text-alert2">
          Não deu pra carregar as lojas.{" "}
          <button onClick={carregar} className="underline hover:text-ink">
            Tentar de novo
          </button>
        </p>
      )}

      {carregando && lojas.length === 0 && !erroAoCarregar && (
        <p className="text-sm text-inkSoft">Carregando…</p>
      )}

      {!carregando && !erroAoCarregar && lojas.length === 0 && (
        <p className="rounded-lg border border-dashed border-line p-4 text-sm text-inkSoft">
          {isMestre
            ? "Nenhuma loja ainda. Crie uma abaixo — ela nasce fechada."
            : "Nenhuma loja aberta por aqui."}
        </p>
      )}

      <div className="flex flex-col gap-4">
        {lojas.map((loja) => (
          <div key={loja.id} className="flex flex-col gap-3">
            <LojaCard
              loja={loja}
              itens={itens.filter((i) => i.shop_id === loja.id)}
              isMestre={isMestre}
              temPersonagem={!!meuPersonagem}
              tibaresDoJogador={mochila.tibares}
              ocupado={ocupado}
              onComprar={(item, qtd) =>
                agir(async () => {
                  await comprarNaLoja(item.id, qtd);
                  setAviso(`Comprou ${qtd > 1 ? `${qtd}× ` : ""}${item.item_nome}.`);
                })
              }
              onAbrir={isMestre ? (aberta) => agir(() => updateLoja(loja.id, { aberta })) : undefined}
              onAdicionarItem={
                isMestre
                  ? (nome, preco, estoque) =>
                      agir(async () => {
                        await addItemNaLoja(loja.id, nome, preco, estoque);
                      })
                  : undefined
              }
              onEditarItem={isMestre ? (item, campos) => agir(() => updateItemDaLoja(item.id, campos)) : undefined}
              onRemoverItem={isMestre ? (item) => agir(() => removeItemDaLoja(item.id)) : undefined}
              onSalvarTaxa={
                isMestre ? (taxa) => agir(() => updateLoja(loja.id, { taxa_recompra: taxa })) : undefined
              }
              onApagar={isMestre ? () => agir(() => deleteLoja(loja.id)) : undefined}
            />

            {/* Vender é do jogador: o mestre não tem ficha nesta mesa. */}
            {!isMestre && meuPersonagem && loja.aberta && (
              <VenderPanel
                loja={loja}
                itens={mochila.itens}
                tibares={mochila.tibares}
                ocupado={ocupado}
                onVender={(item) =>
                  agir(async () => {
                    const venda = await venderNaLoja(loja.id, item.instanceId);
                    setAviso(
                      `Vendeu ${venda.item_nome} por ${formatarPreco(venda.valor * 100)}. ` +
                        `Agora você tem ${formatarPreco(venda.saldo * 100)}.`
                    );
                  })
                }
              />
            )}
          </div>
        ))}
      </div>

      {isMestre && (
        <form onSubmit={abrirLoja} noValidate className="mt-8 flex flex-col gap-2 border-t border-line pt-6">
          <h2 className="font-semibold text-ink">Nova loja</h2>
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={novoNome}
              onChange={(e) => setNovoNome(e.target.value)}
              placeholder="Nome (ex: Ferreiro de Valkaria)"
              maxLength={80}
              className={`${campo} min-w-0 flex-1`}
            />
            <button
              type="submit"
              disabled={ocupado}
              className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              Criar
            </button>
          </div>
          <input
            value={novaDescricao}
            onChange={(e) => setNovaDescricao(e.target.value)}
            placeholder="Descrição (opcional)"
            maxLength={500}
            className={campo}
          />
        </form>
      )}

      <CatalogoDeItensDatalist />
    </main>
  );
}
