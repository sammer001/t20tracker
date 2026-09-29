// ============================================================
// TORMENTA20 — Tipos TypeScript centrais
// ============================================================

// Sinaliza o quão fiel ao livro uma entrada de dado está — permite a UI
// avisar o jogador e o CI contar pendências (ver docs/content-gaps.md e
// scripts/check-content-completeness.ts). Ausente == "complete" (default
// não-regressivo: entradas antigas sem o campo não viram "incompletas").
export type ContentCompleteness = "complete" | "partial" | "placeholder";

// A T20_LEVEL_TABLE morava aqui, com 20 linhas e o comentário "Fonte:
// Tormenta20 Livro Básico, pág. 32". Não era do T20: carregava o
// `proficiencyBonus` do D&D 5e (2/2/2/2/3/3/3/3/4/4…) e um `featuresUnlocked`
// com nomes de recursos que também são de D&D — "Especialização", "Melhoria
// de Atributo", "Ataque Extra", "Maestria" —, exibidos na ficha sob "Marcos
// do Nível".
//
// Em T20 o que se ganha por nível vem da tabela de progressão de CADA CLASSE,
// que o app já tem em lib/data/classes e exibe via getClassAbilities. O único
// número que progride por nível de personagem é o bônus de treinamento de
// perícia, implementado em `trainingBonus` (lib/engine/grants.ts).

// ─── Slots de equipamento ─────────────────────────────────
export type EquipmentSlot =
  | "mainHand"
  | "offHand"
  | "armor"
  | "head"
  | "neck"
  | "ringLeft"
  | "ringRight"
  | "boots"
  | "gloves"
  | "belt";

export const EQUIPMENT_SLOTS: { id: EquipmentSlot; label: string }[] = [
  { id: "head",      label: "Cabeça"       },
  { id: "neck",      label: "Pescoço"      },
  { id: "mainHand",  label: "Mão Principal"},
  { id: "offHand",   label: "Mão Secundária"},
  { id: "armor",     label: "Armadura"     },
  { id: "ringLeft",  label: "Anel Esq."    },
  { id: "ringRight", label: "Anel Dir."    },
  { id: "gloves",    label: "Luvas"        },
  { id: "belt",      label: "Cinto"        },
  { id: "boots",     label: "Botas"        },
];

// ─── Atributos ────────────────────────────────────────────
export interface Attributes {
  str: number; // Força
  dex: number; // Destreza
  con: number; // Constituição
  int: number; // Inteligência
  wis: number; // Sabedoria
  cha: number; // Carisma
}

export type AttributeKey = keyof Attributes;

export type CreatureType =
  | "Humanoide"
  | "Monstro"
  | "Construto"
  | "Morto-Vivo"
  | "Espírito"
  | "Planta"
  | "Animal"
  | "Aberração";

export type SizeCategory =
  | "Minúsculo"
  | "Pequeno"
  | "Médio"
  | "Grande"
  | "Enorme"
  | "Colossal";

// Os quatro tamanhos que uma raça jogável pode ter — o subconjunto de
// SizeCategory que o motor conhece (SIZE_MODIFIER em constants/sizes.ts).
// Mora aqui, e não em constants/, porque o contrato de grants (Predicate
// `sizeIs`) precisa dele, e tipos não importam de lib/.
export type Size = Extract<SizeCategory, "Minúsculo" | "Pequeno" | "Médio" | "Grande">;

export const ATTRIBUTE_LABELS: Record<AttributeKey, string> = {
  str: "Força",
  dex: "Destreza",
  con: "Constituição",
  int: "Inteligência",
  wis: "Sabedoria",
  cha: "Carisma",
};

// ─── Entidades do domínio ─────────────────────────────────
export interface Race {
  id: string;
  name: string;
  description: string;
  strBonus: number;
  dexBonus: number;
  conBonus: number;
  intBonus: number;
  wisBonus: number;
  chaBonus: number;
  specialAbilities: SpecialAbility[];
  // Bônus raciais flexíveis (Humano: 3 livres; Lefou: 3 livres exceto CAR)
  flexibleAttrCount: number;
  restrictedAttrs: AttributeKey[];
  supplementSource: string;
  creatureType: CreatureType;
  size: SizeCategory;
}

