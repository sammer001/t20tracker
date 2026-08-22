// ============================================================
// PASSOS DE DANO — tabela do livro (Equipamento, "Passos de Dano")
// ============================================================
// "Aumenta o dano em um passo" aparece em poder, item e tamanho de criatura.
// NÃO é uma escada linear de dados: a tabela é uma MATRIZ, e o resultado
// depende do dado BASE da arma, não só do dado atual.
//
//   base 1d10, +1 passo → 1d12
//   base 1d12, +1 passo → 3d6      (e não 2d6, nem 1d20)
//
// Por isso a busca é por LINHA (a coluna "Normal"), e não por posição numa
// lista ordenada. Achatar isso numa escada só daria a resposta certa no meio
// da tabela.

// Cada linha do livro: os dados equivalentes na coluna "Normal" e o resultado
// para cada deslocamento de −2 a +3. O livro não define além dessa faixa.
interface Linha {
  normal: string[];
  passos: Record<number, string>;
}

const TABELA: Linha[] = [
  { normal: ["1d3"],                 passos: { [-2]: "1",    [-1]: "1d2",  0: "1d3",  1: "1d4",  2: "1d6",  3: "1d8"  } },
  { normal: ["1d4"],                 passos: { [-2]: "1d2",  [-1]: "1d3",  0: "1d4",  1: "1d6",  2: "1d8",  3: "1d10" } },
  { normal: ["1d6"],                 passos: { [-2]: "1d3",  [-1]: "1d4",  0: "1d6",  1: "1d8",  2: "1d10", 3: "1d12" } },
  { normal: ["1d8", "2d4"],          passos: { [-2]: "1d4",  [-1]: "1d6",  0: "1d8",  1: "1d10", 2: "1d12", 3: "3d6"  } },
  { normal: ["1d10"],                passos: { [-2]: "1d6",  [-1]: "1d8",  0: "1d10", 1: "1d12", 2: "3d6",  3: "4d6"  } },
  { normal: ["1d12", "2d6", "3d4"],  passos: { [-2]: "1d8",  [-1]: "1d10", 0: "1d12", 1: "3d6",  2: "4d6",  3: "4d8"  } },
  { normal: ["2d8"],                 passos: { [-2]: "1d10", [-1]: "2d6",  0: "2d8",  1: "3d8",  2: "4d8",  3: "4d10" } },
  { normal: ["2d10"],                passos: { [-2]: "2d6",  [-1]: "2d8",  0: "2d10", 1: "3d10", 2: "4d10", 3: "4d12" } },
];

export const PASSO_MIN = -2;
export const PASSO_MAX = 3;

// Separa "1d8+2" em dado e sufixo, para o modificador fixo sobreviver ao passo.
function partes(formula: string): { dado: string; resto: string } {
  const m = formula.trim().match(/^(\d*d\d+)(.*)$/i);
  return m ? { dado: m[1], resto: m[2] } : { dado: formula.trim(), resto: "" };
}

// Move a notação `steps` passos na tabela. Dado fora da tabela (ou passo 0)
// volta inalterado — melhor não mexer do que inventar um degrau.
export function stepDamage(formula: string, steps: number): string {
  if (steps === 0) return formula;
  const { dado, resto } = partes(formula);
  const linha = TABELA.find((l) => l.normal.includes(dado));
  if (!linha) return formula;
  const alvo = Math.max(PASSO_MIN, Math.min(PASSO_MAX, steps));
  const novo = linha.passos[alvo];
  return novo ? `${novo}${resto}` : formula;
}

// A tabela cobre este dado? Útil para avisar em vez de silenciar.
export function temPassos(formula: string): boolean {
  return TABELA.some((l) => l.normal.includes(partes(formula).dado));
}
