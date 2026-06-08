// ============================================================
// PODERES CONCEDIDOS — fonte de Grants da Devoção
// ============================================================
//
// Cada poder concedido emite Grant[], que entram na MESMA fila das
// demais fontes (raça/classe/origem/item). Poderes que concedem magias
// usam { type:'spell', divine:true } → conjuradas com Sabedoria.
//
// `description` é texto licenciado do livro: placeholder // TODO.

import type { Grant } from "../../types/grants";

export interface GrantedPower {
  id: string;
  nome: string;
  godId: string;          // divindade dona (ou "shared")
  description: string;    // TODO: preencher do livro (conteúdo licenciado)
  grants: Grant[];
}

export const GRANTED_POWERS: GrantedPower[] = [
  // ─── Compartilhados ──────────────────────────────────────
  { // Arsenal, Khalmyr, Lin-Wu, Valkaria
    id: "coragem-total",
    nome: "Coragem Total",
    godId: "shared",
    description: "// TODO: preencher do livro (conteúdo licenciado).",
    grants: [
      // Magia divina concedida → conjurada com Sabedoria, não com o atributo da classe.
      { type: "spell", spellId: "causa-ferimento-leve", divine: true, bonusKnown: 1 },
    ],
  },
  // ─── Aharadak (Tormenta) ──────────────────────────────────────
  {
    id: "tor-afinidade",
    nome: "Afinidade com Tormenta",
    godId: "aharadak",
    description: "// TODO: preencher do livro (conteúdo licenciado).",
    grants: [
      { type: "resistance", damageType: "thunder", value: 5 },
    ],
  },
  {
    id:"tor-extase-loucura",
    nome:"Êxtase da Loucura",
    godId:"aharadak",
    description: "// TODO: preencher do livro (conteúdo licenciado).",
    grants:[]
  },
  {
    id:"tor-percepcao-temporal",
    nome:"Percepção Temporal",
    godId:"aharadak",
    description: "// TODO: preencher do livro (conteúdo licenciado).",
    grants:[]
  },
  {
    id:"tor-rejeição-divina",
    nome:"Rejeição Divina",
    godId:"aharadak",
    description: "// TODO: preencher do livro (conteúdo licenciado).",
    grants:[]
  },
  // ─── Allihanna (Natureza) ──────────────────────────────────────
  {
    id:"all-compreender-ermos",
    nome:"Compreender os Ermos",
    godId:"allihanna",
    description: "// TODO: preencher do livro (conteúdo licenciado).",
    grants:[]
  },
  {
    id:"all-dedo-verde",
    nome:"Dedo Verde",
    godId:"allihanna",
    description: "// TODO: preencher do livro (conteúdo licenciado).",
    grants:[]
  },
  {
    id:"all-descanso-natural",
    nome:"Descanso Natural",
    godId:"allihanna",
    description: "// TODO: preencher do livro (conteúdo licenciado).",
    grants:[]
  },
  {
    id:"all-voz-natureza",
    nome:"Voz da Natureza",
    godId:"allihanna",
    description: "// TODO: preencher do livro (conteúdo licenciado).",
    grants:[]
  },

  // ─── Arsenal (Guerra) ──────────────────────────────────────
  {
    id: "ars-conjurar-arma",
    nome: "Conjurar Arma",
    godId: "arsenal",
    description: "// TODO: preencher do livro (conteúdo licenciado).",
    grants: []
  },
  {
    id:"ars-fe-guerreira",
    nome:"Fé Guerreira",
    godId:"arsenal",
    description: "// TODO: preencher do livro (conteúdo licenciado).",
    grants:[]
  },
  {
    id:"ars-sangue-ferro",
    nome:"Sangue de Ferro",
    godId:"arsenal",
    description: "// TODO: preencher do livro (conteúdo licenciado).",
    grants:[]
  },

  // ─── Azgher (Sol) ──────────────────────────────────────
  {
    id:"azg-espada-solar",
    nome:"Espada Solar",
    godId:"azgher",
    description: "// TODO: preencher do livro (conteúdo licenciado).",
    grants:[]
  },
  {
    id:"azg-fulgor-solar",
    nome:"Fulgor Solar",
    godId:"azgher",
    description: "// TODO: preencher do livro (conteúdo licenciado).",
    grants:[]
  },
  {
    id:"azg-habitante-deserto",
    nome:"Habitante do Deserto",
    godId:"azgher",
    description: "// TODO: preencher do livro (conteúdo licenciado).",
    grants:[]
  },
  {
    id:"azg-inimigo-tenebra",
    nome:"Inimigo de Tenebra",
    godId:"azgher",
    description: "// TODO: preencher do livro (conteúdo licenciado).",
    grants:[]
  },

  // ─── Hynnin (Justiça) ──────────────────────────────────────
  {
    id:"hyn-apostar-trapaceiro",
    nome:"Apostar com o Trapaceiro",
    godId:"hynnin",
    description: "// TODO: preencher do livro (conteúdo licenciado).",
    grants:[]
  },
  {
    id:"hyn-farsa-fingidor",
    nome:"Farsa do Fingidor",
    godId:"hynnin",
    description: "// TODO: preencher do livro (conteúdo licenciado).",
    grants:[]
  },
  {
    id:"hyn-forma-macaco",
    nome:"Forma de Macaco",
    godId:"hynnin",
    description: "// TODO: preencher do livro (conteúdo licenciado).",
    grants:[]
  },
  {
    id:"hyn-golpista-divino",
    nome:"Golpista Divino",
    godId:"hynnin",
    description: "// TODO: preencher do livro (conteúdo licenciado).",
    grants:[]
  },

  // ─── Kallyadranoch (Justiça) ──────────────────────────────────────
  
  // ─── Khalmyr (Justiça) ──────────────────────────────────────
  {
    id: "khal-dom-verdade",
    nome: "Dom da Verdade",
    godId: "khalmyr",
    description: "// TODO: preencher do livro (conteúdo licenciado).",
    grants: [
      { type: "proficiency", proficiencyId: "martial-weapons" },
    ],
  },
  {
    id: "khal-espada-justiceira",
    nome: "Espada Justiceira",
    godId: "khalmyr",
    description: "// TODO: preencher do livro (conteúdo licenciado).",
    grants: [
      // Magia divina concedida → conjurada com Sabedoria, não com o atributo da classe.
      { type: "spell", spellId: "causa-ferimento-leve", divine: true, bonusKnown: 1 },
    ],
  },
  {
    id: "khal-reparar-injustica",
    nome: "Reparar Injustiça",
    godId: "khalmyr",
    description: "// TODO: preencher do livro (conteúdo licenciado).",
    grants: [
      // Magia divina concedida → conjurada com Sabedoria, não com o atributo da classe.
      { type: "spell", spellId: "causa-ferimento-leve", divine: true, bonusKnown: 1 },
    ],
  },

  // ─── Lena (Trevas) ───────────────────────────────────────

  // ─── Lin-Wu (Trevas) ───────────────────────────────────────

  // ─── Marah (Trevas) ───────────────────────────────────────

  // ─── Megalokk (Trevas) ───────────────────────────────────────

  // ─── Nimb (Trevas) ───────────────────────────────────────

  // ─── Oceano (Trevas) ───────────────────────────────────────

  // ─── Sszzaas (Trevas) ───────────────────────────────────────
  
  // ─── Tannah-Toh (Trevas) ───────────────────────────────────────

  // ─── Tenebra (Trevas) ───────────────────────────────────────
  {
    id: "tenebra-manto-das-sombras",
    nome: "Manto das Sombras",
    godId: "tenebra",
    description: "// TODO: preencher do livro (conteúdo licenciado).",
    grants: [
      { type: "sense", sense: "darkvision", range: 18 },
      { type: "skill", skill: "Furtividade" },
    ],
  },
  {
    id: "tenebra-resistencia-sombria",
    nome: "Resistência Sombria",
    godId: "tenebra",
    description: "// TODO: preencher do livro (conteúdo licenciado).",
    grants: [
      { type: "resistance", damageType: "trevas", value: 5 },
    ],
  },

  // ─── Thwor (Magia) ──────────────────────────────────────────

  // ─── Thyatis (Magia) ──────────────────────────────────────────

  // ─── Valkaria (Magia) ──────────────────────────────────────────

  // ─── Wynna (Magia) ──────────────────────────────────────────
  {
    id: "wynna-dom-da-magia",
    nome: "Dom da Magia",
    godId: "wynna",
    description: "// TODO: preencher do livro (conteúdo licenciado).",
    grants: [
      // Aprende uma magia arcana extra e reduz o custo de magias em 1 PM.
      { type: "spell", bonusKnown: 1 },
      { type: "pmCostReduction", scope: "magia", value: 1 },
    ],
  },
  {
    id: "wynna-bencao-arcana",
    nome: "Bênção Arcana",
    godId: "wynna",
    description: "// TODO: preencher do livro (conteúdo licenciado).",
    grants: [
      { type: "spell", spellId: "detectar-magia", divine: true, bonusKnown: 1 },
    ],
  },
];

export const GRANTED_POWER_BY_ID: Record<string, GrantedPower> = Object.fromEntries(
  GRANTED_POWERS.map((p) => [p.id, p])
);

// Resolve IDs em poderes, ignorando órfãos (homebrew removido).
export function getGrantedPowers(ids: string[]): GrantedPower[] {
  return ids
    .map((id) => GRANTED_POWER_BY_ID[id])
    .filter((p): p is GrantedPower => p !== undefined);
}
