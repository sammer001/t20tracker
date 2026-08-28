"use client";

// Aba de venda: a mochila do jogador do lado de dentro da loja.
//
// Agrupa por nome porque é assim que a pessoa pensa ("tenho três adagas"),
// mas vende UMA instância por clique — é o instanceId que o banco remove da
// mochila, e é ele que também solta o slot se o item estiver equipado.
//
// O valor mostrado aqui é PREVISÃO: quem decide quanto a loja paga é
// vender_na_loja(), lendo item_precos e a taxa da loja. Se o preço do catálogo
// mudar entre a tela e o clique, o banco ganha.

import { useMemo } from "react";
import { formatarPreco, valorDeVenda, type ItemVendavel, type Loja } from "@/lib/mesa/loja";

type Grupo = { nome: string; instancias: ItemVendavel[]; precoCentavos: number | null };

export function VenderPanel({
  loja,
  itens,
  tibares,
  ocupado = false,
  onVender,
}: {
  loja: Loja;
  itens: ItemVendavel[];
  tibares: number;
  ocupado?: boolean;
  onVender: (item: ItemVendavel) => void;
}) {
  const grupos = useMemo<Grupo[]>(() => {
    const porNome = new Map<string, Grupo>();
    for (const item of itens) {
      const grupo = porNome.get(item.nome);
      if (grupo) grupo.instancias.push(item);
      else porNome.set(item.nome, {
        nome: item.nome,
        instancias: [item],
        precoCentavos: item.precoCentavos,
      });
    }
    return [...porNome.values()].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  }, [itens]);

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4">
      <header>
        <h3 className="font-semibold text-ink">Vender em {loja.nome}</h3>
        <p className="text-sm text-inkSoft">
          Você tem {formatarPreco(tibares * 100)}. Esta loja paga {loja.taxa_recompra}% do preço de
          catálogo.
        </p>
      </header>

      {grupos.length === 0 ? (
        <p className="rounded-lg border border-dashed border-line p-3 text-sm text-inkSoft">
          Sua mochila está vazia.
        </p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {grupos.map((grupo) => {
            const valor =
              grupo.precoCentavos === null
                ? null
                : valorDeVenda(grupo.precoCentavos, 1, loja.taxa_recompra);
            return (
              <li
                key={grupo.nome}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-canvas px-3 py-2"
              >
                <span className="min-w-0">
                  <span className="font-medium text-ink">{grupo.nome}</span>
                  {grupo.instancias.length > 1 && (
                    <span className="ml-1.5 text-sm text-inkSoft">×{grupo.instancias.length}</span>
                  )}
                  <span className="ml-2 text-sm text-inkSoft">
                    {grupo.precoCentavos === null
                      ? "sem preço no catálogo"
                      : valor === 0
                        ? "não vale nada aqui"
                        : `rende ${formatarPreco(valor * 100)}`}
                  </span>
                </span>
                <button
                  onClick={() => onVender(grupo.instancias[0])}
                  disabled={ocupado || !loja.aberta || valor === null || valor === 0}
                  className="rounded-lg border border-line px-3 py-1.5 text-sm text-inkSoft transition-colors hover:border-brand/40 hover:text-brand disabled:opacity-40"
                >
                  Vender 1
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
