// ─── Loja da mesa ──────────────────────────────────────────────
// O mestre abre uma loja quando o grupo chega na cidade; o jogador compra e
// vende com o dinheiro da própria ficha.
//
// Duas unidades convivem aqui, e é a origem de quase toda a matemática desta
// tela:
//
//   • o CATÁLOGO tem itens de T$ 0,1 (tocha, vela, pergaminho em branco);
//   • a CARTEIRA do personagem é inteira — normalizeTibares() arredonda pra
//     baixo e nunca deixa negativo (ver lib/character/tibares.ts).
//
// Então o preço é guardado em CENTAVOS de tibar e só vira tibar no momento da
// transação: compra arredonda pra CIMA (o lojista não dá troco de meio tibar)
// e venda arredonda pra BAIXO (ninguém ganha tibar de graça vendendo tocha).
// Comprar 10 tochas custa T$ 1, e não T$ 10 — o desconto de lote sai de graça
// dessa conta, que é como a mesa faz na prática.

export const CENTAVOS_POR_TIBAR = 100;

/** Quanto a loja paga, em %, sobre o preço de catálogo. Metade, como no livro. */
export const TAXA_RECOMPRA_PADRAO = 50;
export const TAXA_RECOMPRA_MIN = 0;
export const TAXA_RECOMPRA_MAX = 200;

/**
 * "70 TO" → 7000. "0.1 TO" → 10. "—" (item sem ficha no catálogo) → null.
 *
 * Multiplica com round e não com truque de string porque 0.1 * 100 em ponto
 * flutuante dá 10.000000000000002.
 */
export function precoEmCentavos(preco: string | null | undefined): number | null {
  if (typeof preco !== "string") return null;
  const casado = preco.trim().match(/^(\d+(?:[.,]\d+)?)\s*(?:TO|T\$)?$/i);
  if (!casado) return null;
  const valor = Number(casado[1].replace(",", "."));
  if (!Number.isFinite(valor) || valor < 0) return null;
  return Math.round(valor * CENTAVOS_POR_TIBAR);
}

/** Custo de comprar `quantidade` unidades, em tibares inteiros (pra cima). */
export function custoTotal(precoCentavos: number, quantidade: number): number {
  const q = Math.max(0, Math.floor(quantidade));
  if (q === 0) return 0;
  return Math.ceil((Math.max(0, precoCentavos) * q) / CENTAVOS_POR_TIBAR);
}

/** O que o jogador recebe vendendo, em tibares inteiros (pra baixo). */
export function valorDeVenda(
  precoCentavos: number,
  quantidade: number,
  taxaPercentual: number
): number {
  const q = Math.max(0, Math.floor(quantidade));
  const taxa = Math.min(TAXA_RECOMPRA_MAX, Math.max(TAXA_RECOMPRA_MIN, taxaPercentual));
  return Math.floor((Math.max(0, precoCentavos) * q * taxa) / (CENTAVOS_POR_TIBAR * 100));
}

/** "T$ 1.200" / "T$ 0,1" — o centavo só aparece quando existe. */
export function formatarPreco(centavos: number): string {
  const seguro = Math.max(0, Math.round(centavos));
  const tibares = Math.floor(seguro / CENTAVOS_POR_TIBAR);
  const resto = seguro % CENTAVOS_POR_TIBAR;
  if (resto === 0) return `T$ ${tibares.toLocaleString("pt-BR")}`;
  const decimais = String(resto).padStart(2, "0").replace(/0$/, "");
  return `T$ ${tibares.toLocaleString("pt-BR")},${decimais}`;
}

export type Loja = {
  id: string;
  mesa_id: string;
  nome: string;
  descricao: string;
  aberta: boolean;
  taxa_recompra: number;
  created_at: string;
  updated_at: string;
};

export type ItemDaLoja = {
  id: string;
  shop_id: string;
  item_nome: string;
  preco_centavos: number;
  /** null = estoque ilimitado (o ferreiro sempre tem mais adagas). */
  estoque: number | null;
  created_at: string;
};

/** Item da mochila do jogador, do jeito que a aba de venda precisa. */
export type ItemVendavel = {
  instanceId: string;
  nome: string;
  precoCentavos: number | null;
};

export type MotivoDeNaoComprar = "fechada" | "sem_estoque" | "sem_dinheiro" | null;

/**
 * Por que o botão de comprar está desligado — na ordem em que o jogador
 * percebe: loja fechada, prateleira vazia, bolso vazio. O RPC checa tudo isto
 * de novo; aqui é só pra tela não mentir.
 */
export function motivoDeNaoComprar(
  loja: Pick<Loja, "aberta">,
  item: Pick<ItemDaLoja, "preco_centavos" | "estoque">,
  quantidade: number,
  tibaresDoJogador: number
): MotivoDeNaoComprar {
  if (!loja.aberta) return "fechada";
  if (item.estoque !== null && item.estoque < quantidade) return "sem_estoque";
  if (custoTotal(item.preco_centavos, quantidade) > tibaresDoJogador) return "sem_dinheiro";
  return null;
}

export function textoDoEstoque(estoque: number | null): string {
  if (estoque === null) return "sempre em estoque";
  if (estoque === 0) return "esgotado";
  return `${estoque} em estoque`;
}

/** Mensagem pro erro que o RPC levanta — o jogador não lê `sem_tibares`. */
export function erroDaLoja(bruto: string): string {
  const casos: Record<string, string> = {
    loja_fechada: "Esta loja está fechada no momento.",
    sem_estoque: "Acabou o estoque deste item.",
    sem_tibares: "Você não tem tibares suficientes.",
    sem_personagem: "Escolha um personagem na sala antes de negociar.",
    item_nao_esta_na_mochila: "Este item não está mais na sua mochila.",
    item_sem_preco: "Esta loja não compra este item.",
    not_a_member: "Você não está mais nesta mesa.",
    not_the_mestre: "Só o mestre mexe na loja.",
    quantidade_invalida: "Quantidade inválida.",
  };
  const chave = Object.keys(casos).find((k) => bruto.includes(k));
  return chave ? casos[chave] : bruto;
}
