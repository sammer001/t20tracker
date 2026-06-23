// ============================================================
// TORMENTA20 — Itens de Equipamento Inicial
// Usados na etapa de criação de personagem (InventoryManager)
// Fonte: Tormenta20 Jogo do Ano, Capítulo 5 — Equipamento
// ============================================================

import type { Grant } from "../../types/grants";

export type ItemCategory = "weapon" | "armor" | "shield" | "gear" | "companion" | "mount" | "vehicle";
export type WeaponGrip = "1H" | "2H";

// Slots de equipamento válidos para o sistema de ficha
export type EquipSlot =
  | "head"          // Cabeça
  | "body"          // Corpo / Armadura
  | "mainHand"      // Mão Principal
  | "offHand"       // Mão Secundária (arma leve)
  | "shield"        // Escudo (slot próprio, separado da mão secundária)
  | "rangedWeapon"  // Arma à Distância
  | "colar"         // Colar / amuleto
  | "anel1"         // Anel I
  | "anel2"         // Anel II
  | "feet"          // Pés
  | "companion"     // Companheiro animal
  | "mount"         // Montaria
  | "vehicle"       // Veículo
  | "none";         // Não equipável — fica apenas na mochila

export const EQUIP_SLOT_LABEL: Record<EquipSlot, string> = {
  head:         "Cabeça",
  body:         "Corpo",
  mainHand:     "Mão Principal",
  offHand:      "Mão Secundária",
  shield:       "Escudo",
  rangedWeapon: "Arma à Distância",
  colar:        "Colar",
  anel1:        "Anel I",
  anel2:        "Anel II",
  feet:         "Pés",
  companion:    "Companheiro",
  mount:        "Montaria",
  vehicle:      "Veículo",
  none:         "Mochila",
};

// Categoria de armadura/escudo (para checagem de proficiência).
export type ArmorCategory = "leve" | "pesada" | "escudo";

// Raridade do item (T20). Aplica a QUALQUER item; usada para color-coding.
export type ItemTier = "comum" | "incomum" | "raro" | "lendário" | "mítico";

// Tipo fino do item — usado por slots TIPADOS (anel aceita só ring; colar só
// necklace). Itens comuns deixam `kind` ausente.
export type ItemKind = "ring" | "necklace";

export interface CreationItemDef {
  name: string;
  category: ItemCategory;
  weight: number;    // kg
  price: string;     // ex: "70 TO"
  damage?: string;   // ex: "1d8 cort" — apenas armas
  // Mecânica de proteção (armaduras e escudos):
  defenseBonus?: number;        // bônus à Defesa (era `defense`)
  armorPenalty?: number;        // penalidade de armadura (testes de FOR/DES)
  armorCategory?: ArmorCategory;// categoria — cruza com proficiências da classe
  // Categoria de proficiência da ARMA (simples/marcial) — usada pelos filtros
  // dos dropdowns do kit inicial e por checagens de proficiência.
  weaponCategory?: "simples" | "marcial";
  equipSlot: EquipSlot;
  description: string;
  // Características dinâmicas (IDs do dicionário lib/constants/itemTraits.ts).
  // Substituem as antigas flags booleanas — ex.: ["leve", "finesse"].
  traits?: string[];
  // Espaços de inventário ocupados (T20). Ausente = 1 espaço.
  spaces?: number;
  // Perfil de crítico T20 (dois valores). Ausentes = padrão 20/×2.
  // Ex.: critMargin 19 + critMultiplier 3 → "19/×3".
  critMargin?: number;      // ameaça em (margem)–20; padrão 20
  critMultiplier?: number;  // multiplicador de dano no crítico; padrão 2
  // Raridade — aplica a qualquer item (color-coding discreto na lista).
  tier?: ItemTier;
  // Tipo fino p/ slots tipados (anel ↔ ring, colar ↔ necklace).
  kind?: ItemKind;
  // Tags livres para query (ex.: ["animal_basico", "montaria_basica"]).
  tags?: string[];
  // Espaços de carga que um mount/vehicle transporta (Fase 3).
  cargoCapacity?: number;
  // Bônus portados pelo item enquanto equipado/no slot (Fase 4).
  grants?: Grant[];
}

