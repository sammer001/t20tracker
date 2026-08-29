"use client";

// Uma loja da mesa. Apresentacional, como o BauCard: recebe tudo por prop e
// devolve as ações por callback — é o que deixa o playground de /dev montar
// os estados (fechada, aberta, sem estoque, sem dinheiro) sem Supabase.
//
// Mestre e jogador veem o MESMO card: a RLS decide quem enxerga a loja e
// `isMestre` decide o que aparece de controle.

import { useState } from "react";
import { DoorClosed, DoorOpen, Trash2 } from "lucide-react";
import { CREATION_ITEMS } from "@/lib/constants/items";
import { itemExisteNoCatalogo } from "@/lib/mesa/catalogoItens";
import { BotaoConfirmar } from "@/components/ui/BotaoConfirmar";
import {
  custoTotal,
  formatarPreco,
  motivoDeNaoComprar,
  precoEmCentavos,
  textoDoEstoque,
  TAXA_RECOMPRA_MAX,
  TAXA_RECOMPRA_MIN,
  type ItemDaLoja,
  type Loja,
} from "@/lib/mesa/loja";

const campo =
  "rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-inkSoft focus:border-brand/50 focus:outline-none focus:ring-2 focus:ring-brand/20 transition-colors";

const RECUSA: Record<string, string> = {
  fechada: "Loja fechada",
  sem_estoque: "Sem estoque",
  sem_dinheiro: "Tibares insuficientes",
};

