// ============================================================
// ORÇAMENTO DE MAGIAS INICIAIS POR CLASSE
// ============================================================
//
// Uma tabela de dez entradas e duas funções de uma linha. Moravam dentro de
// spells.ts, junto das 271 KB do catálogo de magias (arcanas + divinas).
//
// O store da ficha importava `getSpellBudget` de lá — e o store é o hub que
// QUALQUER componente de ficha importa. O resultado: uma carteira de tibares
// baixava o catálogo de magias inteiro. Saber QUANTAS magias uma classe começa
// sabendo não exige saber QUAIS magias existem.
//
// spells.ts reexporta daqui, então nada quebra para quem já importava de lá.

// ─── Orçamento de magias iniciais por classe ──────────────────
const CLASS_SPELL_BUDGET: Record<string, number> = {
  "Arcanista":  3,
  "Bardo":      2,
  "Clérigo":    3,
  "Druida":     2,
  // ── Heróis de Arton — variantes conjuradoras ──────────────────
  // Sem entrada aqui, isSpellcaster() nunca era true pra elas, e o wizard
  // pulava direto o passo de Grimório — a classe virava "conjuradora sem
  // como escolher magia nenhuma".
  "Ermitão":         2, // "Magias. Como o druida básico."
  "Magimarcialista": 2, // "Magias. Como o bardo básico."
  "Necromante":      3, // "Magias. Como o arcanista básico."
  "Ventanista":      2, // "Você começa com duas magias de 1º círculo."
  // Usurpador FICA DE FORA de propósito: por regra, ele nunca tem magias
  // conhecidas (nem no início, nem ganhando nível) — lança qualquer magia
  // divina de circulo acessível na hora, arriscando um teste de Enganação
  // (Usurpar). Um orçamento de "magias conhecidas" misrepresentaria a
  // classe; o grimório fixo do wizard não é o mecanismo certo pra ela.
};

export function getSpellBudget(className: string): number {
  return CLASS_SPELL_BUDGET[className] ?? 0;
}

export function isSpellcaster(className: string): boolean {
  return getSpellBudget(className) > 0;
}

