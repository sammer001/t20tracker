// Multiplica a QUANTIDADE de dados de uma notação (crítico T20 dobra/triplica
// os dados, não o modificador fixo): "1d8+2" ×2 -> "2d8+2".
export function critDice(formula: string, mult: number): string {
  return formula.replace(/(\d*)d(\d+)/i, (_, qty, sides) => `${(qty ? parseInt(qty, 10) : 1) * mult}d${sides}`);
}

// Soma dano por círculo (spell.damage.perCircle): dado base + N passos do
// mesmo dado ("1d6" + 2× "1d6" -> "3d6"). Só escala quando base e perCircle
// usam o mesmo lado de dado — defensivo contra dado incompatível, não porque
// isso deva acontecer no catálogo.
export function scaleDiceByCircle(base: string, perCircle: string, steps: number): string {
  if (steps <= 0) return base;
  const baseM = base.match(/^(\d*)d(\d+)([+-]\d+)?$/i);
  const perM = perCircle.match(/^(\d*)d(\d+)$/i);
  if (!baseM || !perM || baseM[2] !== perM[2]) return base;
  const baseCount = baseM[1] ? parseInt(baseM[1], 10) : 1;
  const perCount = perM[1] ? parseInt(perM[1], 10) : 1;
  return `${baseCount + perCount * steps}d${baseM[2]}${baseM[3] ?? ""}`;
}

// Rola uma fórmula simples de dados T20: "NdM", "NdM+K" ou "NdM-K".
export function rollFormula(formula: string): { rolls: number[]; flat: number; total: number } {
  const m = formula.trim().match(/^(\d*)d(\d+)\s*(?:([+-])\s*(\d+))?$/i);
  if (!m) return { rolls: [], flat: 0, total: 0 };
  const count = m[1] ? parseInt(m[1], 10) : 1;
  const sides = parseInt(m[2], 10);
  const flat = m[3] ? parseInt(m[4], 10) * (m[3] === "-" ? -1 : 1) : 0;
  const rolls = Array.from({ length: count }, () => 1 + Math.floor(Math.random() * sides));
  const total = rolls.reduce((s, r) => s + r, 0) + flat;
  return { rolls, flat, total };
}

// ─── Rolagem livre ────────────────────────────────────────────
// O mestre pede "rola um d6" e isso não é perícia, ataque nem dano de nada
// cadastrado — sem um lugar pra isso, a pessoa sai do app pra rolar em outra
// aba. Os lados são os dados usados em T20 (o d100 sai de um d100 direto, que
// é o mesmo resultado de 1d10 dezena + 1d10 unidade).
export const DICE_SIDES = [4, 6, 8, 10, 12, 20, 100] as const;
export type DieSides = (typeof DICE_SIDES)[number];

export const DICE_MAX_COUNT = 20;
export const DICE_MOD_LIMIT = 30;

export function diceNotation(count: number, sides: number, modifier: number): string {
  const mod = modifier > 0 ? `+${modifier}` : modifier < 0 ? `${modifier}` : "";
  return `${count}d${sides}${mod}`;
}

// Rola NdM ± K. Uma casca sobre rollFormula (a mesma conta que dano de arma e
// de magia já usam) — dois RNGs para a mesma coisa é como eles divergem.
export function rollDice(
  count: number,
  sides: number,
  modifier: number
): { rolls: number[]; flat: number; total: number; notation: string } {
  const n = Math.max(1, Math.min(DICE_MAX_COUNT, Math.trunc(count)));
  const mod = Math.max(-DICE_MOD_LIMIT, Math.min(DICE_MOD_LIMIT, Math.trunc(modifier)));
  const notation = diceNotation(n, sides, mod);
  return { ...rollFormula(notation), notation };
}

// ─── d20 ──────────────────────────────────────────────────────
// O teste de d20 é a rolagem mais comum do sistema: perícia, ataque, manobra,
// conjuração. A expressão vivia escrita à mão em cinco lugares — uma vez em
// SkillsRollPanel (já extraída num helper local) e quatro INLINE dentro do
// FloatingRollDock. Cinco cópias do mesmo RNG é como eles divergem, que é o
// mesmo argumento que `rollDice` já fazia logo acima.
//
// Vive no escopo do módulo, e não dentro do componente, de propósito: uma
// chamada a Math.random() no corpo de um componente é impureza em tempo de
// render aos olhos do React Compiler — e era exatamente o que
// `react-hooks/purity` acusava nas quatro cópias do dock.
export function rollD20(): number {
  return 1 + Math.floor(Math.random() * 20);
}