export interface SpecialAbility {
  name: string;
  description: string;
  type: "passive" | "active" | "reaction";
}

export interface Class {
  id: string;
  name: string;
  description: string;
  hitDie: string;
  primaryAttribute: AttributeKey;
  // IDs de Proficiency (ver lib/constants/proficiencies.ts). Apenas
  // referências — o dicionário é um módulo independente (pró-Homebrew).
  proficiencies: string[];
  levelFeatures: Record<number, string[]>;
  initialHp: number;
  hpPerLevel: number;
  initialMana: number;
  manaPerLevel: number;
  // Perícias da classe
  fixedSkills: string[];           // concedidas automaticamente
  classSkills: string[];           // lista disponível para escolha
  flexibleSkillChoices: number;    // base de escolhas (+ mod INT)
  // Equipamento inicial de criação
  initialEquipment: string[];      // nomes dos itens do kit inicial
  supplementSource: string;
  isCaster?: boolean;              // true se a classe conjura magias
}

// ─── Panteão ──────────────────────────────────────────────
export interface God {
  id: string;
  name: string;
  description: string;
  domain: string;
  strBonus: number;
  dexBonus: number;
  conBonus: number;
  intBonus: number;
  wisBonus: number;
  chaBonus: number;
  divinePower?: string;
  supplementSource: string;
}

export interface Item {
  id: string;
  name: string;
  description: string;
  itemType: "weapon" | "armor" | "accessory" | "consumable" | "misc";
  equipmentSlot?: EquipmentSlot;
  strBonus: number;
  dexBonus: number;
  conBonus: number;
  intBonus: number;
  wisBonus: number;
  chaBonus: number;
  acBonus: number;
  attackBonus: number;
  damageDice?: string;
  properties: Record<string, unknown>;
  supplementSource: string;
  // Características dinâmicas (IDs do dicionário lib/constants/itemTraits.ts).
  // Substituem as antigas flags isLight/isRanged/isTwoHanded/isVersatile.
  traits?: string[];
}

// ─── Empunhadura de armas ─────────────────────────────────
// Fonte de uso real: lib/constants/items.ts → WeaponGrip.
// Reexposto aqui para a camada de domínio/persistência (Item).
export type WeaponGrip = "1H" | "2H";

// Representa uma arma equipada *com* a forma de empunhadura escolhida.
// Útil quando a mão principal precisa carregar item + grip juntos
// (ex.: serialização para o banco). Na store a grip é mantida num
// campo plano `mainHandGrip` para evitar special-casing do slot.
export interface EquippedWeapon {
  item: Item;
  grip: WeaponGrip;
}

export interface InventoryItem {
  id: string; // ID do CharacterInventory
  item: Item;
  quantity: number;
  isEquipped: boolean;
  equippedSlot?: EquipmentSlot;
}

export interface CharacterClass {
  id: string;
  class: Class;
  classLevel: number;
}

export interface Character {
  id: string;
  userId: string;
  name: string;
  level: number;
  race: Race;
  classes: CharacterClass[];
  god?: God;
  baseStr: number;
  baseDex: number;
  baseCon: number;
  baseInt: number;
  baseWis: number;
  baseCha: number;
  currentHp: number;
  maxHp: number;
  // Play-state de PM. null = nunca gastou (a ficha mostra cheio).
  currentPm?: number | null;
  maxPm?: number;
  avatarUrl?: string;
  inventory: InventoryItem[];
  notes: Record<string, string>;
  isPublic: boolean;
}

// Os tipos CharacterStats, BonusBreakdown e T20CharacterStats viviam aqui: a
// saída do hook useCharacterStats, o motor legado. Foram removidos junto com
// ele — descreviam conceitos de D&D 5e (proficiencyBonus, armorClass,
// attackBonus) e um PV calculado por média de dado de vida. O que a ficha
// consome hoje é DerivedCharacter, de lib/engine/character.
