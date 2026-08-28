// ============================================================
// TORMENTA20 — Tipos TypeScript centrais
// ============================================================

// Sinaliza o quão fiel ao livro uma entrada de dado está — permite a UI
// avisar o jogador e o CI contar pendências (ver docs/content-gaps.md e
// scripts/check-content-completeness.ts). Ausente == "complete" (default
// não-regressivo: entradas antigas sem o campo não viram "incompletas").
export type ContentCompleteness = "complete" | "partial" | "placeholder";

// ─── Tabela de Progressão de Nível (T20 oficial) ───────────
// Fonte: Tormenta20 Livro Básico, pág. 32
export const T20_LEVEL_TABLE: Record<number, LevelProgression> = {
  1:  { proficiencyBonus: 2, featuresUnlocked: ["Habilidade de Classe 1"] },
  2:  { proficiencyBonus: 2, featuresUnlocked: ["Habilidade de Classe 2"] },
  3:  { proficiencyBonus: 2, featuresUnlocked: ["Especialização"] },
  4:  { proficiencyBonus: 2, featuresUnlocked: ["Melhoria de Atributo"] },
  5:  { proficiencyBonus: 3, featuresUnlocked: ["Ataque Extra"] },
  6:  { proficiencyBonus: 3, featuresUnlocked: ["Habilidade de Classe 3"] },
  7:  { proficiencyBonus: 3, featuresUnlocked: ["Habilidade de Classe 4"] },
  8:  { proficiencyBonus: 3, featuresUnlocked: ["Melhoria de Atributo"] },
  9:  { proficiencyBonus: 4, featuresUnlocked: ["Habilidade de Classe 5"] },
  10: { proficiencyBonus: 4, featuresUnlocked: ["Maestria"] },
  11: { proficiencyBonus: 4, featuresUnlocked: ["Habilidade de Classe 6"] },
  12: { proficiencyBonus: 4, featuresUnlocked: ["Melhoria de Atributo"] },
  13: { proficiencyBonus: 5, featuresUnlocked: ["Habilidade de Classe 7"] },
  14: { proficiencyBonus: 5, featuresUnlocked: ["Habilidade de Classe 8"] },
  15: { proficiencyBonus: 5, featuresUnlocked: ["Melhoria de Atributo"] },
  16: { proficiencyBonus: 5, featuresUnlocked: ["Habilidade de Classe 9"] },
  17: { proficiencyBonus: 6, featuresUnlocked: ["Habilidade de Classe 10"] },
  18: { proficiencyBonus: 6, featuresUnlocked: ["Melhoria de Atributo"] },
  19: { proficiencyBonus: 6, featuresUnlocked: ["Habilidade de Classe 11"] },
  20: { proficiencyBonus: 6, featuresUnlocked: ["Habilidade de Classe 12", "Poder Supremo"] },
};

export interface LevelProgression {
  proficiencyBonus: number;
  featuresUnlocked: string[];
}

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

// ─── Stats calculados (output do hook useCharacterStats) ──
export interface CharacterStats {
  // Atributos finais após todos os bônus
  attributes: Attributes;
  // Modificadores (floor((attr - 10) / 2))
  modifiers: Attributes;
  // Bônus de proficiência baseado no nível total
  proficiencyBonus: number;
  // Classe de armadura
  armorClass: number;
  // Bônus de iniciativa (mod de Dex)
  initiative: number;
  // Velocidade base (modificada por raça/itens)
  speed: number;
  // HP máximo calculado (HD + mod Con * nível)
  calculatedMaxHp: number;
  // Bônus de ataque (proficiência + mod de atributo)
  attackBonus: number;
  // Detalhamento da origem de cada bônus (para UI)
  bonusBreakdown: BonusBreakdown;
}

export interface BonusBreakdown {
  fromRace: Partial<Attributes>;
  fromItems: Partial<Attributes>;
  fromLevel: { proficiencyBonus: number };
}

// ─── Stats T20 (output do hook useCharacterStats) ────────────
// Estende CharacterStats com cálculos nativos de Tormenta20.
// Em T20, o atributo é o próprio modificador (-1 a 4+),
// portanto t20Base/t20Final são diretamente os valores exibidos.
export interface T20CharacterStats extends CharacterStats {
  t20Base: Attributes;   // modificadores base (sem raça)
  t20Final: Attributes;  // modificadores finais (base + raça)
  raceBonus: Attributes; // parcela da raça para breakdown visual
  maxHp: number;         // PV: initialHp + t20Final.con
  maxMana: number;       // PM: classe.initialMana
  defense: number;       // Defesa: 10 + t20Final.dex
}
