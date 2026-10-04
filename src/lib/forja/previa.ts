// ============================================================
// FORJA — prévia: o que o conteúdo muda numa ficha de verdade
// ============================================================
// O autor não precisa acreditar que "+2 Defesa com escudo" está certo: a
// prévia aplica o poder/item num herói e mostra os números de antes e depois.
// Quem calcula é o motor, pelo mesmo caminho da ficha salva
// (derivarFichaSalva) — o que aparece aqui é o que vai aparecer na ficha.
//
// Poder entra como extra (o caminho da fase 1). Item entra na mochila e, se
// tiver slot, EQUIPADO nele (no lugar do que estiver lá) — é o único jeito de
// os efeitos de item aparecerem.

import { derivarFichaSalva } from "../character/derivarFichaSalva";
import { parseCreationStateBlob, type CreationItemRef } from "../character/creationState";
import { characterFromDbRow, type DbCharacterRow } from "../character/fromDb";
import type { DerivedCharacter } from "../engine/character";
import type { CreationItemDef } from "../constants/items";
import { ATTR_ABBR } from "../constants/skills";
import type { Character, AttributeKey } from "../../types/index";
import type { Grant } from "../../types/grants";
import type { Power } from "../../types/powers";

export interface HeroiParaPrevia {
  character: Character;
  resolvedChoices: Record<string, Grant[]>;
  creationState: unknown;
}

export type ConteudoDaPrevia =
  | { kind: "poder"; valor: Power }
  | { kind: "item"; valor: CreationItemDef };

export interface Diferenca {
  rotulo: string;
  antes: string;
  depois: string;
}

const INSTANCIA_DA_PREVIA = "forja-previa";

/** O creationState do herói com o conteúdo aplicado. */
export function comConteudo(creationState: unknown, conteudo: ConteudoDaPrevia): unknown {
  const blob = structuredClone(parseCreationStateBlob(creationState));
  if (conteudo.kind === "poder") {
    const id = conteudo.valor.id;
    if (!blob.extraPowers.includes(id)) blob.extraPowers.push(id);
    blob.poderesDaForja[id] = { version: 1, def: conteudo.valor };
    return blob;
  }
  const ref: CreationItemRef = {
    name: conteudo.valor.name,
    instanceId: INSTANCIA_DA_PREVIA,
    customDef: conteudo.valor,
  };
  blob.creationInventory.push(ref);
  const slot = conteudo.valor.equipSlot;
  if (slot !== "none") blob.equippedItems[slot] = ref;
  return blob;
}

const sinal = (n: number) => (n >= 0 ? `+${n}` : `${n}`);

