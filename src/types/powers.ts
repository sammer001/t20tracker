// ============================================================
// SISTEMA DE PODERES — Tormenta20 Engine
// ============================================================
//
// Define a estrutura formal de Poderes Gerais e de Classe.
// Todo poder emite Grant[] que o motor unificado processa.
// Pré-requisitos são verificados pelo utilitário validatePrerequisites.

import type { AttrKey } from "./grants";
import type { Grant } from "./grants";

// Categorias de poder conforme o Tormenta20 JDA.
export type PowerCategory =
  | "combat"    // Combate
  | "destiny"   // Destino
  | "magic"     // Magia
  | "tormenta"  // Tormenta
  | "race"      // Raça (Heróis de Arton) — geral, mas exige uma raça
  | "group"     // Grupo (Heróis de Arton) — geral, mas exige OUTRO JOGADOR
                //   com o mesmo poder na cena; ver data/powers/group.ts
  | "granted"   // Concedido (por divindade/origem)
  | "class";    // Classe

// Pré-requisito discriminado — extensível sem quebrar o contrato.
export type Prerequisite =
  // `max` existe para os pré-requisitos INVERTIDOS de Heróis de Arton
  // (Repulsivo pede "Car –1 ou menor"). Sem ele o poder ficaria sem trava
  // nenhuma — pior que travado a mais.
  | { type: "attribute"; attr: AttrKey; min: number; max?: number }
  | { type: "skill"; skillId: string }
  | { type: "power"; powerId: string }
  | { type: "level"; min: number }
  | { type: "proficiency"; proficiencyId: string }
  // Satisfeito se QUALQUER um dos poderes listados já foi adquirido (ex.:
  // Disparo Preciso exige Estilo de Disparo OU Estilo de Arremesso).
  | { type: "powerAnyOf"; powerIds: string[] }
  // Satisfeito se treinado em QUALQUER uma das perícias listadas (ex.:
  // Celebrar Ritual exige Misticismo OU Religião).
  | { type: "skillAnyOf"; skillIds: string[] }
  // Habilidade de classe "Magias" (lançar magias arcanas ou divinas).
  // Pré-requisito comum de todos os Poderes de Magia.
  | { type: "spellcasting" }
  // Devoto de um deus específico (poderes concedidos). deities ausente/vazio
  // = qualquer devoção serve; presente = devoto de um dos deuses listados
  // (poderes "também concedidos por" múltiplos deuses).
  | { type: "devotion"; deities?: string[] }
  // N outros poderes já adquiridos de uma categoria (ex.: poderes da Tormenta
  // escalam e alguns exigem mínimo de "outros poderes da Tormenta").
  | { type: "categoryCount"; category: PowerCategory; min: number }
  // Círculo máximo de magia acessível (ex.: Magia Acelerada exige lançar
  // magias de 2º círculo).
  | { type: "spellCircle"; min: number }
  // Conhecer uma MAGIA específica (ex.: Contramágica Aprimorada exige Dissipar
  // Magia). Diferente de `power`: magia não é poder, e modelar como tal deixava
  // o pré-requisito impossível de cumprir — o poder nunca podia ser escolhido.
  | { type: "spellKnown"; spellId: string }
  // Pertencer a uma das raças listadas (poderes de raça, Heróis de Arton).
  // Os slugs seguem RACE_GRANTS (classSlug do nome da raça). Um slug casa
  // também com as sublinhagens: "suraggel" cobre "suraggel aggelus" e
  // "suraggel sulfure"; para restringir a uma delas, use o slug completo.
  | { type: "race"; races: string[] };

export interface Power {
  id: string;
  name: string;
  description: string;
  category: PowerCategory;
  prerequisites: Prerequisite[];
  grants: Grant[];
  // "active" = custa PM / exige uma ação, então os grants só valem enquanto
  // o jogador liga o toggle (ver ResolveContext.activeToggles). Ausente =
  // passivo: os grants valem sempre. Sem isto, um poder de 2 PM aplicaria o
  // bonus o tempo todo — pior que a lacuna.
  activation?: "active";
  // Custo em PM de ligar a habilidade. Só apresentação: o motor não debita PM
  // (o jogador controla o próprio pool), mas sem isto o botão do dock dizia
  // apenas "En Garde", e o jogador tinha de abrir a descrição para saber que
  // custa 1 PM. `AbilityDef` já tinha o campo; `Power` não, então TODO poder
  // ativo aparecia sem preço.
  pmCost?: number;
  // undefined = acessível a todos. Definido = restrito às classes listadas.
  // Inclua variantes de multiclasse explicitamente (ex: ["bardo", "multiclasse-bardo"]).
  sourceClasses?: string[];
  // true = o livro permite escolher o poder mais de uma vez ("quantas vezes
  // quiser", "outras vezes para X diferentes", "até três vezes"…). O picker
  // NÃO marca poderes repetíveis como já-adquiridos. Ausente/false = escolha única.
  repeatable?: boolean;
}
