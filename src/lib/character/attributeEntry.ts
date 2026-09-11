// ============================================================
// ENTRADA DE ATRIBUTOS — conversão e limites
// ============================================================
//
// A store guarda atributo em escala D&D (10 = médio) e o motor converte para
// o modificador, que em T20 É o atributo ("Força 2"). Compra por pontos e
// rolagem já faziam essa conversão cada uma do seu jeito; a entrada MANUAL
// (jogador que fechou a ficha fora do app e só quer digitar) precisa da mesma
// conta, então ela mora aqui — uma vez só.

// Escala T20 (o modificador) → score da store/banco.
export const toStoreValue = (t20: number): number => t20 * 2 + 10;

// Score da store/banco → escala T20 (o modificador). Inversa de toStoreValue.
//
// Esta é a ÚNICA definição da fórmula no projeto. Ela já existiu em dois
// lugares: aqui e como `getModifier` em lib/utils/character-calculator.ts —
// duplicada de propósito, para este módulo não depender do motor. Com a
// remoção daquele arquivo (que era o motor legado, de regra D&D 5e), a cópia
// deixou de existir e o motor passou a importar daqui: `lib/character/` não
// cria ciclo com `lib/engine/`, que é o que a duplicação evitava.
export const fromStoreValue = (score: number): number => Math.floor((score - 10) / 2);

// Limites da entrada manual. Não são regra de criação (compra por pontos vai
// de −1 a +4): quem digita já tem o número pronto, pode estar em qualquer
// nível e pode ter recebido bônus fora do app. O teto é o da COLUNA do banco
// (baseStr…baseCha aceitam 1..30 — ver api/characters/[id]/route.ts), que em
// T20 dá −4 a +10.
export const MANUAL_MIN = -4;
export const MANUAL_MAX = 10;

export const clampManual = (t20: number): number =>
  Math.max(MANUAL_MIN, Math.min(MANUAL_MAX, Math.trunc(t20)));

// Texto do input → valor T20, ou null quando ainda não dá para ler um número
// ("", "-", "+"). null = mantém o que estava, sem zerar o campo enquanto a
// pessoa digita.
export function parseManual(raw: string): number | null {
  const t = raw.trim();
  if (t === "" || t === "-" || t === "+" || t === "−") return null;
  const n = Number(t.replace("−", "-"));
  return Number.isFinite(n) ? clampManual(n) : null;
}
