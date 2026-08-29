// ─── Espólios ──────────────────────────────────────────────────
// Lógica pura do baú: divisão dos tibares, o que cada papel enxerga e o
// resumo que a tela mostra. A regra da divisão existe duas vezes — aqui e em
// dividir_tibares_do_loot() — porque são dois trabalhos diferentes: o banco
// EXECUTA a divisão (transação, autorização), esta versão PREVÊ o resultado
// pro mestre conferir antes de clicar. Os testes fixam a mesma regra nos dois.

import { z } from "zod";
import { CREATION_ITEMS } from "@/lib/constants/items";

export type BauDeEspolios = {
  id: string;
  mesa_id: string;
  nome: string;
  tibares: number;
  visible_to_players: boolean;
  /**
   * null = baú livre (o de sempre): pega à vontade, need/greed disponível.
   * N = recompensa de quest: cada jogador leva no máximo N itens DESTE baú, e
   * disputa não se abre. O limite É o modo — ver a migração 20260829160000.
   */
  limite_por_jogador: number | null;
  created_at: string;
  updated_at: string;
};

export type ItemDoBau = {
  id: string;
  container_id: string;
  item_nome: string;
  quantidade: number;
  claimed_by: string | null;
  claimed_character_id: string | null;
  claimed_at: string | null;
  created_at: string;
};

export const BAU_NOME_MAX = 80;
export const ITEM_QUANTIDADE_MAX = 999;
export const TIBARES_MAX = 1_000_000;

export const BauSchema = z.object({
  nome: z.string().trim().min(1).max(BAU_NOME_MAX),
  tibares: z.number().int().min(0).max(TIBARES_MAX),
});

export const ItemDoBauSchema = z.object({
  item_nome: z.string().trim().min(1),
  quantidade: z.number().int().min(1).max(ITEM_QUANTIDADE_MAX),
});

/** O item existe no catálogo estático? O baú guarda nome, não FK. */
export function itemExisteNoCatalogo(nome: string): boolean {
  return Object.prototype.hasOwnProperty.call(CREATION_ITEMS, nome.trim());
}

export type JogadorDaDivisao = { userId: string; characterId: string; nome: string };
export type QuinhaoDaDivisao = JogadorDaDivisao & { valor: number; levouResto: boolean };

/**
 * Divisão inteira; o resto vai pro PRIMEIRO da lista.
 *
 * Quem é o primeiro é decisão de quem chama: a spec manda usar a ordem de
 * iniciativa e, na falta dela (ainda não existe), a ordem de entrada na
 * campanha. O banco ordena por joined_at; aqui a lista já chega ordenada.
 */
export function dividirTibares(total: number, jogadores: JogadorDaDivisao[]): QuinhaoDaDivisao[] {
  if (jogadores.length === 0 || total <= 0) return [];
  const inteiro = Math.floor(total);
  const quociente = Math.floor(inteiro / jogadores.length);
  const resto = inteiro % jogadores.length;
  return jogadores.map((j, i) => ({
    ...j,
    valor: quociente + (i === 0 ? resto : 0),
    levouResto: i === 0 && resto > 0,
  }));
}

/** Frase do aviso: "cada um leva 33 T$ — Ana leva 34, com o resto". */
export function explicarDivisao(quinhoes: QuinhaoDaDivisao[]): string {
  if (quinhoes.length === 0) return "Ninguém com personagem na mesa pra dividir.";
  const base = quinhoes[quinhoes.length - 1].valor;
  const comResto = quinhoes.find((q) => q.levouResto);
  const frase = `Cada um leva T$ ${base}`;
  return comResto
    ? `${frase} — ${comResto.nome} leva T$ ${comResto.valor}, com o resto da divisão.`
    : `${frase}, sem resto.`;
}

export function itensDisponiveis(itens: ItemDoBau[]): ItemDoBau[] {
  return itens.filter((i) => i.claimed_by === null);
}

export function itensJaPegos(itens: ItemDoBau[]): ItemDoBau[] {
  return itens.filter((i) => i.claimed_by !== null);
}

/**
 * O baú vazio some da vista do jogador — um baú liberado sem nada dentro é
 * ruído na mesa. O mestre continua vendo (é ele quem vai enchê-lo).
 */
export function bauVisivelPara(
  bau: BauDeEspolios,
  itens: ItemDoBau[],
  isMestre: boolean
): boolean {
  if (isMestre) return true;
  if (!bau.visible_to_players) return false;
  return bau.tibares > 0 || itensDisponiveis(itens).length > 0;
}

