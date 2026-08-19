// ============================================================
// TORMENTA20 — Dicionário de Proficiências
// ============================================================
//
// Módulo INDEPENDENTE das classes (preparando terreno para Homebrew):
// as classes apenas referenciam IDs; este arquivo é a fonte da verdade.
// Um futuro editor da comunidade pode adicionar entradas aqui sem tocar
// na modelagem das classes.

import { classSlug } from "./classAbilities";

export type ProficiencyIcon = "weapon" | "armor" | "shield";

export interface Proficiency {
  id: string;
  name: string;
  description: string;
  iconType: ProficiencyIcon;
}

// ─── Base de dados central ────────────────────────────────────
export const PROFICIENCIES: Proficiency[] = [
  {
    id: "simple-weapons",
    name: "Armas Simples",
    description:
      "Armas de uso comum, como adagas, clavas, lanças e bordões. Não exigem treinamento marcial — qualquer aventureiro pode empunhá-las sem penalidade.",
    iconType: "weapon",
  },
  {
    id: "martial-weapons",
    name: "Armas Marciais",
    description:
      "Armas de guerra, como espadas longas, machados e arcos. Sem proficiência, você não soma seu bônus de ataque ao usá-las.",
    iconType: "weapon",
  },
  {
    id: "firearms",
    name: "Armas de Fogo",
    description:
      "Pistolas e bacamartes da Era da Pólvora. Raras e poderosas; sem proficiência, dispará-las é arriscado e impreciso.",
    iconType: "weapon",
  },
  {
    id: "light-armor",
    name: "Armaduras Leves",
    description:
      "Couro, couro batido e similares. Permitem somar a Destreza à Defesa e não atrapalham a maioria das ações.",
    iconType: "armor",
  },
  {
    id: "heavy-armor",
    name: "Armaduras Pesadas",
    description:
      "Cota de malha, brunea e armaduras de placas. Oferecem grande proteção, mas sem treino impõem penalidades a testes e ao deslocamento.",
    iconType: "armor",
  },
  {
    id: "shields",
    name: "Escudos",
    description:
      "Broquéis e escudos pesados. Concedem bônus de Defesa quando empunhados; sem proficiência, você sofre penalidade nos ataques.",
    iconType: "shield",
  },
];

// Índice por ID para cruzamento O(1) a partir dos arrays de IDs.
export const PROFICIENCY_BY_ID: Record<string, Proficiency> = Object.fromEntries(
  PROFICIENCIES.map((p) => [p.id, p])
);

// Resolve uma lista de IDs em objetos Proficiency, ignorando IDs órfãos
// (ex.: homebrew removido) sem quebrar a renderização.
export function getProficiencies(ids: string[]): Proficiency[] {
  return ids
    .map((id) => PROFICIENCY_BY_ID[id])
    .filter((p): p is Proficiency => p !== undefined);
}

// ─── Proficiências por classe (mock, indexado pelo slug do nome) ──
// As classes "mockadas" referenciam apenas IDs — nada de regra hardcoded.
export const CLASS_PROFICIENCIES: Record<string, string[]> = {
  arcanista: ["simple-weapons", "light-armor"],
  barbaro: ["simple-weapons", "light-armor", "martial-weapons", "shields"],
  bardo: ["simple-weapons", "light-armor", "martial-weapons"],
  bucaneiro: ["simple-weapons", "light-armor", "martial-weapons"],
  cacador: ["simple-weapons", "light-armor", "martial-weapons", "shields"],
  cavaleiro: ["simple-weapons", "light-armor", "martial-weapons", "heavy-armor", "shields"],
  clerigo: ["simple-weapons", "light-armor", "heavy-armor", "shields"],
  druida: ["simple-weapons", "light-armor", "shields"],
  guerreiro: ["simple-weapons", "martial-weapons", "light-armor", "heavy-armor", "shields"],
  inventor: ["simple-weapons", "light-armor"],
  ladino: ["simple-weapons", "light-armor"],
  lutador: ["simple-weapons", "light-armor"],
  nobre: ["simple-weapons", "light-armor"],
  paladino: ["simple-weapons", "light-armor", "martial-weapons", "heavy-armor", "shields"],
};

export function getClassProficiencyIds(className: string | undefined): string[] {
  if (!className) return [];
  return CLASS_PROFICIENCIES[classSlug(className)] ?? [];
}
