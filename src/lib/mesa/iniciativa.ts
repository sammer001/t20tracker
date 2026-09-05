// ─── Iniciativa ────────────────────────────────────────────────
// Ordem de turno compartilhada. Lógica pura: ordenação, avanço de turno e a
// ordem que o loot usa pra decidir quem leva o resto da divisão.
//
// A ordenação existe em dois lugares (aqui e no ORDER BY de
// dividir_tibares_do_loot) pelo mesmo motivo de sempre: o banco DECIDE, a tela
// PREVÊ. Os testes fixam a mesma regra.

import { z } from "zod";

export type EntradaDeIniciativa = {
  id: string;
  mesa_id: string;
  nome: string;
  valor: number;
  /** Parcelas da rolagem do jogador. Nulas = linha posta na mão pelo mestre. */
  dado: number | null;
  bonus: number | null;
  character_id: string | null;
  user_id: string | null;
  created_at: string;
  /** Bloco de status do monstro. Nulo em entradas de jogador (a ficha manda). */
  pv_atual: number | null;
  pv_max: number | null;
  pm_atual: number | null;
  pm_max: number | null;
  defesa: number | null;
  ataque: string | null;
};

/** Tem PV gravado = é um card de monstro, com barra pra ajustar em combate. */
export function ehMonstroComStatus(entrada: EntradaDeIniciativa): boolean {
  return entrada.pv_max !== null;
}

export type EstadoDaIniciativa = {
  mesa_id: string;
  rodada: number;
  turno_de: string | null;
  atualizada_em: string;
};

export const NOME_MAX = 60;
export const VALOR_MIN = -20;
export const VALOR_MAX = 100;

export const EntradaSchema = z.object({
  nome: z.string().trim().min(1).max(NOME_MAX),
  valor: z.number().int().min(VALOR_MIN).max(VALOR_MAX),
});

/**
 * Valida o que o mestre digitou; null = recusado.
 *
 * Remonta o objeto em vez de devolver `r.data` pelo mesmo motivo de
 * validarConfig(): com `strict: false` no tsconfig a inferência do zod marca
 * toda chave como opcional. A validação é do zod; a forma, daqui.
 */
export function validarEntrada(entrada: unknown): { nome: string; valor: number } | null {
  const r = EntradaSchema.safeParse(entrada);
  if (!r.success) return null;
  return { nome: String(r.data.nome), valor: Number(r.data.valor) };
}

/**
 * Bloco de status do monstro criado na hora: PV é o único obrigatório (sem
 * teto não há barra pra desenhar); o resto o mestre preenche do bestiário
 * conforme tem à mão.
 */
export const MonstroSchema = EntradaSchema.extend({
  pvMax: z.number().int().min(1).max(9999),
  pmMax: z.number().int().min(0).max(9999).nullable(),
  defesa: z.number().int().min(0).max(99).nullable(),
  ataque: z.string().trim().max(120).nullable(),
});

export type DadosDoMonstro = {
  nome: string;
  valor: number;
  pvMax: number;
  pmMax: number | null;
  defesa: number | null;
  ataque: string | null;
};

/** Mesma ideia de validarEntrada(), com o bloco de status do monstro junto. */
export function validarMonstro(entrada: unknown): DadosDoMonstro | null {
  const r = MonstroSchema.safeParse(entrada);
  if (!r.success) return null;
  return {
    nome: String(r.data.nome),
    valor: Number(r.data.valor),
    pvMax: Number(r.data.pvMax),
    pmMax: r.data.pmMax === null ? null : Number(r.data.pmMax),
    defesa: r.data.defesa === null ? null : Number(r.data.defesa),
    ataque: r.data.ataque || null,
  };
}

/**
 * Maior iniciativa primeiro; empate desempata por quem entrou na lista antes.
 * Determinístico de propósito: a ordem não pode dançar entre dois renders nem
 * discordar do que o banco fez.
 */
export function ordenarEntradas(entradas: EntradaDeIniciativa[]): EntradaDeIniciativa[] {
  return [...entradas].sort((a, b) => {
    if (b.valor !== a.valor) return b.valor - a.valor;
    const diff = Date.parse(a.created_at) - Date.parse(b.created_at);
    if (Number.isFinite(diff) && diff !== 0) return diff;
    return a.id.localeCompare(b.id);
  });
}

export type ProximoTurno = { turnoDe: string | null; rodada: number; virouRodada: boolean };

