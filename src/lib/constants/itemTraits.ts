// ============================================================
// TORMENTA20 — Dicionário de Traits (Características de Item)
// ============================================================
//
// Módulo INDEPENDENTE dos itens (engine modular, pró-Homebrew):
// itens guardam apenas IDs de trait; este arquivo é a fonte da verdade.
// Substitui as antigas flags booleanas (isLight, isVersatile, …) por
// um sistema de tags escalável.

// effectType é opcional e serve de gancho para automações futuras
// (ex.: aplicar regra de empunhadura, dano à distância, etc.).
export type TraitEffectType = "handling" | "offense" | "ranged" | "divine";

export interface ItemTrait {
  id: string;
  name: string;
  description: string;
  effectType?: TraitEffectType;
}

// ─── Base de dados central ────────────────────────────────────
export const ITEM_TRAITS: ItemTrait[] = [
  {
    id: "leve",
    name: "Leve",
    description:
      "Arma leve e equilibrada. Pode ser empunhada na mão secundária e, em combate, usada com Força ou Destreza.",
    effectType: "handling",
  },
  {
    id: "versatil",
    name: "Versátil",
    description:
      "Pode ser empunhada com uma ou duas mãos. Empunhada com as duas mãos, aumenta o dado de dano.",
    effectType: "handling",
  },
  {
    id: "duas-maos",
    name: "Duas Mãos",
    description:
      "Exige ambas as mãos para ser usada, ocupando também a mão secundária enquanto estiver equipada.",
    effectType: "handling",
  },
  {
    id: "finesse",
    name: "Ágil",
    description:
      "Você pode usar seu modificador de Destreza no lugar de Força nas rolagens de ataque e de dano desta arma.",
    effectType: "offense",
  },
  {
    id: "distancia",
    name: "Distância",
    description:
      "Arma de ataque à distância. Ocupa o slot de arma à distância e requer munição apropriada para disparar.",
    effectType: "ranged",
  },
  {
    id: "arremesso",
    name: "Arremesso",
    description:
      "Pode ser arremessada contra um alvo para causar dano à distância sem sofrer penalidade de ataque.",
    effectType: "ranged",
  },
  {
    id: "holy-symbol",
    name: "Símbolo Sagrado",
    description:
      "Emblema da divindade do devoto. Necessário para ativar os poderes concedidos e conjurar magias divinas — sem ele, a devoção fica inerte.",
    effectType: "divine",
  },
  {
    id: "foco",
    name: "Foco",
    description:
      "Implemento de conjuração (símbolo sagrado, grimório, instrumento e afins). Pode ser empunhado na mão secundária para canalizar magias.",
    effectType: "divine",
  },
  {
    id: "adaptavel",
    name: "Adaptável",
    description:
      "Uma arma de uma mão com esta habilidade pode ser usada com as duas mãos para aumentar seu dano em um passo.",
    effectType: "handling",
  },
  {
    id: "alongada",
    name: "Alongada",
    description:
      "Dobra o alcance natural do atacante, mas não permite atacar um adversário adjacente.",
    effectType: "offense",
  },
  {
    id: "desbalanceada",
    name: "Desbalanceada",
    description: "Impõe uma penalidade de –2 em testes de ataque.",
    effectType: "offense",
  },
  {
    id: "ocultavel",
    name: "Ocultável",
    description:
      "O tamanho e/ou formato da arma tornam mais fácil escondê-la: +5 em testes de Ladinagem para ocultá-la.",
    effectType: "handling",
  },
  {
    id: "surpreendente",
    name: "Surpreendente",
    description:
      "Uma vez por cena, se você sacar a arma como ação livre e usá-la para atacar no mesmo turno, o oponente fica desprevenido contra esse ataque.",
    effectType: "offense",
  },
  {
    id: "dupla",
    name: "Dupla",
    description:
      "Pode ser usada com Estilo de Duas Armas (e poderes similares) para fazer ataques adicionais, como se fosse uma arma de uma mão e uma arma leve. Cada \"ponta\" conta como uma arma separada para efeitos de melhorias e encantos.",
    effectType: "offense",
  },
];

// Índice por ID para cruzamento O(1).
export const TRAIT_BY_ID: Record<string, ItemTrait> = Object.fromEntries(
  ITEM_TRAITS.map((t) => [t.id, t])
);

// Resolve IDs em objetos ItemTrait, ignorando IDs órfãos (homebrew removido).
export function getTraits(ids?: string[]): ItemTrait[] {
  if (!ids) return [];
  return ids
    .map((id) => TRAIT_BY_ID[id])
    .filter((t): t is ItemTrait => t !== undefined);
}

// Helper de checagem (legível e centralizado) usado pela lógica de slots.
export function hasTrait(traits: string[] | undefined, id: string): boolean {
  return traits?.includes(id) ?? false;
}
