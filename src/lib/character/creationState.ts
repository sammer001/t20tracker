// src/lib/character/creationState.ts
// ============================================================
// CREATION STATE — fatia da store não coberta por coluna própria do banco
// ============================================================
// Character.creationState (Json) carrega origem, devoção, sub-escolhas de
// classe, magias conhecidas e inventário/equipamento de criação. Itens são
// guardados por NOME do catálogo estático (CREATION_ITEMS), não por FK —
// não existe linha em `items` pra cada um dos ~180 itens de criação, então
// serialize/resolve re-associam contra o catálogo em vez de ir ao banco.

import { CREATION_ITEMS, type CreationItem, type EquipSlot, type WeaponGrip } from "../constants/items";
import type { ClassAbilityChoice } from "../constants/classAbilities";
import type { ChosenEnergy } from "../../types/devotion";

export interface CreationItemRef {
  name: string;
  instanceId: string;
  granted?: boolean;
}

export interface CreationDevotionRef {
  // "bem"/"panteao" (BEM_DEVOTION_ID/PANTEAO_DEVOTION_ID) são devoções sem
  // deus específico — não existem como linha em `gods`, então não podem
  // viver só na FK Character.godId (fica null pra elas). godId mora aqui
  // pra sempre ter de onde reidratar, real ou sentinela.
  godId: string;
  chosenPowers: string[];
  energyChoice?: ChosenEnergy;
  pmBlocked?: boolean;
}

export interface CreationStateBlob {
  origin: string | null;
  classAbilitiesChoices: Record<string, ClassAbilityChoice>;
  knownSpells: string[];
  bonusSpellsLimit: number;
  mainHandGrip: WeaponGrip;
  creationInventory: CreationItemRef[];
  equippedItems: Partial<Record<EquipSlot, CreationItemRef>>;
  devotion: CreationDevotionRef | null;
  // Perícias treinadas escolhidas no passo Perícias (Bloco 1 = classe, Bloco
  // 2 = bônus de INT). Sem persistir isso, hydrateFromDb tinha que zerar as
  // duas listas (só fazem sentido durante a criação viva) — e a ficha salva
  // perdia tanto a bolinha de treino quanto o bônus numérico dessas perícias
  // (useAllTrainedSkills/trainedSkills não tinham de onde vir depois do reload).
  classTrainedSkills: string[];
  intTrainedSkills: string[];
  // Bônus raciais flexíveis (Humano escolhe 3 atributos quaisquer; Lefou,
  // Osteon, Duende, Meio-Elfo, Galokk, Sereia/Tritão também têm cota). NÃO
  // existe coluna no banco pra eles — as colunas *_bonus de `races` só
  // guardam os bônus FIXOS. Sem persistir aqui, hydrateFromDb zerava a lista
  // e a ficha salva perdia esses pontos de atributo no reload, derrubando
  // junto tudo que deriva deles (PM, PV, Defesa, perícias).
  flexibleRacialBonuses: string[];
}

// Store slice → blob persistível (perde a def completa do item, guarda só a
// referência — a def volta a existir na hidratação, buscada no catálogo).
export interface CreationStateSource {
  origin: string | null;
  classAbilitiesChoices: Record<string, ClassAbilityChoice>;
  knownSpells: string[];
  bonusSpellsLimit: number;
  mainHandGrip: WeaponGrip;
  creationInventory: CreationItem[];
  equippedItems: Partial<Record<EquipSlot, CreationItem>>;
  devotion: { godId: string; chosenPowers: string[]; energyChoice?: ChosenEnergy; pmBlocked?: boolean } | null;
  classTrainedSkills: string[];
  intTrainedSkills: string[];
  flexibleRacialBonuses: string[];
}

const toRef = (it: CreationItem): CreationItemRef => ({
  name: it.name,
  instanceId: it.instanceId,
  ...(it.granted ? { granted: true } : {}),
});