export interface CreationItem extends CreationItemDef {
  instanceId: string; // ID único por instância arrastável (ex: "Adaga-0", "Adaga-1")
  // true = item DERIVADO de um grant (origem, Grimório do Mago…). A UI o trata
  // como concedido (não removível); some sozinho quando a escolha é revertida.
  granted?: boolean;
}

// Indexado pelo nome exato usado em Class.initialEquipment
const BASE_ITEMS: Record<string, CreationItemDef> = {
  // ── Armas ─────────────────────────────────────────────────

  "Adaga": {
    name: "Adaga", category: "weapon", weaponCategory: "simples", weight: 0.5, price: "5 TO",
    damage: "1d4 perf", equipSlot: "mainHand", traits: ["leve", "finesse", "arremesso"],
    description: "Lâmina curta e discreta. Pode ser usada com FOR ou DES.",
  },
  "Faca": {
    name: "Faca", category: "weapon", weaponCategory: "simples", weight: 0.3, price: "5 TO",
    damage: "1d4 perf", equipSlot: "mainHand", traits: ["leve", "arremesso"],
    description: "Ferramenta multiuso e arma de emergência para inventores.",
  },
  "Espada Curta": {
    name: "Espada Curta", category: "weapon", weaponCategory: "marcial", weight: 1, price: "30 TO",
    damage: "1d6 cort", equipSlot: "mainHand", traits: ["leve", "finesse"],
    description: "Espada leve preferida por ladinos e espadachins ágeis.",
  },
  "Espada Longa": {
    name: "Espada Longa", category: "weapon", weaponCategory: "marcial", weight: 1.5, price: "70 TO",
    damage: "1d8/1d10 cort", equipSlot: "mainHand", traits: ["versatil"],
    description: "A arma padrão do guerreiro de Arton. Balanceada e versátil (1M ou 2M).",
  },
  "Machado Grande": {
    name: "Machado Grande", category: "weapon", weaponCategory: "marcial", weight: 4, price: "70 TO",
    damage: "2d6 cort", equipSlot: "mainHand", traits: ["duas-maos"],
    description: "Arma de duas mãos devastadora. Favorita dos bárbaros.",
  },
  "Maça": {
    name: "Maça", category: "weapon", weaponCategory: "simples", weight: 2.5, price: "35 TO",
    damage: "1d8 cont", equipSlot: "mainHand",
    description: "Arma contundente sagrada, permitida para clérigos e paladinos.",
  },
  "Cajado": {
    name: "Cajado", category: "weapon", weaponCategory: "simples", weight: 2, price: "10 TO",
    damage: "1d6/1d8 cont", equipSlot: "mainHand", traits: ["versatil"],
    description: "Bordão de madeira. Foco arcano para magos e druidas. Pode ser usado a 1 ou 2 mãos.",
  },
  "Arco Curto": {
    name: "Arco Curto", category: "weapon", weaponCategory: "marcial", weight: 1, price: "30 TO",
    damage: "1d6 perf", equipSlot: "rangedWeapon", traits: ["distancia"],
    description: "Arco ágil de alcance médio. Requer flechas para disparar.",
  },

  // ── Armaduras ─────────────────────────────────────────────

  "Roupa Comum": {
    name: "Roupa Comum", category: "armor", weight: 0, price: "1 TO",
    defenseBonus: 0, armorPenalty: 0, equipSlot: "body",
    description: "Roupas simples sem proteção. Usadas por bárbaros e druidas.",
  },
  "Roupa de Artista": {
    name: "Roupa de Artista", category: "armor", weight: 0.5, price: "20 TO",
    defenseBonus: 0, armorPenalty: 0, equipSlot: "body",
    description: "Trajes chamativos e confortáveis. Essenciais para o bardo.",
  },
  "Vestes de Mago": {
    name: "Vestes de Mago", category: "armor", weight: 0.5, price: "10 TO",
    defenseBonus: 0, armorPenalty: 0, equipSlot: "body",
    description: "Mantos e túnicas de tecido encantado. Não interferem na conjuração.",
  },
  "Armadura de Couro": {
    name: "Armadura de Couro", category: "armor", weight: 6, price: "30 TO",
    // TODO: confirmar valores do livro.
    defenseBonus: 2, armorPenalty: 0, armorCategory: "leve", equipSlot: "body",
    description: "Proteção leve de couro endurecido. Permite movimento silencioso.",
  },
  "Couro Reforçado": {
    name: "Couro Reforçado", category: "armor", weight: 8, price: "50 TO",
    // TODO: confirmar valores do livro.
    defenseBonus: 3, armorPenalty: 1, armorCategory: "leve", equipSlot: "body",
    description: "Couro com placas de metal. Equilíbrio entre proteção e mobilidade.",
  },
  "Cota de Malha": {
    name: "Cota de Malha", category: "armor", weight: 20, price: "150 TO",
    // TODO: confirmar valores do livro (categoria pesada).
    defenseBonus: 5, armorPenalty: 5, armorCategory: "pesada", equipSlot: "body",
    description: "Armadura de anéis metálicos entrelaçados. Proteção média excelente.",
  },
  "Couro Batido": {
    name: "Couro Batido", category: "armor", weight: 10, price: "75 TO",
    // TODO: confirmar valores do livro (armadura leve).
    defenseBonus: 2, armorPenalty: 0, armorCategory: "leve", equipSlot: "body",
    description: "Couro endurecido com rebites de metal. Opção de armadura leve do kit inicial.",
  },
  "Gibão de Peles": {
    name: "Gibão de Peles", category: "armor", weight: 8, price: "20 TO",
    // TODO: confirmar valores do livro (armadura leve).
    defenseBonus: 1, armorPenalty: 0, armorCategory: "leve", equipSlot: "body",
    description: "Peles grossas curtidas. Armadura leve rústica de bárbaros e batedores.",
  },
  "Brunea": {
    name: "Brunea", category: "armor", weight: 15, price: "100 TO",
    // TODO: confirmar valores do livro (armadura pesada).
    defenseBonus: 5, armorPenalty: 3, armorCategory: "pesada", equipSlot: "body",
    description: "Cota de placas metálicas sobre couro. Armadura pesada do kit inicial.",
  },

  // ── Escudos ───────────────────────────────────────────────

  "Escudo Leve": {
    name: "Escudo Leve", category: "shield", weight: 3, price: "20 TO",
    // TODO: confirmar valores do livro (escudo leve pode ser +1 DEF / -1 pen.).
    defenseBonus: 2, armorPenalty: 1, armorCategory: "escudo", equipSlot: "shield",
    description: "Escudo redondo de madeira reforçada. Equipa no slot de Escudo.",
  },

  // ── Equipamento Geral ─────────────────────────────────────

  "Grimório": {
    name: "Grimório", category: "gear", weight: 1.5, price: "25 TO",
    equipSlot: "offHand", traits: ["foco"],
    description: "Livro encadernado onde o mago registra seus feitiços. Imprescindível.",
  },
  "Símbolo Sagrado": {
    name: "Símbolo Sagrado", category: "gear", weight: 0.5, price: "10 TO",
    equipSlot: "offHand", traits: ["holy-symbol", "foco"],
    description: "Amuleto ou emblema da divindade do personagem. Foco para magias divinas — ativa os poderes concedidos da Devoção.",
  },
  "Instrumento Musical": {
    name: "Instrumento Musical", category: "gear", weight: 2, price: "20 TO",
    equipSlot: "offHand", traits: ["foco"],
    description: "Alaúde, flauta ou outro instrumento. Foco para a magia bardesca.",
  },
  "Ferramentas de Artífice": {
    name: "Ferramentas de Artífice", category: "gear", weight: 5, price: "50 TO",
    equipSlot: "none",
    description: "Kit completo para criação e reparo de dispositivos mecânicos.",
  },
  "Flechas (20)": {
    name: "Flechas (20)", category: "gear", weight: 1, price: "2 TO",
    equipSlot: "none",
    description: "Molho de 20 flechas de madeira com ponta de ferro para arco.",
  },
  "Mochila": {
    name: "Mochila", category: "gear", weight: 1, price: "10 TO",
    equipSlot: "none",
    description: "Mochila de couro para carregar o equipamento de aventureiro.",
  },
  "Saco de Dormir": {
    name: "Saco de Dormir", category: "gear", weight: 2, price: "1 TO",
    equipSlot: "none",
    description: "Acampamento básico para descanso. Item fixo do kit inicial.",
  },
  "Traje de Viajante": {
    name: "Traje de Viajante", category: "armor", weight: 1, price: "1 TO",
    defenseBonus: 0, armorPenalty: 0, equipSlot: "body",
    description: "Roupas resistentes de estrada. Item fixo do kit inicial (sem proteção).",
  },

  // ── Itens de Origem ───────────────────────────────────────

  "Roupa Fina": {
    name: "Roupa Fina", category: "armor", weight: 0.5, price: "50 TO",
    defenseBonus: 0, armorPenalty: 0, equipSlot: "body",
    description: "Trajes elegantes de nobreza. Concedem vantagem em testes de Nobreza.",
  },
  "Roupas Escuras": {
    name: "Roupas Escuras", category: "armor", weight: 0.5, price: "15 TO",
    defenseBonus: 0, armorPenalty: 0, equipSlot: "body",
    description: "Vestes discretas e sombrias, ideais para trabalho noturno.",
  },
  "Ferramentas de Ladrão": {
    name: "Ferramentas de Ladrão", category: "gear", weight: 0.5, price: "25 TO",
    equipSlot: "none",
    description: "Kit de ganchos, gazuas e espelhos para arrombamento e armadilhas.",
  },
};

