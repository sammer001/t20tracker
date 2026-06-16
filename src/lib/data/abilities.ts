// ============================================================
// CATÁLOGO DE HABILIDADES (AbilityDef) — Parte A
// ============================================================
//
// O motor concede ACESSO a uma habilidade via grant `{ type:'ability', abilityId }`.
// Este é o catálogo do QUE a habilidade é. O campo `grants` é RECURSIVO: ao
// conceder uma habilidade, o resolvedor aplica os grants internos dela
// (efeitos passivos) — ver lib/engine/grants.ts (case "ability").
//
// NB: distinto de `Ability` (lib/constants/classAbilities.ts), que é metadado de
// SUB-ESCOLHA do wizard. Aqui é o efeito mecânico consumido pelo pipeline.
//
// Conteúdo de livro fica como TODO — esta entrega é só schema/motor.

import type { Grant, Scaled } from "../../types/grants";
import type { Aprimoramento } from "../constants/spells";

export interface AbilityDef {
  id: string;
  name: string;
  type: "passive" | "active" | "reaction";
  pmCost?: number;          // se ativa/reação
  execution?: string;         // ação, movimento, reação…
  dailyUsages?: Scaled;       // escalável por nível/patamar (Parte C)
  grants?: Grant[];          // efeitos passivos — EXPANDIDOS recursivamente
  upgrades?: Aprimoramento[];
  description: string;         // TODO: conteúdo do livro
}

// Registro por id. Entradas abaixo são ESTRUTURAIS (ilustram o schema +
// exercitam a expansão recursiva); o conteúdo textual entra depois.
export const ABILITY_DEFS: Record<string, AbilityDef> = {
  //Dahllan (missing "Amiga das Plantas, vou adicionar em raceGrants.ts")
  "amiga-das-plantas": {
    id: "amiga-das-plantas",
    name: "Amiga das Plantas",
    type: "active",
    grants: [
      // divine:true → conjurada com Sabedoria. Requer `controlar-plantas` em spells.ts.
      { type: "spell", spellId: "controlar-plantas", divine: true, bonusKnown: 1 },
    ],
    description: "Você pode lançar Controlar Plantas (atributo-chave Sabedoria).",
  },

  "armadura-alihanna": {
    id: "armadura-alihanna",
    name: "Armadura de Alihanna",
    type: "active",
    pmCost: 1,
    // Ativa: o +2 Defesa só vale quando ativada (paga 1 PM) — NÃO é grant passivo.
    grants: [],
    description: "Ação que custa 1 PM: você recebe +2 na Defesa até o fim da cena (ver livro).",
  },
  "empatia-selvagem":{
    id:"empatia-selvagem",
    name:"Empatia Selvagem",
    type:"passive",
    grants:[],
    description:"//TODO"
  },

//Elfo (todas as abilities raciais aqui.)

  "graca-glorienn":{
    id:"graca-glorienn",
    name:"Graça de Glórienn",
    type:"passive",
    description:"//TODO",
  },

  "sangue-magico":{
    id:"sangue-magico",
    name:"Sangue Mágico",
    type:"passive",
    grants:[],
    description:"//TODO"
  },

  "sentidos-elficos":{
    id:"sentidos-elficos",
    name:"Sentidos Élficos",
    type:"passive",
    grants:[],
    description:"//TODO"
  },

// Goblin:

  "engenhoso":{ //na build atual não concede nada mecanicamente falando, é meramente RP.
    id:"engenhoso",
    name: "Engenhoso",
    type: "passive",
    grants:[],
    description:"PLACEHOLDER",
  },

  "espelunqueiro":{
    id: "espelunqueiro",
    name: "Espelunqueiro",
    type: "passive",
    grants:[],
    description:"//TODO"
  },

  "rato-ruas":{
    id: "rato-ruas",
    name: "Rato das Ruas",
    type: "passive",
    grants:[],
    description:"//TODO"
  },

// Lefou
  "cria-tormenta":{
    id:"cria-tormenta",
    name:"Cria da Tormenta",
    type:"passive",
    grants:[],
    description:"PLACEHOLDER",
  },

  "deformidade":{
    id:"deformidade",
    name:"Deformidade",
    type:"passive",
    grants:[],
    description:""
  },

  // ── Stubs por preencher: descomente e complete UMA raça por vez ──
  // (slot vazio {} é erro de tipo; só vire AbilityDef quando for preencher)
  // Minotauro — TODO: couro-rigido, faro, medo-altura
  // Qareen — TODO: desejos, resistencia-elemental, tatuagem-mistica
  // Golem — TODO: chassi, criatura-artificial, proposito-criacao, fonte-elemental
  // Hynne — TODO: arremessador, pequeno-rechonchudo, sorte-salvadora
  // Kliren — TODO: hibrido, engenhosidade, ossos-frageis, vanguardista
  // Medusa — TODO: cria-megalokk, natureza-venenosa, olhar-atordoante
  // Osteon — TODO: armadura-ossea, memoria-postuma, natureza-esqueletica, preco-nao-vida
  // Sereia/Tritão — TODO


  "instinto-selvagem": {
    id: "instinto-selvagem",
    name: "Instinto Selvagem",
    type: "passive",
    grants: [
      { type: "skill", skill: "Sobrevivência" },
      { type: "sense", sense: "lowlight" },
    ],
    description: "TODO: conteúdo do livro.",
  },

  // Ativa: custo de PM + usos/dia escaláveis, sem grants passivos.
  "furia-de-batalha": {
    id: "furia-de-batalha",
    name: "Fúria de Batalha",
    type: "active",
    pmCost: 2,
    execution: "Ação livre",
    dailyUsages: { base: 1, porPatamar: 1 },
    description: "TODO: conteúdo do livro.",
  },
};

export function getAbilityDef(id: string): AbilityDef | undefined {
  return ABILITY_DEFS[id];
}