/**
 * Avança pro próximo da lista. Ao passar do último, volta pro primeiro e a
 * rodada sobe — é o que faz "rodada 3" significar alguma coisa na mesa.
 */
export function proximoTurno(
  entradas: EntradaDeIniciativa[],
  estado: Pick<EstadoDaIniciativa, "rodada" | "turno_de">
): ProximoTurno {
  const ordem = ordenarEntradas(entradas);
  if (ordem.length === 0) return { turnoDe: null, rodada: estado.rodada, virouRodada: false };

  const atual = ordem.findIndex((e) => e.id === estado.turno_de);
  // Ninguém jogando ainda (ou a entrada saiu da lista): começa do topo.
  if (atual === -1) return { turnoDe: ordem[0].id, rodada: estado.rodada, virouRodada: false };

  const proximo = atual + 1;
  if (proximo < ordem.length) {
    return { turnoDe: ordem[proximo].id, rodada: estado.rodada, virouRodada: false };
  }
  return { turnoDe: ordem[0].id, rodada: estado.rodada + 1, virouRodada: true };
}

/** Volta um turno; na primeira entrada da rodada, desce a rodada. */
export function turnoAnterior(
  entradas: EntradaDeIniciativa[],
  estado: Pick<EstadoDaIniciativa, "rodada" | "turno_de">
): ProximoTurno {
  const ordem = ordenarEntradas(entradas);
  if (ordem.length === 0) return { turnoDe: null, rodada: estado.rodada, virouRodada: false };

  const atual = ordem.findIndex((e) => e.id === estado.turno_de);
  if (atual === -1) return { turnoDe: ordem[0].id, rodada: estado.rodada, virouRodada: false };
  if (atual > 0) return { turnoDe: ordem[atual - 1].id, rodada: estado.rodada, virouRodada: false };
  return {
    turnoDe: ordem[ordem.length - 1].id,
    rodada: Math.max(1, estado.rodada - 1),
    virouRodada: estado.rodada > 1,
  };
}

/** Há combate rolando? É o que decide o critério de desempate do loot. */
export function iniciativaEmJogo(entradas: EntradaDeIniciativa[]): boolean {
  return entradas.length > 0;
}

/**
 * Ordena jogadores do loot pela iniciativa, caindo pra ordem recebida (que é a
 * de entrada na campanha) pra quem não está no combate. Espelha o ORDER BY de
 * dividir_tibares_do_loot.
 */
export function ordenarJogadoresPorIniciativa<
  T extends { userId: string; characterId: string },
>(jogadores: T[], entradas: EntradaDeIniciativa[]): T[] {
  const valorDe = (j: T): number | null => {
    const minhas = entradas.filter(
      (e) => (e.character_id && e.character_id === j.characterId) || (e.user_id && e.user_id === j.userId)
    );
    return minhas.length > 0 ? Math.max(...minhas.map((e) => e.valor)) : null;
  };

  return jogadores
    .map((j, ordemOriginal) => ({ j, ordemOriginal, valor: valorDe(j) }))
    .sort((a, b) => {
      if (a.valor === null && b.valor === null) return a.ordemOriginal - b.ordemOriginal;
      if (a.valor === null) return 1;
      if (b.valor === null) return -1;
      if (b.valor !== a.valor) return b.valor - a.valor;
      return a.ordemOriginal - b.ordemOriginal;
    })
    .map((x) => x.j);
}

/**
 * "d20 12 +5" — a conta por trás do número, quando o jogador rolou.
 *
 * Mostrar as duas parcelas é o que faz a rolagem do jogador valer numa mesa:
 * não existe travamento que impeça alguém de mentir num número, mas existe a
 * mesa inteira vendo o dado e o bônus.
 */
export function detalheDaRolagem(entrada: EntradaDeIniciativa): string | null {
  if (entrada.dado === null || entrada.bonus === null) return null;
  const sinal = entrada.bonus >= 0 ? `+${entrada.bonus}` : `${entrada.bonus}`;
  return `d20 ${entrada.dado} ${sinal}`;
}

/** "Rodada 3 · vez de Arus" — o cabeçalho da lista. */
export function resumoDaIniciativa(
  entradas: EntradaDeIniciativa[],
  estado: EstadoDaIniciativa | null
): string {
  if (entradas.length === 0) return "Nenhum combate em andamento";
  const rodada = `Rodada ${estado?.rodada ?? 1}`;
  const daVez = entradas.find((e) => e.id === estado?.turno_de);
  return daVez ? `${rodada} · vez de ${daVez.nome}` : `${rodada} · ninguém começou`;
}
