// ============================================================
// MOTOR DE GRANTS — resolvedor puro + seletores cientes de nível
// ============================================================
//
// Sem side effects: recebe Grant[] + nível + seleções de choice e devolve o
// agregado derivado. O que cada variante de Grant FAZ vive em engine/handlers,
// agrupado por domínio; aqui ficou só a travessia — recursão, guarda de ciclo,
// namespace de escolha — e o despacho de uma linha.
//
// A forma do agregado e a regra de fusão de cada campo estão em engine/resolved
// (SHAPE); as escalas por nível, em engine/scaled. Este módulo reexporta os dois
// para quem já importava daqui.

import type { AttrKey, Grant, ResolvedChoices } from "../../types/grants";
import { DEITY_WEAPON } from "../../types/grants";
import { emptyResolved, type ResolvedGrants, type ResolveContext } from "./resolved";
import { HANDLERS, type ApplyCtx, type HandlerEnv } from "./handlers";

// Reexportado para não quebrar quem importa de "engine/grants".
export * from "./resolved";
export * from "./scaled";
export type { ApplyCtx, HandlerEnv } from "./handlers";

// ─── Progressão de magias por classe (Parte E) ────────────────
// Lê um mapa nível→valor escolhendo a maior chave ≤ nível ("step function").
// Substitui qualquer círculo/quantidade hardcoded.
export function lookupByLevel(map: Record<number, number>, level: number): number {
  let chosen = 0;
  let bestLv = -1;
  for (const k of Object.keys(map)) {
    const lv = Number(k);
    if (lv <= level && lv > bestLv) {
      bestLv = lv;
      chosen = map[lv];
    }
  }
  return chosen;
}

export interface SpellProgression {
  atributoChave: AttrKey;
  conhecidasPorNivel: Record<number, number>;
  circuloMaxPorNivel: Record<number, number>;
}

export function classMaxCircle(prog: SpellProgression, level: number): 0 | 1 | 2 | 3 | 4 | 5 {
  return Math.min(5, Math.max(0, lookupByLevel(prog.circuloMaxPorNivel, level))) as 0 | 1 | 2 | 3 | 4 | 5;
}
export function classSpellsKnown(prog: SpellProgression, level: number): number {
  return lookupByLevel(prog.conhecidasPorNivel, level);
}

// ─── Resolvedor recursivo ─────────────────────────────────────
export function resolveGrants(
  grants: Grant[],
  ctx: ResolveContext
): ResolvedGrants {
  const out = emptyResolved();
  const resolvedChoices: ResolvedChoices = ctx.resolvedChoices ?? {};

  // Troca o coringa DEITY_WEAPON pela arma real do deus. Devolver `undefined`
  // significa "sem restrição de nome" (Nimb: qualquer arma); devolver uma lista
  // vazia significa "não casa com nada" (sem devoção, ou deus sem arma).
  function scopeNames(names: string[] | undefined): string[] | undefined {
    if (!names || !names.includes(DEITY_WEAPON)) return names;
    const outros = names.filter((n) => n !== DEITY_WEAPON);
    if (ctx.deityWeapons === "todas") return undefined;
    return [...outros, ...(ctx.deityWeapons ?? [])];
  }

  // `visiting` previne recursão infinita na expansão ability → AbilityDef.grants
  // (Parte A): uma habilidade não pode reentrar em si mesma na mesma cadeia.
  function apply(g: Grant, visiting: Set<string>, actx: ApplyCtx = {}): void {
    const env: HandlerEnv = {
      out,
      ctx,
      resolvedChoices,
      actx,
      source: actx.source,
      namespace: actx.namespace,
      visiting,
      apply,
      scopeNames,
      // Identidade da escolha neste ponto da árvore (ver `namespace` em
      // handlers/types.ts).
      choiceIdOf: (id) => (actx.namespace ? `${actx.namespace}/${id}` : id),
    };
    // O registry é um tipo mapeado sobre Grant["type"], então para todo grant
    // BEM TIPADO a chave existe. O cast reúne as 37 assinaturas — cada uma
    // aceita a sua variante — numa que aceite a união.
    //
    // A guarda não é para eles: é para o dado que o TypeScript não viu. Grants
    // chegam de JSON — ficha salva de uma versão futura, conteúdo de homebrew,
    // resposta de API —, e ali `g.type` pode ser qualquer string. Sem a guarda,
    // `HANDLERS[g.type]` é `undefined` e a chamada derruba `deriveCharacter`,
    // que roda a cada render da ficha: uma linha de dado ruim vira tela branca,
    // não um efeito faltando. Ignorar é a única falha proporcional aqui — o
    // personagem perde UM efeito e o resto da ficha continua de pé.
    //
    // O tipo desconhecido é registrado em `out.unknownGrantTypes` para quem
    // valida (ver engine/grantSchema.ts) e para o editor da Forja poder dizer
    // ao criador o que ele escreveu errado.
    // `g` é tipado como Grant, mas pode ser null, string ou número quando a
    // lista veio de JSON — um elemento nulo sobrando é o acidente mais banal
    // que existe num arquivo de conteúdo.
    if (g === null || typeof g !== "object" || typeof g.type !== "string") {
      out.unknownGrantTypes.add(String((g as { type?: unknown } | null)?.type ?? g));
      return;
    }
    const handler = HANDLERS[g.type] as ((g: Grant, env: HandlerEnv) => void) | undefined;
    if (!handler) {
      out.unknownGrantTypes.add(g.type);
      return;
    }
    handler(g, env);
  }

  // O source do contexto vale para os grants de TOPO — os que vieram direto da
  // raça, da classe, do item. Quem estiver dentro de uma habilidade recebe o id
  // dela mais adiante, por ser mais específico.
  for (const g of grants) apply(g, new Set<string>(), { source: ctx.source });
  return out;
}

