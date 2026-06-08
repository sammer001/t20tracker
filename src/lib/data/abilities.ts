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
  nome: string;
  tipo: "passiva" | "ativa" | "reacao";
  custoPm?: number;          // se ativa/reação
  execucao?: string;         // ação, movimento, reação…
  usosPorDia?: Scaled;       // escalável por nível/patamar (Parte C)
  grants?: Grant[];          // efeitos passivos — EXPANDIDOS recursivamente
  aprimoramentos?: Aprimoramento[];
  descricao: string;         // TODO: conteúdo do livro
}

// Registro por id. Entradas abaixo são ESTRUTURAIS (ilustram o schema +
// exercitam a expansão recursiva); o conteúdo textual entra depois.
export const ABILITY_DEFS: Record<string, AbilityDef> = {
  // Passiva com grants internos: Defesa escalável por patamar + condicional.
  "couraca-natural": {
    id: "couraca-natural",
    nome: "Couraça Natural",
    tipo: "passiva",
    grants: [
      { type: "defense", value: { porPatamar: 1 } }, // +1 Defesa por patamar (Scaled)
      // +1 Defesa adicional SÓ empunhando escudo (conditional, Parte B).
      { type: "conditional", when: "empunhando-escudo", grants: [{ type: "defense", value: 1 }] },
    ],
    descricao: "TODO: conteúdo do livro.",
  },

  // Passiva que concede perícia + sentido (prova recursão de skill/sense).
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