export function LojaCard({
  loja,
  itens,
  isMestre,
  temPersonagem,
  tibaresDoJogador,
  ocupado = false,
  onComprar,
  onAbrir,
  onAdicionarItem,
  onEditarItem,
  onRemoverItem,
  onSalvarTaxa,
  onApagar,
}: {
  loja: Loja;
  itens: ItemDaLoja[];
  isMestre: boolean;
  temPersonagem: boolean;
  tibaresDoJogador: number;
  ocupado?: boolean;
  onComprar: (item: ItemDaLoja, quantidade: number) => void;
  onAbrir?: (aberta: boolean) => void;
  onAdicionarItem?: (nome: string, precoCentavos: number, estoque: number | null) => void;
  onEditarItem?: (item: ItemDaLoja, campos: { preco_centavos?: number; estoque?: number | null }) => void;
  onRemoverItem?: (item: ItemDaLoja) => void;
  onSalvarTaxa?: (taxa: number) => void;
  onApagar?: () => void;
}) {
  const [novoItem, setNovoItem] = useState("");
  const [novoPreco, setNovoPreco] = useState("");
  const [novoEstoque, setNovoEstoque] = useState("");
  const [erroItem, setErroItem] = useState<string | null>(null);
  const [taxa, setTaxa] = useState(String(loja.taxa_recompra));
  const [quantidades, setQuantidades] = useState<Record<string, string>>({});

  const taxaMudou = Number(taxa) !== loja.taxa_recompra && taxa.trim() !== "";

  function qtdDe(item: ItemDaLoja) {
    const bruto = Number(quantidades[item.id] ?? "1");
    return Number.isInteger(bruto) && bruto >= 1 && bruto <= 999 ? bruto : 1;
  }

  // O preço nasce do catálogo e fica editável: o mestre cobra o que quiser na
  // cidade sitiada sem que ninguém mexa no livro.
  function aoEscolherItem(nome: string) {
    setNovoItem(nome);
    const catalogo = precoEmCentavos(CREATION_ITEMS[nome.trim()]?.price);
    if (catalogo !== null) setNovoPreco(String(catalogo / 100));
  }

  function adicionar(e: React.FormEvent) {
    e.preventDefault();
    setErroItem(null);
    const nome = novoItem.trim();
    if (!itemExisteNoCatalogo(nome)) {
      return setErroItem("Item não encontrado no catálogo — escolha um da lista.");
    }
    if (itens.some((i) => i.item_nome === nome)) {
      return setErroItem("Este item já está na prateleira.");
    }
    const preco = Number(novoPreco.replace(",", "."));
    if (!Number.isFinite(preco) || preco < 0) return setErroItem("Preço inválido.");

    const estoqueBruto = novoEstoque.trim();
    const estoque = estoqueBruto === "" ? null : Number(estoqueBruto);
    if (estoque !== null && (!Number.isInteger(estoque) || estoque < 0)) {
      return setErroItem("Estoque: deixe vazio para ilimitado, ou um número inteiro.");
    }

    onAdicionarItem?.(nome, Math.round(preco * 100), estoque);
    setNovoItem("");
    setNovoPreco("");
    setNovoEstoque("");
  }

  return (
    <article className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-4">
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-semibold text-ink">{loja.nome}</h3>
          {loja.descricao && <p className="text-sm text-inkSoft">{loja.descricao}</p>}
          <p className="text-sm text-inkSoft">
            {itens.length === 0
              ? "prateleira vazia"
              : `${itens.length} ${itens.length === 1 ? "item" : "itens"} à venda`}
            {" · paga "}
            {loja.taxa_recompra}% do preço de catálogo
          </p>
        </div>
        {isMestre && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => onAbrir?.(!loja.aberta)}
              disabled={ocupado}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors disabled:opacity-50 ${
                loja.aberta
                  ? "border-ok/40 bg-ok/10 text-ok"
                  : "border-line text-inkSoft hover:border-brand/40 hover:text-brand"
              }`}
            >
              {loja.aberta ? (
                <>
                  <DoorOpen className="h-3.5 w-3.5" aria-hidden="true" /> Aberta
                </>
              ) : (
                <>
                  <DoorClosed className="h-3.5 w-3.5" aria-hidden="true" /> Fechada
                </>
              )}
            </button>
            {onApagar && (
              <BotaoConfirmar
                onConfirmar={onApagar}
                pergunta={`Apagar ${loja.nome}?`}
                confirmar="Sim, apagar"
                disabled={ocupado}
                className="inline-flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1 text-xs text-inkSoft transition-colors hover:border-alert2/40 hover:text-alert2 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Apagar
              </BotaoConfirmar>
            )}
          </div>
        )}
      </header>

      {!loja.aberta && (
        <p className="rounded-lg border border-dashed border-line px-3 py-2 text-sm text-inkSoft">
          {isMestre
            ? "Fechada: só você enxerga. Monte a prateleira e abra quando o grupo chegar na cidade."
            : "Esta loja está fechada no momento."}
        </p>
      )}

      {/* ─── Prateleira ─── */}
      {itens.length > 0 && (
        <ul className="flex flex-col gap-1.5">
          {itens.map((item) => {
            const qtd = qtdDe(item);
            const motivo = motivoDeNaoComprar(loja, item, qtd, tibaresDoJogador);
            const total = custoTotal(item.preco_centavos, qtd);
            return (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-canvas px-3 py-2"
              >
                <span className="min-w-0">
                  <span className="font-medium text-ink">{item.item_nome}</span>
                  <span className="ml-2 text-sm text-inkSoft">
                    {formatarPreco(item.preco_centavos)} · {textoDoEstoque(item.estoque)}
                  </span>
                </span>

                <span className="flex items-center gap-1.5">
                  {!isMestre && loja.aberta && (
                    <>
                      <input
                        type="number"
                        min={1}
                        max={999}
                        value={quantidades[item.id] ?? "1"}
                        onChange={(e) =>
                          setQuantidades((q) => ({ ...q, [item.id]: e.target.value }))
                        }
                        aria-label={`Quantidade de ${item.item_nome}`}
                        className={`${campo} w-16 px-2 py-1`}
                      />
                      <button
                        onClick={() => onComprar(item, qtd)}
                        disabled={ocupado || !!motivo || !temPersonagem}
                        title={motivo ? RECUSA[motivo] : undefined}
                        className="rounded-lg bg-brand px-3 py-1.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-40"
                      >
                        {motivo ? RECUSA[motivo] : `Comprar · ${formatarPreco(total * 100)}`}
                      </button>
                    </>
                  )}

                  {isMestre && onEditarItem && (
                    <>
                      <label className="flex items-center gap-1 text-xs text-inkSoft">
                        T$
                        <input
                          type="number"
                          min={0}
                          step="0.1"
                          defaultValue={item.preco_centavos / 100}
                          onBlur={(e) => {
                            const valor = Number(e.target.value.replace(",", "."));
                            if (!Number.isFinite(valor) || valor < 0) return;
                            const centavos = Math.round(valor * 100);
                            if (centavos !== item.preco_centavos) {
                              onEditarItem(item, { preco_centavos: centavos });
                            }
                          }}
                          aria-label={`Preço de ${item.item_nome}`}
                          className={`${campo} w-20 px-2 py-1`}
                        />
                      </label>
                      <label className="flex items-center gap-1 text-xs text-inkSoft">
                        estoque
                        <input
                          type="number"
                          min={0}
                          placeholder="∞"
                          defaultValue={item.estoque ?? ""}
                          onBlur={(e) => {
                            const bruto = e.target.value.trim();
                            const estoque = bruto === "" ? null : Number(bruto);
                            if (estoque !== null && (!Number.isInteger(estoque) || estoque < 0)) return;
                            if (estoque !== item.estoque) onEditarItem(item, { estoque });
                          }}
                          aria-label={`Estoque de ${item.item_nome}`}
                          className={`${campo} w-16 px-2 py-1`}
                        />
                      </label>
                      {onRemoverItem && (
                        <button
                          onClick={() => onRemoverItem(item)}
                          disabled={ocupado}
                          aria-label={`Tirar ${item.item_nome} da prateleira`}
                          className="rounded-lg border border-line p-1.5 text-inkSoft transition-colors hover:border-alert2/40 hover:text-alert2 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      )}

      {!isMestre && !temPersonagem && (
        <p className="text-xs text-inkSoft">
          Escolha um personagem na sala pra poder comprar.
        </p>
      )}

      {/* ─── Bancada do mestre ─── */}
      {isMestre && onAdicionarItem && (
        <form onSubmit={adicionar} noValidate className="flex flex-col gap-2 border-t border-line pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <input
              list="catalogo-de-itens"
              value={novoItem}
              onChange={(e) => aoEscolherItem(e.target.value)}
              placeholder="Item do catálogo"
              className={`${campo} min-w-0 flex-1`}
            />
            <input
              value={novoPreco}
              onChange={(e) => setNovoPreco(e.target.value)}
              placeholder="T$"
              aria-label="Preço"
              className={`${campo} w-24`}
            />
            <input
              value={novoEstoque}
              onChange={(e) => setNovoEstoque(e.target.value)}
              placeholder="∞"
              aria-label="Estoque (vazio = ilimitado)"
              className={`${campo} w-20`}
            />
            <button
              type="submit"
              disabled={ocupado}
              className="rounded-lg border border-line px-3 py-2 text-sm text-inkSoft transition-colors hover:border-brand/40 hover:text-brand disabled:opacity-50"
            >
              Estocar
            </button>
          </div>
          {erroItem && <p className="text-sm text-alert2">{erroItem}</p>}
          <p className="text-xs text-inkSoft">
            O preço vem do catálogo quando você escolhe o item — mude à vontade. Estoque vazio é
            ilimitado.
          </p>
        </form>
      )}

      {isMestre && onSalvarTaxa && (
        <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
          <label className="flex items-center gap-2 text-sm text-inkSoft">
            Paga
            <input
              type="number"
              min={TAXA_RECOMPRA_MIN}
              max={TAXA_RECOMPRA_MAX}
              value={taxa}
              onChange={(e) => setTaxa(e.target.value)}
              aria-label="Taxa de recompra"
              className={`${campo} w-20 px-2 py-1`}
            />
            % do preço de catálogo pelo que os jogadores venderem
          </label>
          {taxaMudou && (
            <button
              onClick={() => onSalvarTaxa(Number(taxa))}
              disabled={ocupado}
              className="rounded-lg border border-line px-3 py-1.5 text-sm text-inkSoft transition-colors hover:border-brand/40 hover:text-brand disabled:opacity-50"
            >
              Salvar
            </button>
          )}
        </div>
      )}
    </article>
  );
}
