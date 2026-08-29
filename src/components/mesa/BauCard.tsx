"use client";

// Um baú de espólios. Apresentacional: recebe tudo por prop e devolve as ações
// por callback — é o que deixa o playground de /dev montar todos os estados
// (fechado, liberado, vazio, item já pego) sem Supabase.
//
// O botão "Pegar" é o caminho principal, no mobile e no desktop. Drag-and-drop
// fica pra depois, como enfeite de desktop, exatamente como a spec pede.

import { useState } from "react";
import { Coins, Eye, EyeOff, Trash2 } from "lucide-react";
import {
  dividirTibares,
  ehBauDeEscolha,
  escolhasRestantes,
  explicarDivisao,
  itemExisteNoCatalogo,
  itensDisponiveis,
  liberadoMasVazio,
  itensJaPegos,
  resumoDoBau,
  textoDoLimite,
  type BauDeEspolios,
  type ItemDoBau,
  type JogadorDaDivisao,
} from "@/lib/mesa/loot";
import { CREATION_ITEMS } from "@/lib/constants/items";
import { BotaoConfirmar } from "@/components/ui/BotaoConfirmar";

const NOMES_DO_CATALOGO = Object.keys(CREATION_ITEMS).sort((a, b) => a.localeCompare(b, "pt-BR"));

const campo =
  "rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-inkSoft focus:border-brand/50 focus:outline-none focus:ring-2 focus:ring-brand/20 transition-colors";

