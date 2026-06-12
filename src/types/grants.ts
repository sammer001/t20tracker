// ============================================================
// CONTRATO UNIVERSAL DE GRANTS — Tormenta20 Engine
// ============================================================
//
// Toda fonte (Raça, Origem, Classe, Poder, Item) emite um Grant[].
// Um único resolvedor (lib/engine/grants.ts) consome esses grants de
// forma ciente de nível e produz os efeitos derivados do personagem.
//
// Substitui as flags/mecanismos paralelos legados:
//   proficiencyIds            → { type: 'proficiency' }
//   bonusSpellsLimit (Mago)   → { type: 'spell', bonusKnown }
//   item-injection no finalize→ { type: 'item' } (disparado por 'choice')
//   sub-escolhas de classe    → { type: 'choice' } (recursivo)

import type { AttributeKey } from "./index";

// Apelidos semânticos usados pelo contrato.
export type AttrKey = AttributeKey;
export type SkillKey = string; // nome da perícia (ver lib/constants/skills.ts)

export type SenseKind = "lowlight" | "darkvision";
export type MovementMode = "walk" | "fly" | "swim";

// Categoria marcial de uma arma (para recategorização — ver weaponCategory).
export type WeaponCategory = "simples" | "marcial";

// Tradição de conjuração (lado do CONJURADOR). O lado da MAGIA usa
// "arcana" | "divina" | "ambas" (ver SpellDef.tradition em constants/spells).
export type SpellTradition = "arcana" | "divina";

// ─── Valor escalável (Parte C) ────────────────────────────────
// Generaliza os perLevel/perPatamar espalhados. `number` continua valendo
// (constante) — então number ⊂ Scaled, e todo dado antigo `value: number`
// permanece válido sem migração. Objeto: base + porNivel×nível + porPatamar×patamar.
//   Patamar = tierOf(nível): Iniciante/Veterano/Campeão/Lenda em 1/5/11/17.
export type Scaled = number | { base?: number; porNivel?: number; porPatamar?: number };

// ─── Query dinâmica de choices ────────────────────────────────
// Permite que um nó 'choice' busque suas opções em tempo de resolução
// a partir de um catálogo (ex.: todos os poderes de categoria 'combat').
// Evita dependência circular: usa strings genéricas em vez de importar
// PowerCategory de types/powers.ts.
export interface ChoiceQuery {
  entity: "power";       // extensível futuramente: 'item' | 'spell'
  category?: string[];   // ex.: ['combat', 'destiny']
}

