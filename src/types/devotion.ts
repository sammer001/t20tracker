// ============================================================
// SISTEMA DE DEVOÇÃO — modelo de dados (Tormenta20)
// ============================================================
//
// A Devoção é um eixo TRANSVERSAL — não é raça, classe nem origem.
// É uma fonte de Grants própria, com regras de elegibilidade, poderes
// concedidos, obrigações e símbolo sagrado. Ver:
//   • lib/data/divindades/      → catálogo de deuses
//   • lib/data/grantedPowers.ts → poderes concedidos (emitem Grant[])
//   • lib/engine/devotion.ts    → seletores + integração no pipeline

import type { ContentCompleteness } from "./index";

export type CanalizeEnergy = "positiva" | "negativa" | "escolha";
export type ChosenEnergy = "positiva" | "negativa";

export interface Divindade {
  id: string;
  nome: string;
  dominio: string;

  // Quem pode ser devoto COM poderes (além das regras universais — ver
  // selectableGods: Humano e Clérigo podem cultuar qualquer deus).
  devotos: { races: string[]; classes: string[] };

  canalizarEnergia: CanalizeEnergy;
  armaPreferida: string;

  // IDs apontando para GRANTED_POWERS (lib/data/grantedPowers.ts).
  poderesConcedidos: string[];

  // Texto vindo do livro — conteúdo licenciado, preenchido manualmente.
  obrigacoes: string;
  crencas: string;

  // Tema visual (chave de cor por domínio — reaproveita o padrão schoolColors).
  domainTheme: DomainTheme;

  // Ausente/"complete" = obrigacoes/crencas com texto real do livro.
  // "placeholder" = texto ainda não preenchido (ver docs/content-gaps.md).
  completeness?: ContentCompleteness;
}

// Paleta por domínio (strings Tailwind literais, p/ o scanner JIT).
export type DomainTheme =
  | "justica"   // dourado/azul
  | "trevas"    // roxo/preto
  | "magia"     // violeta/índigo
  | "natureza"  // verde
  | "guerra"    // vermelho
  | "neutro";   // âmbar padrão

// ─── Estado do personagem (slice da store) ────────────────────
export interface DevotionState {
  godId: string;
  // Só quando a divindade é 'escolha'. IMUTÁVEL depois de definida.
  energyChoice?: ChosenEnergy;
  // Poderes concedidos escolhidos (IDs de GRANTED_POWERS).
  chosenPowers: string[];
  // Obrigação violada → PM bloqueado até o próximo dia (ver violateObligation).
  pmBlocked?: boolean;
}

// Devoções "amplas" especiais (sem deus específico) — ver grantedPowerCount.
export const BEM_DEVOTION_ID = "bem";       // Paladino do "Bem": 0 poderes, +2 PM/patamar
export const PANTEAO_DEVOTION_ID = "panteao"; // Panteão inteiro: 0 poderes