// ─── Resolução da troca por opção (Parte D) ───────────────────
// Dada a opção escolhida e o `swappable` do choice, devolve `to` quando a
// opção casa com `match` e o jogador optou pela troca; senão a própria opção.
export function swapOption(
  chosen: Grant,
  swappable: { match: "skill"; to: Grant } | undefined,
  swap: boolean
): Grant {
  if (!swap || !swappable) return chosen;
  if (swappable.match === "skill" && chosen.type === "skill") return swappable.to;
  return chosen;
}

// Mapeia as seleções de um choice (com flag de troca por pick) para os grants
// finais a gravar em resolvedChoices.
export function resolveChoiceGrants(
  choice: { swappable?: { match: "skill"; to: Grant } },
  picks: { option: Grant; swap?: boolean }[]
): Grant[] {
  return picks.map((p) => swapOption(p.option, choice.swappable, p.swap ?? false));
}

// ============================================================
// SELETORES CIENTES DE NÍVEL
// ============================================================

// Círculo máximo de magia acessível por nível (T20):
// 1º no nível 1, 2º no 5, 3º no 9, 4º no 13, 5º no 17.
export function maxCircle(level: number): 1 | 2 | 3 | 4 | 5 {
  const c = Math.min(5, Math.max(1, Math.floor((level - 1) / 4) + 1));
  return c as 1 | 2 | 3 | 4 | 5;
}

// Bônus de treino de perícia em função do nível e do treinamento:
//   não treinado = 0 · treinado = +2 · 7º nível = +4 · 15º nível = +6.
export function trainingBonus(level: number, trained: boolean): 0 | 2 | 4 | 6 {
  if (!trained) return 0;
  if (level >= 15) return 6;
  if (level >= 7) return 4;
  return 2;
}

// Bônus total de perícia: floor(nível / 2) + mod(atributo-chave) + treino.
export function skillBonus(args: {
  level: number;
  attrMod: number;
  trained: boolean;
}): number {
  return (
    Math.floor(args.level / 2) +
    args.attrMod +
    trainingBonus(args.level, args.trained)
  );
}

// PV máximo: Constituição entra A CADA NÍVEL, não uma vez no total.
//
//   1º nível da classe .... PV inicial + Constituição
//   níveis seguintes ...... PV por nível + Constituição, com piso de 1 por nível
//
// Isto ANTES somava `conMod` uma única vez no fim. A diferença é invisível no
// 1º nível (por isso passou despercebida, e por isso os testes antigos não a
// pegavam) e cresce com o nível: um Arcanista de 5º com Con +2 valia 18 e vale
// 26; no 10º, 28 virou 46.
//
// Fonte: livro base, capítulo de Classes — "Subindo de Nível: PV aumentam
// conforme classe + Constituição (mínimo 1 PV)", e a ficha de cada classe
// ("Inicial: 8 PV + Constituição / Por nível: +2 PV + Constituição").
//
// O piso de 1 por nível é da mesma frase: com Constituição muito negativa cada
// nível ainda rende 1 PV, em vez de o total ser aparado só no fim.
//
// ponytail: em multiclasse o livro diz que o 1º nível numa classe NOVA rende o
// PV de nível seguinte, não o inicial. Aqui cada classe ainda contribui o seu
// pvBase — comportamento preservado de antes, e sem efeito hoje porque
// multiclasse não existe na UI (ver updateLevel na store).
export function maxPV(
  classes: { pvBase: number; pvPerLevel: number; level: number }[],
  conMod: number
): number {
  const total = classes.reduce(
    (sum, c) =>
      sum +
      Math.max(1, c.pvBase + conMod) +
      Math.max(0, c.level - 1) * Math.max(1, c.pvPerLevel + conMod),
    0
  );
  return Math.max(0, total);
}

// PM máximo: Σ por classe de nível × (PM por nível + atributo-chave).
//
// O atributo-chave entra A CADA NÍVEL, como a Constituição no PV. O comentário
// que morava aqui dizia o contrário — "Regra estrita: somado UMA ÚNICA VEZ,
// nunca por classe nem por nível" — e não havia documento de design nenhum
// sustentando isso: a função entrou no commit raiz do repositório, a mesma leva
// da camada de prova-de-conceito que esta auditoria vem desfazendo.
//
// Fonte: livro base, capítulo de Classes — "Subindo de Nível: PM aumentam
// conforme classe + atributo-chave", e a ficha de cada classe ("PM por nível:
// 6 PM + atributo-chave"). Multiclasse soma os PM de todas as classes, e cada
// nível é um nível — daí o atributo entrar por nível de CADA classe.
//
// Sem piso por nível aqui: o "mínimo 1" do livro é regra de PV. O que o livro
// diz de PM é que não se fica NEGATIVO, e disso cuida o Math.max final.
export function maxPM(
  classes: { pmPerLevel: number; level: number }[],
  pmAttrMod: number
): number {
  const total = classes.reduce(
    (sum, c) => sum + c.level * (c.pmPerLevel + pmAttrMod),
    0
  );
  return Math.max(0, total);
}

// Nível total do personagem (soma das classes) — útil para proficiência/perícia.
export function totalLevel(classes: { level: number }[]): number {
  return classes.reduce((sum, c) => sum + c.level, 0);
}
