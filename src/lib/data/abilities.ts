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
  "armadura-alihanna": {
    id: "armadura-alihanna",
    name: "Armadura de Alihanna",
    type: "active",
    pmCost:1,
    grants: [
      { type: "defense", value:2 },
    ],
    description: "TODO: conteúdo do livro.",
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

  "instinto-selvagem": {
    id: "instinto-selvagem",
    nome: "Instinto Selvagem",
    tipo: "passiva",
    grants: [
      { type: "skill", skill: "Sobrevivência" },
      { type: "sense", sense: "lowlight" },
    ],
    descricao: "TODO: conteúdo do livro.",
  },

  // Ativa: custo de PM + usos/dia escaláveis, sem grants passivos.
  "furia-de-batalha": {
    id: "furia-de-batalha",
    nome: "Fúria de Batalha",
    tipo: "ativa",
    custoPm: 2,
    execucao: "Ação livre",
    usosPorDia: { base: 1, porPatamar: 1 },
    descricao: "TODO: conteúdo do livro.",
  },
};

export function getAbilityDef(id: string): AbilityDef | undefined {
  return ABILITY_DEFS[id];
}