/** Os números que mudaram, na ordem em que a ficha os mostra. */
export function diferencas(antes: DerivedCharacter, depois: DerivedCharacter): Diferenca[] {
  const saida: Diferenca[] = [];
  const compara = (rotulo: string, a: number, d: number, fmt: (n: number) => string = String) => {
    if (a !== d) saida.push({ rotulo, antes: fmt(a), depois: fmt(d) });
  };

  for (const attr of Object.keys(ATTR_ABBR) as AttributeKey[]) {
    compara(ATTR_ABBR[attr], antes.modifiers[attr], depois.modifiers[attr], sinal);
  }
  compara("PV", antes.maxPv, depois.maxPv);
  compara("PM", antes.maxPm, depois.maxPm);
  compara("Defesa", antes.defense, depois.defense);
  compara("Deslocamento", antes.displacement.walk, depois.displacement.walk, (n) => `${n}m`);

  const modos = new Set([...antes.displacement.others, ...depois.displacement.others].map((o) => o.mode));
  const ROTULO_DO_MODO: Record<string, string> = { fly: "Voo", swim: "Natação", climb: "Escalada", walk: "Deslocamento" };
  for (const modo of modos) {
    const a = antes.displacement.others.find((o) => o.mode === modo)?.value ?? 0;
    const d = depois.displacement.others.find((o) => o.mode === modo)?.value ?? 0;
    compara(ROTULO_DO_MODO[modo] ?? modo, a, d, (n) => (n ? `${n}m` : "—"));
  }

  const pericias = new Set([...Object.keys(antes.skillModifiers), ...Object.keys(depois.skillModifiers)]);
  for (const p of [...pericias].sort((x, y) => x.localeCompare(y, "pt-BR"))) {
    const a = antes.skillModifiers[p] ?? 0;
    const d = depois.skillModifiers[p] ?? 0;
    const treinoMudou = antes.trainedSkills.has(p) !== depois.trainedSkills.has(p);
    if (a !== d || treinoMudou) {
      const fmt = (n: number, treinada: boolean) => `${sinal(n)}${treinada ? " (treinada)" : ""}`;
      saida.push({ rotulo: p, antes: fmt(a, antes.trainedSkills.has(p)), depois: fmt(d, depois.trainedSkills.has(p)) });
    }
  }

  const danos = new Set([...Object.keys(antes.resistances), ...Object.keys(depois.resistances)]);
  for (const dano of danos) {
    compara(dano === "geral" ? "RD" : `Resistência a ${dano}`, antes.resistances[dano] ?? 0, depois.resistances[dano] ?? 0);
  }

  compara("Carga máxima", antes.maxLoad, depois.maxLoad, (n) => `${n} espaços`);
  return saida;
}

export interface ResultadoDaPrevia {
  diferencas: Diferenca[];
  /** Escolhas novas que o conteúdo abriu na ficha (ex.: "escolha uma perícia"). */
  escolhasNovas: number;
}

export function previa(heroi: HeroiParaPrevia, conteudo: ConteudoDaPrevia): ResultadoDaPrevia | null {
  const antes = derivarFichaSalva(heroi.character, heroi.resolvedChoices, heroi.creationState);
  const depois = derivarFichaSalva(heroi.character, heroi.resolvedChoices, comConteudo(heroi.creationState, conteudo));
  if (!antes || !depois) return null;
  return {
    diferencas: diferencas(antes, depois),
    escolhasNovas: Math.max(0, depois.pendingChoices.length - antes.pendingChoices.length),
  };
}

// ─── Herói de exemplo ───────────────────────────────────────────
// Para quem ainda não tem herói (ou quer uma base neutra): Guerreiro humano de
// nível 5, atributos medianos, sem equipamento. Os números da classe são os
// do seed (prisma/seed.ts); o motor completa o resto pelo catálogo.

export function heroiDeExemplo(): HeroiParaPrevia {
  const linha = {
    id: "exemplo", userId: "", name: "Herói de exemplo", level: 5,
    baseStr: 14, baseDex: 12, baseCon: 14, baseInt: 10, baseWis: 12, baseCha: 10,
    currentHp: 0, maxHp: 0, notes: {}, isPublic: false,
    race: {
      id: "exemplo-humano", name: "Humano", description: "",
      strBonus: 0, dexBonus: 0, conBonus: 0, intBonus: 0, wisBonus: 0, chaBonus: 0,
      specialAbilities: [], flexibleAttrCount: 0, restrictedAttrs: [],
      supplementSource: "Livro Básico", creatureType: "Humanoide", size: "Médio",
    },
    god: null,
    classes: [{
      id: "exemplo-cc", classLevel: 5,
      class: {
        id: "exemplo-guerreiro", name: "Guerreiro", description: "", hitDie: "d10",
        primaryAttribute: "str", initialHp: 20, hpPerLevel: 5, initialMana: 3, manaPerLevel: 3,
        fixedSkills: ["Fortitude", "Luta"], classSkills: [], flexibleSkillChoices: 0,
        initialEquipment: [], supplementSource: "Livro Básico",
      },
    }],
    inventory: [],
  } satisfies DbCharacterRow;
  return { character: characterFromDbRow(linha), resolvedChoices: {}, creationState: {} };
}
