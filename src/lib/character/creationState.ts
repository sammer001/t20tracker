// src/lib/character/creationState.ts
// ============================================================
// CREATION STATE — fatia da store não coberta por coluna própria do banco
// ============================================================
// Character.creationState (Json) carrega origem, devoção, sub-escolhas de
// classe, magias conhecidas e inventário/equipamento de criação. Itens são
// guardados por NOME do catálogo estático (CREATION_ITEMS), não por FK —
// não existe linha em `items` pra cada um dos ~180 itens de criação, então
// serialize/resolve re-associam contra o catálogo em vez de ir ao banco.

import {
  CREATION_ITEMS,
  type CreationItem,
  type CreationItemDef,
  type EquipSlot,
  type WeaponGrip,
} from "../constants/items";
import type { ClassAbilityChoice } from "../constants/classAbilities";
import { normalizeTibares } from "./tibares";
import type { ChosenEnergy } from "../../types/devotion";
import type { PoderesDaForja, ReferenciaDaForja } from "../../types/forja";
import { ehDaForja, lerPoderDaForja, PREFIXO_FORJA } from "../forja/schemas";
import { registrarFalha } from "../log";

export interface CreationItemRef {
  name: string;
  instanceId: string;
  granted?: boolean;
  // Reskin por instância (ver CreationItem em constants/items.ts). Persistido
  // JUNTO da ref porque não tem de onde ser re-derivado: `name` re-resolve a
  // def contra o catálogo, mas o nome/descrição que o jogador escreveu só
  // existe aqui. Ausente = item usa o original do catálogo.
  customName?: string;
  customDescription?: string;
  // Item que NÃO existe no catálogo (criado pelo jogador ao migrar a ficha de
  // papel). `name` não resolve contra CREATION_ITEMS, então a definição viaja
  // aqui inteira — sem ela resolveRef descartaria o item silenciosamente e a
  // mochila perderia o que a pessoa acabou de cadastrar.
  customDef?: CreationItemDef;
  // Item trazido da Forja: `customDef` é a cópia da definição, e isto diz de
  // qual conteúdo e versão ela veio — é o que permite oferecer "versão nova".
  forja?: ReferenciaDaForja;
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
  // Magias/poderes que o MESTRE concedeu fora dos limites da ficha (a magia
  // de assinatura, o poder de recompensa). Guardados por id de catálogo, como
  // knownSpells — separados dele porque não gastam o orçamento da classe.
  extraSpells: string[];
  extraPowers: string[];
  // Cópia dos poderes da Forja que estão em `extraPowers` (ids `forja:…`).
  // O catálogo do livro vem do código; o da Forja só existe aqui.
  poderesDaForja: PoderesDaForja;
  bonusSpellsLimit: number;
  mainHandGrip: WeaponGrip;
  creationInventory: CreationItemRef[];
  equippedItems: Partial<Record<EquipSlot, CreationItemRef>>;
  // Dinheiro do personagem (T$). Rolado no passo de equipamento (4d6) e
  // ajustado depois pela carteira da mochila; entra na carga a cada 1.000.
  tibares: number;
  devotion: CreationDevotionRef | null;
  // Perícias treinadas escolhidas no passo Perícias (Bloco 1 = classe, Bloco
  // 2 = bônus de INT). Sem persistir isso, hydrateFromDb tinha que zerar as
  // duas listas (só fazem sentido durante a criação viva) — e a ficha salva
  // perdia tanto a bolinha de treino quanto o bônus numérico dessas perícias
  // (useAllTrainedSkills/trainedSkills não tinham de onde vir depois do reload).
  classTrainedSkills: string[];
  intTrainedSkills: string[];
}

// Store slice → blob persistível (perde a def completa do item, guarda só a
// referência — a def volta a existir na hidratação, buscada no catálogo).
export interface CreationStateSource {
  origin: string | null;
  classAbilitiesChoices: Record<string, ClassAbilityChoice>;
  knownSpells: string[];
  extraSpells: string[];
  extraPowers: string[];
  poderesDaForja: PoderesDaForja;
  bonusSpellsLimit: number;
  mainHandGrip: WeaponGrip;
  creationInventory: CreationItem[];
  equippedItems: Partial<Record<EquipSlot, CreationItem>>;
  tibares: number;
  devotion: { godId: string; chosenPowers: string[]; energyChoice?: ChosenEnergy; pmBlocked?: boolean } | null;
  classTrainedSkills: string[];
  intTrainedSkills: string[];
}

// Def do item custom, sem os campos de instância (instanceId/reskin/custom) —
// o que volta do banco tem que ser uma DEFINIÇÃO, igualzinha às do catálogo.
function toCustomDef(it: CreationItem): CreationItemDef {
  const { instanceId, granted, customName, customDescription, custom, forja, ...def } = it;
  void instanceId; void granted; void customName; void customDescription; void custom; void forja;
  return def;
}

