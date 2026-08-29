// ============================================================
// O AMBIENTE DE UM HANDLER
// ============================================================
//
// Cada variante de Grant tem um handler, e todo handler recebe o mesmo
// ambiente: o agregado em construção, o contexto da resolução, e as três
// operações que só o resolvedor sabe fazer (recursão, coringa de arma da
// divindade, identidade da escolha). Era tudo closure dentro de um `switch` de
// 300 linhas; explicitar deixa cada handler dizer, na primeira linha, de que
// parte do mundo ele depende.

import type { Grant, ResolvedChoices } from "../../../types/grants";
import type { ResolvedGrants, ResolveContext } from "../resolved";

// Contexto que desce na recursão junto do grant.
//   source     = habilidade sendo expandida agora (carimbada nos dados de
//                dano, para `damageDiceUpgrade` saber a quem pertencem).
//   acquiredAt = choiceId em que ESTE ramo foi escolhido (o "poder do 4º
//                nível"), usado para dar identidade a cada aquisição.
//   namespace  = prefixo aplicado aos choiceIds aninhados. Só existe dentro
//                de um poder REPETÍVEL: sem ele, escolher Aumento de Atributo
//                duas vezes gravava as duas na mesma chave e a segunda
//                sobrescrevia a primeira — o jogador ficava com um +1 só.
export interface ApplyCtx {
  source?: string;
  acquiredAt?: string;
  namespace?: string;
}

export interface HandlerEnv {
  /** O agregado em construção. Handlers escrevem aqui. */
  out: ResolvedGrants;
  ctx: ResolveContext;
  /** `ctx.resolvedChoices` já com o default — escolhas que o jogador fez. */
  resolvedChoices: ResolvedChoices;
  /** Contexto do ramo atual da recursão. */
  actx: ApplyCtx;
  /** Atalhos de `actx`, para os handlers que só querem um campo. */
  source: string | undefined;
  namespace: string | undefined;
  /**
   * Habilidades já visitadas nesta cadeia. Uma habilidade não pode reentrar em
   * si mesma: `ability` passa um Set estendido aos filhos.
   */
  visiting: Set<string>;
  /** Aplica um grant filho. Mesma assinatura da recursão original. */
  apply(g: Grant, visiting: Set<string>, actx?: ApplyCtx): void;
  /**
   * Troca o coringa DEITY_WEAPON pela arma real do deus. `undefined` = sem
   * restrição de nome (Nimb: qualquer arma); lista vazia = não casa com nada
   * (sem devoção, ou deus sem arma preferida).
   */
  scopeNames(names: string[] | undefined): string[] | undefined;
  /** choiceId com o namespace do ramo atual aplicado. */
  choiceIdOf(id: string): string;
}

export type Handler<T extends Grant["type"]> = (
  g: Extract<Grant, { type: T }>,
  env: HandlerEnv
) => void;

// O tipo mapeado é a exaustividade: uma variante nova de Grant sem entrada aqui
// não compila. É mais forte que o `never` do switch, que só reclamava depois de
// alguém escrever um `case` — a chave ausente era invisível.
export type HandlerRegistry = { [T in Grant["type"]]: Handler<T> };
