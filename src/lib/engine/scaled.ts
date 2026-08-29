// ============================================================
// VALOR ESCALÁVEL — nível, patamar, faixas e escalas por atributo
// ============================================================
//
// Tudo o que transforma "quanto vale isto no nível N" num número, sem tocar em
// ResolvedGrants. Fica em módulo próprio para que os handlers (engine/handlers)
// possam importar sem ciclo com o resolvedor.

import type { AttrKey, Scaled } from "../../types/grants";

// Escala um valor "base + perLevel × (nível − 1)" (regra dos grants perLevel).
// ex.: Anão "+3 PV no 1º nível e +1 por nível" → scalePerLevel(3, 1, level).
export function scalePerLevel(base: number, perLevel: number, level: number): number {
  return base + perLevel * Math.max(0, level - 1);
}

// Patamar de poder em T20 a partir do nível:
//   Iniciante (1–4) = 1 · Veterano (5–10) = 2 · Campeão (11–16) = 3 · Lenda (17–20) = 4.
// Usado por grants 'pm' com perPatamar (ex.: Paladino do "Bem": +2 PM por patamar).
export function tierOf(level: number): 1 | 2 | 3 | 4 {
  if (level >= 17) return 4;
  if (level >= 11) return 3;
  if (level >= 5) return 2;
  return 1;
}

// ─── Faixas por nível ─────────────────────────────────────────
// Vale a MAIOR faixa cujo `min` o personagem já alcançou. É o padrão dos
// degraus do livro ("+1; no 7º nível +2; no 15º nível +3", "1d6 … 2d10"),
// e aparecia copiado em cinco lugares — Scaled.byLevel, damageDice, healing,
// unarmedDamage e o resumo de grant da ficha —, sempre como
// `[...arr].filter().sort()[0]`: duas alocações e um sort O(n log n) para
// achar um máximo, no caminho quente de cada re-resolução.
//
// Um único percurso resolve. `>` estrito preserva o desempate do sort estável
// que isto substitui: entre faixas de `min` igual, vence a PRIMEIRA declarada.
export function pickByLevel<T extends { min: number }>(
  faixas: readonly T[],
  level: number
): T | undefined {
  let melhor: T | undefined;
  for (const f of faixas ?? []) {
    // Faixa null/malformada em dado de fora: ignora em vez de derrubar.
    if (f === null || typeof f !== "object" || typeof f.min !== "number") continue;
    if (level >= f.min && (melhor === undefined || f.min > melhor.min)) melhor = f;
  }
  return melhor;
}

// ─── Valor escalável (Parte C) ────────────────────────────────
// number → constante. objeto → base + porNivel×nível + porPatamar×patamar.
//
// O caso `{ attr }` ("soma sua Sabedoria no total de PM") NÃO tem valor aqui:
// os modificadores finais só existem depois deste passo. A versão anterior
// devolvia 0 para ele — um número perfeitamente plausível —, e cabia a quem
// chamava lembrar de também chamar `attrScalingOf` e guardar o recado para o
// pipeline. Quem esquecia não recebia erro nenhum: o valor simplesmente sumia.
// E alguém esqueceu — a ficha imprimia "+0 Defesa" para a Insolência e o
// "+0 Iniciativa" do Bucaneiro, e um situacional feito só desses grants somava
// 0 e era descartado antes de chegar à tela.
//
// A união etiquetada tira a escolha das mãos de quem chama: não dá para somar
// um ScaledResult sem antes dizer o que fazer com o caso adiado.
//
// categoryCounts (default {}) resolve `porOutroPoderDaCategoria` — chamadores
// que não passam contagem (ex.: preview de grant avulso na UI) recebem 0.
export type ScaledResult =
  | { kind: "value"; n: number }
  | { kind: "deferred"; attr: AttrKey; capByLevel: boolean };

export function evalScaled(
  v: Scaled,
  level: number,
  categoryCounts: Record<string, number> = {}
): ScaledResult {
  if (typeof v === "number") return { kind: "value", n: v };
  // `v` é tipado como Scaled, mas chega de JSON: ficha salva por outra versão,
  // conteúdo de homebrew, resposta de API. Se não for número nem objeto, o
  // `in` abaixo lançaria — e como `evalScaled` roda dentro de deriveCharacter,
  // que roda a cada render, um `"value": "muito"` numa linha de dado derrubaria
  // a ficha inteira. Vale 0, que é o mesmo que o motor faz com um Scaled cujo
  // formato ele não reconhece.
  if (v === null || typeof v !== "object") return { kind: "value", n: 0 };
  if ("attr" in v) return { kind: "deferred", attr: v.attr, capByLevel: false };
  if ("attrCappedByLevel" in v)
    return { kind: "deferred", attr: v.attrCappedByLevel, capByLevel: true };
  if ("byLevel" in v) return { kind: "value", n: pickByLevel(v.byLevel, level)?.value ?? 0 };
  if ("porOutroPoderDaCategoria" in v) {
    const { category, per, value, base } = v.porOutroPoderDaCategoria;
    const outros = Math.max(0, (categoryCounts[category] ?? 0) - 1);
    return { kind: "value", n: (base ?? 0) + Math.floor(outros / per) * value };
  }
  return {
    kind: "value",
    n: (v.base ?? 0) + (v.porNivel ?? 0) * level + (v.porPatamar ?? 0) * tierOf(level),
  };
}

// Fecha um valor adiado agora que os modificadores finais existem.
// `capByLevel` = min(mod, nível) — "soma seu Carisma na Defesa, limitado pelo
// seu nível" (Insolência, Autoconfiança, Braços Calejados). A regra estava
// escrita três vezes em character.ts e faltava na ficha; aqui é uma só.
export function attrScaleValue(
  s: { attr: AttrKey; capByLevel: boolean },
  modifiers: Record<AttrKey, number>,
  level: number
): number {
  const m = modifiers[s.attr];
  return s.capByLevel ? Math.min(m, level) : m;
}

// Valor de EXIBIÇÃO de um Scaled: o adiado deixa de valer 0 porque quem exibe
// já tem os modificadores finais na mão. É o que a ficha deve usar — ver o
// comentário de evalScaled sobre o "+0 Defesa".
export function scaledDisplayValue(
  v: Scaled,
  level: number,
  categoryCounts: Record<string, number>,
  modifiers: Record<AttrKey, number>
): number {
  const r = evalScaled(v, level, categoryCounts);
  return r.kind === "value" ? r.n : attrScaleValue(r, modifiers, level);
}