const toRef = (it: CreationItem): CreationItemRef => ({
  name: it.name,
  instanceId: it.instanceId,
  ...(it.granted ? { granted: true } : {}),
  ...(it.customName ? { customName: it.customName } : {}),
  ...(it.customDescription ? { customDescription: it.customDescription } : {}),
  ...(it.custom ? { customDef: toCustomDef(it) } : {}),
  ...(it.forja ? { forja: it.forja } : {}),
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
    extraSpells: s.extraSpells,
    extraPowers: s.extraPowers,
    poderesDaForja: s.poderesDaForja,
    bonusSpellsLimit: s.bonusSpellsLimit,
    mainHandGrip: s.mainHandGrip,
    creationInventory: s.creationInventory.map(toRef),
    equippedItems,
    tibares: normalizeTibares(s.tibares),
    classTrainedSkills: s.classTrainedSkills,
    intTrainedSkills: s.intTrainedSkills,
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
  // Catálogo primeiro: se o item passou a existir lá, é a versão do catálogo
  // que vale (mecânica mantida por nós). Só então a def embutida do custom.
  const doCatalogo = CREATION_ITEMS[ref.name];
  const def = doCatalogo ?? ref.customDef;
  if (!def) return null;
  const marcaCustom = !doCatalogo && ref.customDef ? { custom: true } : {};
  // O reskin entra DEPOIS do spread da def — é overlay sobre o catálogo, que
  // segue sendo a fonte de toda a mecânica (dano, defesa, traits, grants).
  return {
    ...def,
    ...marcaCustom,
    instanceId: ref.instanceId,
    ...(ref.granted ? { granted: true } : {}),
    ...(typeof ref.customName === "string" ? { customName: ref.customName } : {}),
    ...(typeof ref.customDescription === "string" ? { customDescription: ref.customDescription } : {}),
    ...(lerReferenciaDaForja(ref.forja) ?? {}),
  };
}

function lerReferenciaDaForja(cru: unknown): { forja: ReferenciaDaForja } | null {
  if (typeof cru !== "object" || cru === null) return null;
  const { id, version } = cru as Partial<ReferenciaDaForja>;
  if (typeof id !== "string" || !id || !Number.isInteger(version) || (version as number) < 1) return null;
  return { forja: { id, version: version as number } };
}

// Cópias de poder da Forja, validadas de novo na leitura: o blob é JSON do
// banco, escrito por qualquer versão do app. Efeito inválido cai fora (o resto
// do poder vale); entrada sem esqueleto aproveitável some.
function lerPoderesDaForja(cru: unknown): PoderesDaForja {
  if (typeof cru !== "object" || cru === null || Array.isArray(cru)) return {};
  const saida: PoderesDaForja = {};
  for (const [id, entrada] of Object.entries(cru as Record<string, unknown>)) {
    if (!ehDaForja(id) || typeof entrada !== "object" || entrada === null) continue;
    const { version, def } = entrada as { version?: unknown; def?: unknown };
    if (!Number.isInteger(version) || (version as number) < 1) continue;
    if (typeof def !== "object" || def === null) continue;
    const d = def as { name?: unknown; description?: unknown };
    const { valor, problemas } = lerPoderDaForja({
      id: id.slice(PREFIXO_FORJA.length),
      name: typeof d.name === "string" ? d.name : "",
      description: typeof d.description === "string" ? d.description : "",
      payload: def,
    });
    if (problemas.length) registrarFalha("ficha: poder da Forja", problemas.join("; "), { id });
    if (valor) saida[id] = { version: version as number, def: valor };
  }
  return saida;
}

const EMPTY_STATE: CreationStateBlob = {
  origin: null,
  classAbilitiesChoices: {},
  knownSpells: [],
  extraSpells: [],
  extraPowers: [],
  poderesDaForja: {},
  bonusSpellsLimit: 0,
  mainHandGrip: "1H",
  creationInventory: [],
  equippedItems: {},
  tibares: 0,
  devotion: null,
  classTrainedSkills: [],
  intTrainedSkills: [],
};

// Estado de criação ZERADO — personagem novo, ou store limpa. Cópia nova a
// cada chamada: a store (immer) congela o que recebe, e EMPTY_STATE é também
// o retorno padrão de parseCreationStateBlob.
export function criacaoVazia(): CreationStateBlob {
  return structuredClone(EMPTY_STATE);
}

// Json do banco → blob tipado. Defensivo: campo ausente/malformado cai pro
// default em vez de derrubar a página do personagem salvo.
export function parseCreationStateBlob(raw: unknown): CreationStateBlob {
  if (typeof raw !== "object" || raw === null) return EMPTY_STATE;
  const r = raw as Partial<CreationStateBlob>;
  return {
    origin: typeof r.origin === "string" ? r.origin : null,
    classAbilitiesChoices: r.classAbilitiesChoices ?? {},
    knownSpells: Array.isArray(r.knownSpells) ? r.knownSpells : [],
    // Ficha salva antes dos extras existirem não tem os campos → listas vazias.
    extraSpells: Array.isArray(r.extraSpells) ? r.extraSpells : [],
    extraPowers: Array.isArray(r.extraPowers) ? r.extraPowers : [],
    // Ficha sem poder da Forja (ou salva antes dela) → {}.
    poderesDaForja: lerPoderesDaForja(r.poderesDaForja),
    bonusSpellsLimit: typeof r.bonusSpellsLimit === "number" ? r.bonusSpellsLimit : 0,
    mainHandGrip: r.mainHandGrip === "2H" ? "2H" : "1H",
    creationInventory: Array.isArray(r.creationInventory) ? r.creationInventory : [],
    equippedItems: r.equippedItems ?? {},
    // Ficha salva antes da carteira existir não tem o campo → 0.
    tibares: typeof r.tibares === "number" ? normalizeTibares(r.tibares) : 0,
    devotion: r.devotion && typeof r.devotion.godId === "string" ? r.devotion : null,
    classTrainedSkills: Array.isArray(r.classTrainedSkills) ? r.classTrainedSkills : [],
    intTrainedSkills: Array.isArray(r.intTrainedSkills) ? r.intTrainedSkills : [],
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