export function serializeCreationState(s: CreationStateSource): CreationStateBlob {
  const equippedItems: Partial<Record<EquipSlot, CreationItemRef>> = {};
  for (const [slot, item] of Object.entries(s.equippedItems)) {
    if (item) equippedItems[slot as EquipSlot] = toRef(item);
  }
  return {
    origin: s.origin,
    classAbilitiesChoices: s.classAbilitiesChoices,
    knownSpells: s.knownSpells,
    bonusSpellsLimit: s.bonusSpellsLimit,
    mainHandGrip: s.mainHandGrip,
    creationInventory: s.creationInventory.map(toRef),
    equippedItems,
    classTrainedSkills: s.classTrainedSkills,
    intTrainedSkills: s.intTrainedSkills,
    flexibleRacialBonuses: s.flexibleRacialBonuses,
    devotion: s.devotion
      ? {
          godId: s.devotion.godId,
          chosenPowers: s.devotion.chosenPowers,
          energyChoice: s.devotion.energyChoice,
          pmBlocked: s.devotion.pmBlocked,
        }
      : null,
  };
}

// Ref → CreationItem completo, resolvido contra o catálogo vivo. Nomes que
// não existem mais no catálogo (dado velho, item removido/renomeado) somem
// silenciosamente em vez de quebrar a hidratação inteira.
function resolveRef(ref: CreationItemRef): CreationItem | null {
  const def = CREATION_ITEMS[ref.name];
  if (!def) return null;
  return { ...def, instanceId: ref.instanceId, ...(ref.granted ? { granted: true } : {}) };
}

const EMPTY_STATE: CreationStateBlob = {
  origin: null,
  classAbilitiesChoices: {},
  knownSpells: [],
  bonusSpellsLimit: 0,
  mainHandGrip: "1H",
  creationInventory: [],
  equippedItems: {},
  devotion: null,
  classTrainedSkills: [],
  intTrainedSkills: [],
  flexibleRacialBonuses: [],
};

// Json do banco → blob tipado. Defensivo: campo ausente/malformado cai pro
// default em vez de derrubar a página do personagem salvo.
export function parseCreationStateBlob(raw: unknown): CreationStateBlob {
  if (typeof raw !== "object" || raw === null) return EMPTY_STATE;
  const r = raw as Partial<CreationStateBlob>;
  return {
    origin: typeof r.origin === "string" ? r.origin : null,
    classAbilitiesChoices: r.classAbilitiesChoices ?? {},
    knownSpells: Array.isArray(r.knownSpells) ? r.knownSpells : [],
    bonusSpellsLimit: typeof r.bonusSpellsLimit === "number" ? r.bonusSpellsLimit : 0,
    mainHandGrip: r.mainHandGrip === "2H" ? "2H" : "1H",
    creationInventory: Array.isArray(r.creationInventory) ? r.creationInventory : [],
    equippedItems: r.equippedItems ?? {},
    devotion: r.devotion && typeof r.devotion.godId === "string" ? r.devotion : null,
    classTrainedSkills: Array.isArray(r.classTrainedSkills) ? r.classTrainedSkills : [],
    intTrainedSkills: Array.isArray(r.intTrainedSkills) ? r.intTrainedSkills : [],
    // Fichas salvas ANTES desta persistência não têm o campo — caem no []
    // (mesmo comportamento de antes, sem quebrar). Só uma reedição da ficha
    // grava as escolhas de volta.
    flexibleRacialBonuses: Array.isArray(r.flexibleRacialBonuses)
      ? r.flexibleRacialBonuses.filter((a): a is string => typeof a === "string")
      : [],
  };
}

// Blob tipado → CreationItem[] / equippedItems prontos pra store, com refs
// órfãs (catálogo mudou) já filtradas.
export function resolveCreationState(blob: CreationStateBlob) {
  const creationInventory = blob.creationInventory
    .map(resolveRef)
    .filter((it): it is CreationItem => it !== null);

  const equippedItems: Partial<Record<EquipSlot, CreationItem>> = {};
  for (const [slot, ref] of Object.entries(blob.equippedItems)) {
    if (!ref) continue;
    const item = resolveRef(ref);
    if (item) equippedItems[slot as EquipSlot] = item;
  }

  return { ...blob, creationInventory, equippedItems };
}
