// ============================================================
// PODERES GERAIS — Catálogo T20 JDA
// ============================================================

import type { Power } from "../../../types/powers";

// Opções de arma para Foco em Arma (choice de alvo).
// Cada opção é uma referência semântica; o resolver de choices
// injeta o bônus de +2 em ataque ao resolver a escolha.
const WEAPON_CHOICE_OPTIONS = [
  "espada-longa", "espada-curta", "machado", "arco-curto", "arco-longo",
  "lanca", "adaga", "martelo-de-guerra", "clava", "besta",
  "maça", "mangual", "cajado", "faca-de-combate", "alabarda",
].map((w) => ({
  type: "ability" as const,
  abilityId: `foco-em-arma:${w}`,
}));

export const GENERAL_POWERS: Power[] = [
  {
    id: "esquiva",
    name: "Esquiva",
    description:
      "Você aprende a se esquivar de ataques com agilidade. +2 em Defesa e em Reflexos.",
    category: "combat",
    prerequisites: [
      { type: "attribute", attr: "dex", min: 13 },
    ],
    grants: [
      // +2 Defesa (bônus "outros" — fora de armadura/escudo)
      { type: "defense", value: 2 },
      // +2 Reflexos — modelado como bônus de DES até existir grant 'savingThrow'
      { type: "attribute", attr: "dex", value: 2 },
    ],
  },

  {
    id: "foco-em-arma",
    name: "Foco em Arma",
    description:
      "Escolha uma arma com a qual você seja proficiente. Você recebe +2 em testes de ataque com ela.",
    category: "combat",
    prerequisites: [
      // O jogador deve ter proficiência com a arma escolhida;
      // a validação específica ocorre ao resolver o choice 'foco-em-arma:alvo'.
      { type: "proficiency", proficiencyId: "armas-marciais" },
    ],
    grants: [
      {
        type: "choice",
        choiceId: "foco-em-arma:alvo",
        pick: 1,
        options: WEAPON_CHOICE_OPTIONS,
        // O bônus de +2 em ataque é aplicado condicionalmente quando
        // a arma equipada corresponde à escolha (via conditional futuro).
        // Por ora a escolha registra a arma-alvo para uso pela UI e pelo motor.
      },
    ],
  },

  {
    id: "magia-discreta",
    name: "Magia Discreta",
    description:
      "Você aprendeu a lançar magias de forma sutil, sem precisar gesticular ou falar em voz alta. Não sofre penalidade por conjurar em situações de restrição de movimento ou voz.",
    category: "magic",
    prerequisites: [],
    grants: [
      // Flag semântica consumida pela UI e pelo motor de conjuração.
      { type: "ability", abilityId: "magia-discreta" },
    ],
  },

  // ── Poderes Gerais usados por Origens (ids canônicos) ──────
  // grants: [] preserva o comportamento atual (hoje são só flags); mecânica
  // e descrição entram depois, neste único lugar.
  { id: "sortudo", name: "Sortudo", description: "// TODO: preencher do livro (conteúdo licenciado).", category: "destiny", prerequisites: [], grants: [] },
  { id: "vontade-de-ferro", name: "Vontade de Ferro", description: "// TODO: preencher do livro (conteúdo licenciado).", category: "destiny", prerequisites: [], grants: [] },
  { id: "torcida", name: "Torcida", description: "// TODO: preencher do livro (conteúdo licenciado).", category: "destiny", prerequisites: [], grants: [] },
  { id: "atraente", name: "Atraente", description: "// TODO: preencher do livro (conteúdo licenciado).", category: "destiny", prerequisites: [], grants: [] },
  { id: "acrobatico", name: "Acrobático", description: "// TODO: preencher do livro (conteúdo licenciado).", category: "destiny", prerequisites: [], grants: [] },
  { id: "vitalidade", name: "Vitalidade", description: "// TODO: preencher do livro (conteúdo licenciado).", category: "destiny", prerequisites: [], grants: [] },
  { id: "lobo-solitario", name: "Lobo Solitário", description: "// TODO: preencher do livro (conteúdo licenciado).", category: "destiny", prerequisites: [], grants: [] },
  { id: "sentidos-agucados", name: "Sentidos Aguçados", description: "// TODO: preencher do livro (conteúdo licenciado).", category: "destiny", prerequisites: [], grants: [] },
  { id: "medicina", name: "Medicina", description: "// TODO: preencher do livro (conteúdo licenciado).", category: "destiny", prerequisites: [], grants: [] },
  { id: "comandar", name: "Comandar", description: "// TODO: preencher do livro (conteúdo licenciado).", category: "destiny", prerequisites: [], grants: [] },
  { id: "investigador", name: "Investigador", description: "// TODO: preencher do livro (conteúdo licenciado).", category: "destiny", prerequisites: [], grants: [] },
  { id: "aparencia-inofensiva", name: "Aparência Inofensiva", description: "// TODO: preencher do livro (conteúdo licenciado).", category: "destiny", prerequisites: [], grants: [] },
  { id: "bravura", name: "Bravura", description: "Você é imune a efeitos de Medo. Aliados a até 9m de você recebem +2 em testes contra Medo.", category: "destiny", prerequisites: [], grants: [] },
  { id: "combate-defensivo", name: "Combate Defensivo", description: "// TODO: preencher do livro (conteúdo licenciado).", category: "combat", prerequisites: [], grants: [] },
  { id: "estilo-de-disparo", name: "Estilo de Disparo", description: "// TODO: preencher do livro (conteúdo licenciado).", category: "combat", prerequisites: [], grants: [] },
  { id: "veneficio", name: "Venefício", description: "// TODO: preencher do livro (conteúdo licenciado).", category: "combat", prerequisites: [], grants: [] },
];

export const GENERAL_POWER_BY_ID: Record<string, Power> = Object.fromEntries(
  GENERAL_POWERS.map((p) => [p.id, p])
);
