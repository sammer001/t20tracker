// ============================================================
// FORJA NA FICHA — o que o herói pode usar e o estado de cada cópia
// ============================================================
// Spec: docs/superpowers/specs/2026-09-30-forja-fase-1-design.md
//
// A ficha guarda CÓPIAS (types/forja.ts). Este módulo responde, a partir do
// que o banco diz agora, três perguntas sobre elas — sem React e sem rede,
// para dar para testar:
//
//   • o que dá para adicionar: as minhas criações e as aprovadas numa mesa
//     em que o herói joga;
//   • a cópia está aprovada? Só faz sentido para herói que está em mesa. A
//     cópia vale como aprovada se alguma das mesas dele aprovou aquela versão
//     ou uma mais nova (aprovar a v3 aprova a linhagem até ela);
//   • existe versão nova? Quando o conteúdo que a ficha copiou foi editado
//     depois. A ficha só muda se o jogador pedir.

import { PREFIXO_FORJA } from "./schemas";
import type { TipoDaForja } from "./rascunho";

export interface RelacaoComMesa {
  mesaId: string;
  status: "proposto" | "aprovado" | "recusado";
  /** Última versão aprovada pelo mestre; null = nunca aprovado nesta mesa. */
  versaoAprovada: number | null;
}

export interface ConteudoNaFicha {
  id: string;
  kind: TipoDaForja;
  name: string;
  description: string;
  payload: unknown;
  version: number;
  /** Criado por quem está olhando a ficha. */
  meu: boolean;
  /** Relações com as mesas EM QUE O HERÓI JOGA (as outras não importam aqui). */
  mesas: RelacaoComMesa[];
}

export interface ForjaDaFicha {
  /** Mesas em que este herói está. Vazio = herói fora de campanha. */
  mesasDoHeroi: string[];
  conteudos: ConteudoNaFicha[];
}

export const FORJA_VAZIA: ForjaDaFicha = { mesasDoHeroi: [], conteudos: [] };

/** O uuid do conteúdo a partir do id do poder (`forja:<uuid>`). */
export function idDoConteudo(idDoPoder: string): string {
  return idDoPoder.startsWith(PREFIXO_FORJA) ? idDoPoder.slice(PREFIXO_FORJA.length) : idDoPoder;
}

function aprovadoEmAlgumaMesa(c: ConteudoNaFicha): boolean {
  return c.mesas.some((m) => m.versaoAprovada !== null);
}

/**
 * O que o herói pode adicionar: minhas criações (aprovadas ou não — o selo
 * avisa o mestre) e as dos outros que alguma mesa do herói aprovou. Proposta
 * pendente ou recusada de outra pessoa não aparece: ainda não é da mesa.
 */
export function disponiveis(forja: ForjaDaFicha, kind: TipoDaForja): ConteudoNaFicha[] {
  return forja.conteudos
    .filter((c) => c.kind === kind && (c.meu || aprovadoEmAlgumaMesa(c)))
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
}

export type Aprovacao = "sem-mesa" | "aprovado" | "nao-aprovado";

/**
 * Herói fora de campanha não tem mestre para aprovar — sem selo. Em campanha,
 * a cópia é aprovada se alguma mesa do herói aprovou esta versão (ou uma mais
 * nova). Conteúdo que a ficha não consegue mais ler (apagado, ou de outra
 * pessoa e nunca proposto aqui) conta como não aprovado.
 */
export function aprovacaoDaCopia(forja: ForjaDaFicha, homebrewId: string, versao: number): Aprovacao {
  if (forja.mesasDoHeroi.length === 0) return "sem-mesa";
  const c = forja.conteudos.find((x) => x.id === homebrewId);
  const ok = c?.mesas.some((m) => m.versaoAprovada !== null && m.versaoAprovada >= versao);
  return ok ? "aprovado" : "nao-aprovado";
}

/** O conteúdo atual, se ele for mais novo que a cópia da ficha. */
export function versaoNova(forja: ForjaDaFicha, homebrewId: string, versao: number): ConteudoNaFicha | null {
  const c = forja.conteudos.find((x) => x.id === homebrewId);
  return c && c.version > versao ? c : null;
}