/**
 * Baú que o mestre liberou e que, mesmo assim, o jogador NÃO vê — porque não
 * tem nada dentro (ver bauVisivelPara).
 *
 * Existe pra tela do mestre poder DIZER isso. Sem esse aviso, liberar um baú
 * vazio é indistinguível de um bug: o mestre clica em "Liberado", olha a tela
 * do jogador e não há nada lá, nem explicação. Aconteceu em jogo.
 */
export function liberadoMasVazio(bau: BauDeEspolios, itens: ItemDoBau[]): boolean {
  return bau.visible_to_players && bau.tibares <= 0 && itensDisponiveis(itens).length === 0;
}

/** "3 itens · T$ 120" — o subtítulo do baú na lista. */
export function resumoDoBau(bau: BauDeEspolios, itens: ItemDoBau[]): string {
  const disponiveis = itensDisponiveis(itens).length;
  const partes: string[] = [];
  if (disponiveis > 0) partes.push(`${disponiveis} ${disponiveis === 1 ? "item" : "itens"}`);
  if (bau.tibares > 0) partes.push(`T$ ${bau.tibares.toLocaleString("pt-BR")}`);
  if (bau.limite_por_jogador !== null) partes.push(textoDoLimite(bau.limite_por_jogador));
  return partes.length > 0 ? partes.join(" · ") : "vazio";
}

// ─── Baú de escolha ────────────────────────────────────────────
// Recompensa de quest: cada um escolhe o seu, e o escolhido some pro próximo.
// A metade "some pro próximo" sempre existiu (claimed_by); o que estas funções
// preveem é o TETO por pessoa, pra tela desligar o botão antes do clique. Quem
// decide de verdade é pegar_item_do_loot().

export function ehBauDeEscolha(bau: Pick<BauDeEspolios, "limite_por_jogador">): boolean {
  return bau.limite_por_jogador !== null;
}

export function textoDoLimite(limite: number): string {
  return limite === 1 ? "um item por jogador" : `até ${limite} itens por jogador`;
}

/** Quantos itens deste baú já são meus. */
export function itensQuePeguei(itens: ItemDoBau[], meuUserId: string | null): number {
  if (!meuUserId) return 0;
  return itens.filter((i) => i.claimed_by === meuUserId).length;
}

/**
 * Escolhas que ainda me restam neste baú. null = baú livre, sem teto.
 *
 * Nunca negativo: o mestre pode APERTAR o limite depois que alguém já pegou
 * dois, e nesse caso a resposta é zero — o banco também recusa (o teste conta
 * `>= limite`), e "−1 escolha restante" não significa nada na tela.
 */
export function escolhasRestantes(
  bau: Pick<BauDeEspolios, "limite_por_jogador">,
  itens: ItemDoBau[],
  meuUserId: string | null
): number | null {
  if (bau.limite_por_jogador === null) return null;
  return Math.max(0, bau.limite_por_jogador - itensQuePeguei(itens, meuUserId));
}

/** O jogador já gastou a vez dele neste baú? */
export function jaEscolheu(
  bau: Pick<BauDeEspolios, "limite_por_jogador">,
  itens: ItemDoBau[],
  meuUserId: string | null
): boolean {
  return escolhasRestantes(bau, itens, meuUserId) === 0;
}

/** Mensagens dos erros que os RPCs levantam. */
const ERROS: Record<string, string> = {
  item_ja_pego: "Alguém pegou esse item primeiro.",
  bau_nao_liberado: "O mestre ainda não liberou este baú.",
  sem_personagem: "Você está na mesa sem personagem — escolha um pra poder pegar itens.",
  character_not_owned: "Esse personagem não é seu.",
  not_a_member: "Você não está nesta mesa.",
  not_the_mestre: "Só o mestre da mesa faz isso.",
  sem_jogadores: "Nenhum jogador com personagem pra dividir.",
  sem_tibares: "Não há tibares no baú.",
  item_inexistente: "Esse item não está mais no baú.",
  ja_escolheu: "Você já escolheu seu item neste baú.",
  bau_de_escolha: "Neste baú cada um escolhe o seu — não há o que disputar.",
  bau_inexistente: "Esse baú não existe mais.",
};

export function mensagemDeErroDoLoot(erro: unknown): string {
  const bruta =
    typeof erro === "string"
      ? erro
      : typeof (erro as { message?: unknown } | null)?.message === "string"
        ? (erro as { message: string }).message
        : "";
  for (const [chave, mensagem] of Object.entries(ERROS)) {
    if (bruta.includes(chave)) return mensagem;
  }
  return bruta || "Não deu pra completar a ação.";
}
