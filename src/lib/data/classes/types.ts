// ============================================================
// CATÁLOGO DE CLASSES — esquema modular (Parte A)
// ============================================================
//
// Uma entrada por classe, em arquivo próprio, para suportar Homebrew
// da comunidade (mesmo padrão de lib/constants/proficiencies.ts).
// NADA de atributo hardcoded em componente: toda regra mecânica é
// expressa como Grant[] e consumida pelo pipeline de derivação.

import type { Grant, AttrKey } from "../../../types/grants";
import type { ContentCompleteness } from "../../../types";

export interface ClassDef {
  id: string;            // slug estável (sem acentos) — chave do registro
  name: string;          // nome exibido
  description: string;

  // ── Vitalidade e mana ──────────────────────────────────────
  pvBase: number;        // PV no 1º nível (antes do modificador de CON)
  pvPerLevel: number;    // PV ganhos por nível seguinte (antes de CON)
  pmPerLevel: number;    // PM ganhos por nível
  pmAttribute: AttrKey | null;  // atributo-chave de conjuração; null = não conjura
  /**
   * Atributo somado ao PM A CADA NÍVEL da classe. No Livro Básico só três
   * classes têm isso: Arcanista ("6 PM + atributo-chave", que muda com o
   * Caminho — daí o "chave"), Bardo e Bucaneiro ("+ Carisma").
   *
   * NÃO é a mesma coisa que `pmAttribute`: o Clérigo conjura com Sabedoria e
   * mesmo assim ganha 5 PM secos por nível. E não é aqui que entram as
   * habilidades que somam o atributo UMA VEZ (o Abençoado do paladino) — essas
   * são grants de `pm`.
   */
  pmAttributePerLevel: AttrKey | "chave" | null;

  // ── Perícias ───────────────────────────────────────────────
  trainedSkillsCount: number;   // escolhas-base da classe (+ modificador de INT)
  skillList: string[];          // perícias da classe disponíveis para escolha
  fixedSkills: string[];        // perícias treinadas automaticamente

  // ── Proficiências (apenas IDs do dicionário independente) ───
  proficiencyIds: string[];

  // ── Grants por nível (level-aware) ─────────────────────────
  // nível → efeitos liberados NAQUELE nível. O pipeline acumula todos
  // os níveis ≤ nível do personagem (ver classDefGrants).
  grantsByLevel: Record<number, Grant[]>;

  // ── Progressão de magias (Parte E) ─────────────────────────
  // Deriva círculo máximo e nº de magias conhecidas A PARTIR do nível
  // (mapa nível→valor, step function). Substitui qualquer círculo hardcoded.
  // Ausente → classe não-conjuradora (cai no seletor genérico por nível).
  magias?: {
    atributoChave: AttrKey;
    conhecidasPorNivel: Record<number, number>;
    circuloMaxPorNivel: Record<number, number>;
  };

  // ── Flags ──────────────────────────────────────────────────
  isCaster: boolean;
  isDivineCaster: boolean;      // Clérigo/Druida/Paladino → devoto automático
  supplementSource: string;

  // Ausente/"complete" = grantsByLevel cobre toda a progressão do livro.
  // "partial" = só o 1º nível está aqui (ver docs/content-gaps.md — NOTA:
  // grantsByLevel deste catálogo ainda não é lido por classGrants()/
  // character.ts, que usa o caminho legado CLASS_ABILITIES; baixo impacto
  // real até o cutover, ver classes/index.ts).
  completeness?: ContentCompleteness;
}
