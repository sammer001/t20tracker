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
