// ─── Vitais na sala ────────────────────────────────────────────
// Lógica pura das barras de PV/PM: percentual, cor e o texto que a sala
// mostra. Os valores vêm do roster (colunas espelhadas pela ficha), então
// aqui não há motor — só como desenhar o que já foi calculado.

export type VitaisDoRoster = {
  current_hp: number | null;
  max_hp: number | null;
  current_pm: number | null;
  max_pm: number | null;
};

/** null quando o personagem não tem teto gravado (ficha nunca salva). */
export function percentual(atual: number | null, max: number | null): number | null {
  if (max === null || max <= 0) return null;
  const valor = atual ?? max;
  return Math.max(0, Math.min(100, (valor / max) * 100));
}

/**
 * PM em branco (`current_pm` null) significa "nunca gastou" — a ficha mostra
 * cheio, e a sala tem que concordar com ela.
 */
export function pmAtual(v: VitaisDoRoster): number | null {
  if (v.max_pm === null) return null;
  return v.current_pm ?? v.max_pm;
}

export type EstadoDeVida = "saudavel" | "ferido" | "grave" | "caido";

/**
 * Faixas da barra de PV. "caído" a 0 ou menos é regra de T20 (o personagem cai
 * inconsciente em 0 e morre em -max), e é a informação que o mestre olha
 * primeiro numa mesa.
 */
export function estadoDeVida(atual: number | null, max: number | null): EstadoDeVida {
  const pct = percentual(atual, max);
  if ((atual ?? 0) <= 0 && max !== null) return "caido";
  if (pct === null) return "saudavel";
  if (pct <= 25) return "grave";
  if (pct <= 60) return "ferido";
  return "saudavel";
}

export const COR_DA_VIDA: Record<EstadoDeVida, string> = {
  saudavel: "bg-ok",
  ferido: "bg-alert1",
  grave: "bg-alert2",
  caido: "bg-inkSoft",
};

/** "12 / 30" — ou "—" pra ficha sem vitais gravados. */
export function textoDeVitais(atual: number | null, max: number | null): string {
  if (max === null) return "—";
  return `${atual ?? max} / ${max}`;
}

/** Soma um delta respeitando os limites que o banco também aplica. */
export function aplicarDelta(
  atual: number | null,
  max: number | null,
  delta: number,
  minimo: number
): number {
  const base = atual ?? max ?? 0;
  const teto = max ?? 0;
  return Math.max(minimo === 0 ? 0 : -teto, Math.min(base + delta, teto));
}
