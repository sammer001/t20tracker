// ============================================================
// FAMÍLIAS DE ARMA — ponte entre escolha e catálogo
// ============================================================
// As escolhas de arma (Foco em Arma, Especialização em Arma) são feitas sobre
// uma lista de "tipos" em slug — "machado", "besta" —, não sobre os 44 itens
// do catálogo. Alguns slugs cobrem um item só, outros uma família inteira:
// "machado" são seis armas distintas.
//
// Esta é a única tradução slug → nome de catálogo. Sem ela, o bônus escolhido
// não casa com arma nenhuma: é literalmente o que acontecia antes, com os ids
// `foco-em-arma:<slug>` apontando para o vazio.

import { CREATION_ITEMS } from "./items";

export const WEAPON_FAMILIES: Record<string, string[]> = {
  "espada-longa":      ["Espada Longa"],
  "espada-curta":      ["Espada Curta"],
  "arco-curto":        ["Arco Curto"],
  "arco-longo":        ["Arco Longo"],
  lanca:               ["Lança"],
  adaga:               ["Adaga"],
  "martelo-de-guerra": ["Martelo de Guerra"],
  clava:               ["Clava"],
  "maça":              ["Maça"],
  mangual:             ["Mangual"],
  cajado:              ["Cajado"],
  "faca-de-combate":   ["Faca"],
  alabarda:            ["Alabarda"],
  // Famílias: o slug não nomeia um item, nomeia um tipo.
  machado: [
    "Machadinha", "Machado de Batalha", "Machado de Guerra",
    "Machado Grande", "Machado Anão", "Machado Táurico",
  ],
  besta: ["Besta Leve", "Besta Pesada"],
};

// Rótulo humano do slug, para a UI da escolha.
export function weaponFamilyLabel(slug: string): string {
  const nomes = WEAPON_FAMILIES[slug] ?? [];
  if (nomes.length === 1) return nomes[0];
  if (nomes.length === 0) return slug;
  return `${slug[0].toUpperCase()}${slug.slice(1)} (qualquer)`;
}

// Todo nome citado aqui precisa existir no catálogo — um nome errado é um
// bônus que nunca casa, e falha calada. O teste cobre isto.
export function familyNamesMissingFromCatalog(): string[] {
  return Object.values(WEAPON_FAMILIES)
    .flat()
    .filter((nome) => !CREATION_ITEMS[nome]);
}