import { COMPANIONS } from "./companions";
export const CREATION_ITEMS: Record<string, CreationItemDef> = { ...BASE_ITEMS, ...COMPANIONS };

export const CATEGORY_LABEL: Record<ItemCategory, string> = {
  weapon:    "Arma",
  armor:     "Armadura",
  shield:    "Escudo",
  gear:      "Equipamento",
  companion: "Companheiro",
  mount:     "Montaria",
  vehicle:   "Veículo",
};

// ─── Perfil de crítico ────────────────────────────────────
// Compacto "margem/×mult" (padrão T20 = 20/×2). Ex.: "19/×3".
export function formatCritProfile(item: {
  critMargin?: number;
  critMultiplier?: number;
}): string {
  const margin = item.critMargin ?? 20;
  const mult = item.critMultiplier ?? 2;
  return `${margin}/×${mult}`;
}

// ─── Metadados de raridade (color-coding discreto) ────────
// Classes Tailwind literais (scanner JIT) — ponto de cor + rótulo, sem pintar o
// card inteiro. Escala dentro da paleta; lendário usa âmbar literal (como as
// cores de escola das magias).
export const TIER_META: Record<
  ItemTier,
  { label: string; dot: string; text: string; ring: string }
> = {
  "comum":    { label: "Comum",    dot: "bg-inkSoft/50", text: "text-inkSoft",   ring: "border-line" },
  "incomum":  { label: "Incomum",  dot: "bg-ok",         text: "text-ok",        ring: "border-ok/50" },
  "raro":     { label: "Raro",     dot: "bg-pm",         text: "text-pmInk",     ring: "border-pm/50" },
  "lendário": { label: "Lendário", dot: "bg-amber-400",  text: "text-amber-500", ring: "border-amber-400/60" },
  "mítico":   { label: "Mítico",   dot: "bg-brand",      text: "text-brand",     ring: "border-brand/60" },
};
