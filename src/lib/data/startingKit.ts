// ============================================================
// KIT INICIAL DE NÍVEL 1 — modelado em GRANTS (Parte 2)
// ============================================================
//
// Um kit compartilhado, sem if (classe===...). A "exceção" do Arcanista
// (começa sem armadura) é EMERGENTE da proficiência: ele não tem 'light-armor'
// → o conditional 'proficiente-armadura-leve' é falso → a escolha de armadura
// simplesmente não aparece. Mesmo padrão para marcial/brunea/escudo.
//
// Os `choice` viram dropdowns no passo de equipamento; os `conditional` são
// avaliados pelo motor (lib/engine/conditions.ts) a partir das proficiências
// derivadas do personagem.

import type { Grant } from "../../types/grants";
import { CREATION_ITEMS } from "../constants/items";

// Filtra o CATÁLOGO por categoria de arma (popula os dropdowns).
export function weaponsByCategory(cat: "simples" | "marcial"): string[] {
  return Object.values(CREATION_ITEMS)
    .filter((i) => i.category === "weapon" && i.weaponCategory === cat)
    .map((i) => i.name);
}

export const LIGHT_ARMOR_OPTIONS = ["Armadura de Couro", "Couro Batido", "Gibão de Peles"];
export const HEAVY_ARMOR_OPTIONS = ["Brunea"];
export const FIXED_KIT_ITEMS = ["Mochila", "Saco de Dormir", "Traje de Viajante"];
export const KIT_SHIELD = "Escudo Leve";

// Choice ids estáveis do kit (usados pelos dropdowns e pela serialização).
export const KIT_CHOICE = {
  armaSimples: "kit:arma-simples",
  armaMarcial: "kit:arma-marcial",
  armadura: "kit:armadura",
  brunea: "kit:brunea",
} as const;

const item = (name: string): Grant => ({ type: "item", itemId: name });
const weaponChoice = (choiceId: string, cat: "simples" | "marcial"): Grant => ({
  type: "choice",
  choiceId,
  pick: 1,
  options: weaponsByCategory(cat).map(item),
});
const armorChoice = (choiceId: string, options: string[]): Grant => ({
  type: "choice",
  choiceId,
  pick: 1,
  options: options.map(item),
});

export const STARTING_KIT_GRANTS: Grant[] = [
  // Fixos (todos)
  ...FIXED_KIT_ITEMS.map(item),
  // Arma simples — todos escolhem 1
  weaponChoice(KIT_CHOICE.armaSimples, "simples"),
  // Arma marcial — só com proficiência marcial
  {
    type: "conditional",
    when: "proficiente-armas-marciais",
    grants: [weaponChoice(KIT_CHOICE.armaMarcial, "marcial")],
  },
  // Armadura leve — couro / couro batido / gibão (Arcanista não dispara)
  {
    type: "conditional",
    when: "proficiente-armadura-leve",
    grants: [armorChoice(KIT_CHOICE.armadura, LIGHT_ARMOR_OPTIONS)],
  },
  // Brunea (pesada) — só com proficiência pesada
  {
    type: "conditional",
    when: "proficiente-armadura-pesada",
    grants: [armorChoice(KIT_CHOICE.brunea, HEAVY_ARMOR_OPTIONS)],
  },
  // Escudo leve — concedido AUTOMATICAMENTE quando proficiente (item, não choice)
  {
    type: "conditional",
    when: "proficiente-escudo",
    grants: [item(KIT_SHIELD)],
  },
];