// ─── União discriminada de Grant ──────────────────────────────
export type Grant =
  | { type: "attribute"; attr: AttrKey; value: number }
  | { type: "skill"; skill: SkillKey }
  | { type: "proficiency"; proficiencyId: string }
  | { type: "sense"; sense: SenseKind; range?: number }
  | { type: "movement"; mode: MovementMode; value: number; ignoreLoadPenalty?: boolean }
  // base/perLevel = forma legada ("+base no 1º, +perLevel por nível seguinte",
  // escala level−1). value:Scaled = forma generalizada (Parte C). ex.: Anão "Duro como Pedra".
  | { type: "pv"; base?: number; perLevel?: number; value?: Scaled }
  // perPatamar: +X PM por patamar de poder (Iniciante/Veterano/Campeão/Lenda).
  // ex.: Paladino do "Bem" → { type: 'pm', perPatamar: 2 }. value:Scaled = forma generalizada.
  | { type: "pm"; base?: number; perLevel?: number; perPatamar?: number; value?: Scaled }
  | { type: "resistance"; damageType: string; value: Scaled }
  // Bônus de Defesa vindo de poder/raça/classe (Esquiva, Carapaça do Lefou…).
  | { type: "defense"; value: Scaled }
  | { type: "ability"; abilityId: string }            // habilidade/poder concedido
  | { type: "item"; itemId: string; qty?: number }    // ex.: Grimório do Mago, Foco do Bruxo
  // divine: magia divina concedida (Devoção) — usa Sabedoria como atributo-chave
  // de conjuração, independentemente da classe (ver lib/engine/devotion.ts).
  | { type: "spell"; spellId?: string; bonusKnown?: number; divine?: boolean }
  // Acesso a uma LISTA de magias (≠ 'spell', que concede magia específica/slots).
  // schools ausente = todas as escolas. Vários spellAccess se SOMAM (união).
  // A escolha "3 escolas" do Bardo/Druida é um nó 'choice' cujas options são
  // spellAccess de uma escola cada — a trava vem do isFinalized existente.
  | { type: "spellAccess"; traditions: SpellTradition[]; schools?: string[] }
  // ── Tipos do catálogo completo (Parte A) ──────────────────────
  // Redução de custo de PM num escopo (ex.: magias de certa escola/arma).
  | { type: "pmCostReduction"; scope: string; value: number }
  // Recategoriza armas (ex.: Anão trata machados/martelos/picaretas como simples).
  | { type: "weaponCategory"; weapons: string[]; treatAs: WeaponCategory }
  // Açúcar sintático sobre 'choice': "+value em `count` atributos distintos,
  // exceto `exclude`" (ex.: Osteon "+2 em três atributos, exceto CON").
  // Carrega choiceId próprio para resolver pela mesma via dos demais choices.
  | { type: "attributeChoice"; choiceId: string; value: number; count: number; exclude?: AttrKey[] }
  // Grant condicional (Parte B): contribui `grants` SÓ quando a condição `when`
  // (vocabulário controlado — ver lib/engine/conditions.ts) é verdadeira para o
  // personagem. Condições de alvo/ambiente (vs-tipo:*, subterraneo) viram bônus
  // SITUACIONAL na ficha, não soma fixa.
  | { type: "conditional"; when: string; grants: Grant[] }
  // Recursivo de propósito: modela Humano (distribuir atributos), Osteon
  // ("+2 em três atributos exceto CON") e Origem (2 benefícios entre perícias/poderes).
  // swappable (Parte D): uma opção escolhida que case com `match` (ex.: perícia)
  // pode ser trocada por `to` (ex.: um poder geral) — sem inflar a lista de opções.
  // query (Poderes/Origens): quando presente, o resolver busca opções dinamicamente
  // em vez de usar a lista estática `options` (que pode ser [] neste caso).
  | { type: "choice"; choiceId: string; pick: number; options: Grant[]; swappable?: { match: "skill"; to: Grant }; query?: ChoiceQuery };

export type GrantType = Grant["type"];

// Qualquer fonte do jogo expõe seus efeitos como grants.
export interface GrantSource {
  grants: Grant[];
}

// Resolução de um nó { type: 'choice' }: os grants efetivamente escolhidos
// pelo jogador (já mapeados pela UI/adaptadores). Generaliza o isFinalized
// da Fase 5 — vale para distribuição de atributos racial, caminho do
// Arcanista, perícia do Ladino e benefícios de Origem.
//   choiceId → grants resultantes da escolha.
export type ResolvedChoices = Record<string, Grant[]>;

// Item da fila de escolhas ainda pendentes (a UI renderiza isto).
export interface PendingChoice {
  choiceId: string;
  pick: number;       // quantas opções escolher
  remaining: number;  // quantas ainda faltam
  options: Grant[];   // opções disponíveis (já filtradas de perícias em colisão)
  // Parte D: troca disponível para opções que casem com `match`.
  swappable?: { match: "skill"; to: Grant };
  // Parte F: perícias que foram REMOVIDAS de `options` por já estarem treinadas
  // (classe + INT + origem + Versátil). A UI usa isto para oferecer substituição
  // em vez de desperdiçar a escolha treinando a mesma perícia duas vezes.
  collidingSkills?: string[];
  // Presença indica pool dinâmica de poderes: a UI deve buscar opções via query
  // em vez de usar a lista estática `options`.
  query?: ChoiceQuery;
}