export function BauCard({
  bau,
  itens,
  isMestre,
  jogadores,
  temPersonagem,
  meuUserId = null,
  nomeDeQuemPegou,
  emDisputa,
  painelDeDisputa,
  onDisputar,
  ocupado = false,
  onPegar,
  onLiberar,
  onAdicionarItem,
  onRemoverItem,
  onDividirTibares,
  onSalvarTibares,
  onSalvarLimite,
  onApagar,
}: {
  bau: BauDeEspolios;
  itens: ItemDoBau[];
  isMestre: boolean;
  /** Jogadores com personagem, na ordem de entrada — a mesma do banco. */
  jogadores: JogadorDaDivisao[];
  temPersonagem: boolean;
  /** Quem está olhando — é por ele que se conta a escolha já feita. */
  meuUserId?: string | null;
  /** Resolve o personagem que levou o item — "já foi" sozinho não informa nada. */
  nomeDeQuemPegou?: (item: ItemDoBau) => string | null;
  /** Item com votação ABERTA: some o "Pegar" (o banco recusaria com item_em_disputa). */
  emDisputa?: (item: ItemDoBau) => boolean;
  /**
   * Card da votação. Continua aparecendo com a disputa encerrada — é assim que
   * a mesa lê o resultado —, e por isso não é ele que decide se dá pra pegar:
   * quando ninguém quis o item, ele volta a ser pegável com o resultado à vista.
   */
  painelDeDisputa?: (item: ItemDoBau) => React.ReactNode;
  onDisputar?: (item: ItemDoBau) => void;
  ocupado?: boolean;
  onPegar: (item: ItemDoBau) => void;
  onLiberar?: (liberado: boolean) => void;
  onAdicionarItem?: (nome: string, quantidade: number) => void;
  onRemoverItem?: (item: ItemDoBau) => void;
  onDividirTibares?: () => void;
  onSalvarTibares?: (valor: number) => void;
  /** null volta o baú pro modo livre. */
  onSalvarLimite?: (limite: number | null) => void;
  onApagar?: () => void;
}) {
  const [novoItem, setNovoItem] = useState("");
  const [novaQtd, setNovaQtd] = useState("1");
  const [tibares, setTibares] = useState(String(bau.tibares));
  const [limite, setLimite] = useState(String(bau.limite_por_jogador ?? 1));
  const [erroItem, setErroItem] = useState<string | null>(null);

  const disponiveis = itensDisponiveis(itens);
  const pegos = itensJaPegos(itens);
  const quinhoes = dividirTibares(bau.tibares, jogadores);
  const deEscolha = ehBauDeEscolha(bau);
  const restam = escolhasRestantes(bau, itens, meuUserId);
  // Só bloqueia jogador: o mestre não pega item pra si por aqui.
  const gasteiMinhaVez = !isMestre && restam === 0;
  const tibaresMudou = Number(tibares) !== bau.tibares && tibares.trim() !== "";

  function adicionar(e: React.FormEvent) {
    e.preventDefault();
    setErroItem(null);
    const nome = novoItem.trim();
    if (!itemExisteNoCatalogo(nome)) {
      return setErroItem("Item não encontrado no catálogo — escolha um da lista.");
    }
    const qtd = Number(novaQtd);
    if (!Number.isInteger(qtd) || qtd < 1 || qtd > 999) {
      return setErroItem("Quantidade entre 1 e 999.");
    }
    onAdicionarItem?.(nome, qtd);
    setNovoItem("");
    setNovaQtd("1");
  }

  return (
    <article className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-4">
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-semibold text-ink">{bau.nome}</h3>
          <p className="text-sm text-inkSoft">{resumoDoBau(bau, itens)}</p>
        </div>
        {isMestre && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => onLiberar?.(!bau.visible_to_players)}
              disabled={ocupado}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors disabled:opacity-50 ${
                bau.visible_to_players
                  ? "border-ok/40 bg-ok/10 text-ok"
                  : "border-line text-inkSoft hover:border-brand/40 hover:text-brand"
              }`}
            >
              {bau.visible_to_players ? (
                <><Eye className="h-3.5 w-3.5" aria-hidden="true" /> Liberado</>
              ) : (
                <><EyeOff className="h-3.5 w-3.5" aria-hidden="true" /> Só você vê</>
              )}
            </button>
            <BotaoConfirmar
              onConfirmar={() => onApagar?.()}
              pergunta={`Apagar "${bau.nome}"? O que estiver dentro se perde.`}
              disabled={ocupado}
              aria-label={`Apagar ${bau.nome}`}
              className="rounded-lg border border-line p-1.5 text-inkSoft transition-colors hover:border-alert2/40 hover:text-alert2 disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </BotaoConfirmar>
          </div>
        )}
      </header>

      {/* Liberado e vazio não chega ao jogador — e sem este aviso o mestre não
          tem como saber disso, porque a tela dele mostra o baú normalmente. */}
      {isMestre && liberadoMasVazio(bau, itens) && (
        <p className="rounded-lg border border-alert1/30 bg-alert1/10 px-3 py-2 text-sm text-alert1">
          Liberado, mas vazio: o jogador não vê baú sem nada dentro. Ponha itens ou tibares e ele
          aparece na hora, sem precisar liberar de novo.
        </p>
      )}

      {/* ── Tibares: área fixa no topo ───────────────────────── */}
      <section className="rounded-lg border border-line bg-surface2 p-3">
        <div className="flex flex-wrap items-center gap-2">
          <Coins className="h-4 w-4 text-accentGold" aria-hidden="true" />
          <span className="font-medium text-ink">
            T$ {bau.tibares.toLocaleString("pt-BR")}
          </span>
          {isMestre && (
            <span className="ml-auto flex flex-wrap items-center gap-2">
              <input
                type="number"
                min={0}
                value={tibares}
                onChange={(e) => setTibares(e.target.value)}
                aria-label={`Tibares em ${bau.nome}`}
                className={`${campo} w-28`}
              />
              {tibaresMudou && (
                <button
                  onClick={() => onSalvarTibares?.(Math.max(0, Math.floor(Number(tibares))))}
                  disabled={ocupado}
                  className="rounded-lg border border-line px-2.5 py-1.5 text-sm text-inkSoft hover:border-brand/40 hover:text-brand disabled:opacity-50"
                >
                  Atualizar
                </button>
              )}
              <button
                onClick={onDividirTibares}
                disabled={ocupado || bau.tibares <= 0 || jogadores.length === 0}
                className="rounded-lg bg-brand px-3 py-1.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                Dividir por igual
              </button>
            </span>
          )}
        </div>
        {isMestre && bau.tibares > 0 && (
          <p className="mt-2 text-xs text-inkSoft">{explicarDivisao(quinhoes)}</p>
        )}
      </section>

      {deEscolha && !isMestre && (
        <p
          className={`rounded-lg border px-3 py-2 text-sm ${
            gasteiMinhaVez
              ? "border-line bg-surface2 text-inkSoft"
              : "border-brand/30 bg-brand/5 text-brand"
          }`}
        >
          {gasteiMinhaVez
            ? "Você já escolheu. O resto fica pro grupo."
            : `Recompensa: ${textoDoLimite(bau.limite_por_jogador)}. Escolha com calma — o que você levar sai da lista dos outros.`}
        </p>
      )}

      {/* ── Itens ────────────────────────────────────────────── */}
      {disponiveis.length === 0 && pegos.length === 0 ? (
        <p className="text-sm text-inkSoft">Nenhum item neste baú.</p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {disponiveis.map((item) => {
            const painel = painelDeDisputa?.(item);
            const votando = emDisputa?.(item) ?? false;
            return (
              <li key={item.id} className="flex flex-col gap-2 rounded-lg border border-line px-3 py-2">
                <div className="flex items-center gap-3">
                  <span className="min-w-0 flex-1 truncate text-sm text-ink">
                    {item.item_nome}
                    {item.quantidade > 1 && (
                      <span className="text-inkSoft"> ×{item.quantidade}</span>
                    )}
                  </span>
                  {isMestre && !votando && (
                    <>
                      <button
                        onClick={() => onRemoverItem?.(item)}
                        disabled={ocupado}
                        aria-label={`Remover ${item.item_nome}`}
                        className="rounded p-1 text-inkSoft transition-colors hover:text-alert2 disabled:opacity-50"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                      {onDisputar && !deEscolha && (
                        <button
                          onClick={() => onDisputar(item)}
                          disabled={ocupado}
                          className="rounded-lg border border-line px-3 py-1 text-sm font-medium text-inkSoft transition-colors hover:border-brand/40 hover:text-brand disabled:opacity-50"
                        >
                          Disputar
                        </button>
                      )}
                    </>
                  )}
                  {/* Em disputa o item não se pega no grito — o banco recusa
                      com item_em_disputa, então a tela nem oferece. */}
                  {!votando && (
                    <button
                      onClick={() => onPegar(item)}
                      disabled={ocupado || !temPersonagem || gasteiMinhaVez}
                      title={
                        !temPersonagem
                          ? "Entre na mesa com um personagem pra pegar itens."
                          : gasteiMinhaVez
                            ? "Você já escolheu seu item neste baú."
                            : undefined
                      }
                      className="rounded-lg border border-brand/40 bg-brand/5 px-3 py-1 text-sm font-medium text-brand transition-colors hover:bg-brand/10 disabled:opacity-50"
                    >
                      {deEscolha ? "Escolher" : "Pegar"}
                    </button>
                  )}
                </div>
                {painel}
              </li>
            );
          })}
          {pegos.map((item) => (
            <li
              key={item.id}
              className="flex items-center gap-3 rounded-lg border border-dashed border-line px-3 py-2 opacity-60"
            >
              <span className="min-w-0 flex-1 truncate text-sm text-inkSoft line-through">
                {item.item_nome}
                {item.quantidade > 1 && ` ×${item.quantidade}`}
              </span>
              <span className="shrink-0 text-xs text-inkSoft">
                {nomeDeQuemPegou?.(item) ? `ficou com ${nomeDeQuemPegou(item)}` : "já foi"}
              </span>
            </li>
          ))}
        </ul>
      )}

      {/* ── Mestre: modo do baú ──────────────────────────────── */}
      {isMestre && onSalvarLimite && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-line bg-surface2 px-3 py-2">
          <label className="flex items-center gap-2 text-sm text-ink">
            <input
              type="checkbox"
              checked={deEscolha}
              onChange={(e) => onSalvarLimite(e.target.checked ? Number(limite) || 1 : null)}
              disabled={ocupado}
              className="h-4 w-4"
            />
            Recompensa: cada jogador leva
          </label>
          <input
            type="number"
            min={1}
            max={99}
            value={limite}
            onChange={(e) => setLimite(e.target.value)}
            onBlur={() => {
              const n = Number(limite);
              if (!deEscolha || !Number.isInteger(n) || n < 1 || n > 99) return;
              if (n !== bau.limite_por_jogador) onSalvarLimite(n);
            }}
            aria-label={`Itens por jogador em ${bau.nome}`}
            className={`${campo} w-16 px-2 py-1`}
          />
          <span className="text-sm text-inkSoft">
            {deEscolha ? "item(ns) deste baú" : "— desmarcado, o baú é livre"}
          </span>
        </div>
      )}

      {/* ── Mestre: adicionar item ───────────────────────────── */}
      {isMestre && (
        <form onSubmit={adicionar} noValidate className="flex flex-col gap-2">
          <div className="flex flex-wrap gap-2">
            <input
              list="catalogo-de-itens"
              value={novoItem}
              onChange={(e) => setNovoItem(e.target.value)}
              placeholder="Item do catálogo (ex: Espada Longa)"
              aria-label={`Adicionar item em ${bau.nome}`}
              className={`${campo} min-w-0 flex-1`}
            />
            <input
              type="number"
              min={1}
              max={999}
              value={novaQtd}
              onChange={(e) => setNovaQtd(e.target.value)}
              aria-label="Quantidade"
              className={`${campo} w-20`}
            />
            <button
              type="submit"
              disabled={ocupado}
              className="rounded-lg border border-line px-3 py-2 text-sm font-medium text-inkSoft transition-colors hover:border-brand/40 hover:text-brand disabled:opacity-50"
            >
              Adicionar
            </button>
          </div>
          {erroItem && <p className="text-sm text-alert2">{erroItem}</p>}
        </form>
      )}
    </article>
  );
}

/** Uma lista só, compartilhada por todos os baús da tela. */
export function CatalogoDeItensDatalist() {
  return (
    <datalist id="catalogo-de-itens">
      {NOMES_DO_CATALOGO.map((nome) => (
        <option key={nome} value={nome} />
      ))}
    </datalist>
  );
}
