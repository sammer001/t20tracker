// Multiplica a QUANTIDADE de dados de uma notação (crítico T20 dobra/triplica
// os dados, não o modificador fixo): "1d8+2" ×2 -> "2d8+2".
export function critDice(formula: string, mult: number): string {
  return formula.replace(/(\d*)d(\d+)/i, (_, qty, sides) => `${(qty ? parseInt(qty, 10) : 1) * mult}d${sides}`);
}

// Um d20 honesto. Vive AQUI, e não no corpo de um componente, por dois
// motivos: estava repetido em cinco lugares, e `Math.random()` chamado dentro
// de uma função declarada no corpo de um componente é impuro em escopo de
// render — o que o react-hooks/purity acusa, com razão, mesmo quando a função
// só é chamada de um handler.
export function rollD20(): number {
  return 1 + Math.floor(Math.random() * 20);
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
