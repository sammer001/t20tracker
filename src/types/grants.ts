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

// Query dinâmica de choices: o nó 'choice' busca opções em tempo de resolução
// contra um catálogo. `category` é string[] (NÃO ItemCategory[]) de propósito —
// types/grants.ts não pode importar de constants/items.ts (import circular: items
// já importa Grant daqui). A validação contra ItemCategory vive no queryResolver.
export type EntityQuery =
  | { entity: "power"; category?: string[] }
  | { entity: "item";  category?: string[]; weaponCategory?: "simples" | "marcial"; maxPrice?: number; tags?: string[] }
  // castingAttr: quando presente, é grudado em CADA opção de magia resultante
  // (ex.: Tatuagem Mística do Qareen → magia escolhida conjurada com Carisma),
  // tornando o override por-magia — multiclasse-safe (não mexe na chave da classe).
  | { entity: "spell"; circle?: number; school?: string[]; tradition?: SpellTradition; castingAttr?: AttrKey };

// Alias de compatibilidade: o campo existente `query?: ChoiceQuery` segue compilando.
export type ChoiceQuery = EntityQuery;

// ─── União discriminada de Grant ──────────────────────────────
export type Grant =
  | { type: "attribute"; attr: AttrKey; value: number; bonusType?: string }
  | { type: "skill"; skill: SkillKey }
  | { type: "proficiency"; proficiencyId: string }
  | { type: "sense"; sense: SenseKind; range?: number }
  | { type: "movement"; mode: MovementMode; value: number; ignoreLoadPenalty?: boolean; bonusType?: string }
  // base/perLevel = forma legada ("+base no 1º, +perLevel por nível seguinte",
  // escala level−1). value:Scaled = forma generalizada (Parte C). ex.: Anão "Duro como Pedra".
  | { type: "pv"; base?: number; perLevel?: number; value?: Scaled }
  // perPatamar: +X PM por patamar de poder (Iniciante/Veterano/Campeão/Lenda).
  // ex.: Paladino do "Bem" → { type: 'pm', perPatamar: 2 }. value:Scaled = forma generalizada.
  | { type: "pm"; base?: number; perLevel?: number; perPatamar?: number; value?: Scaled }
  | { type: "resistance"; damageType: string; value: Scaled }
  // Bônus de Defesa vindo de poder/raça/classe (Esquiva, Carapaça do Lefou…).
  | { type: "defense"; value: Scaled; bonusType?: string }
  | { type: "ability"; abilityId: string }            // habilidade/poder concedido
  | { type: "item"; itemId: string; qty?: number }    // ex.: Grimório do Mago, Foco do Bruxo
  // divine: magia divina concedida (Devoção) — tradição divina (gating de símbolo
  // sagrado). castingAttr: sobrescreve o atributo-chave SÓ desta magia (ex.: Suraggel
  // Luz com Carisma), independente da tradição. Ausente → chave da tradição.
  | { type: "spell"; spellId?: string; bonusKnown?: number; divine?: boolean; castingAttr?: AttrKey }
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
  | { type: "choice"; choiceId: string; pick: number; options: Grant[]; swappable?: { match: "skill"; to: Grant }; query?: ChoiceQuery }
  // Açúcar sobre 'choice' para escolha de PERÍCIAS: options é uma lista de nomes
  // de perícia (string[]). O resolver "desugar" para um 'choice' mapeando cada
  // nome para { type: 'skill', skill } — ver case "skillChoice" em engine/grants.ts.
  // Usado por classes (ex.: Caçador "Luta ou Pontaria", Nobre "Diplomacia ou Intimidação").
  | { type: "skillChoice"; choiceId: string; pick: number; options: string[] }
  // Bônus NUMÉRICO de perícia (≠ 'skill', que só TREINA). value escalável.
  // bonusType: mesmo tipo NÃO acumula (vale o maior); ausente/tipos distintos somam.
  | { type: "skillBonus"; skill: SkillKey; value: Scaled; bonusType?: string }
  // Sobrescreve o atributo-chave de uma tradição (ou ambas) para o personagem.
  // Emitido por caminho de classe (Arcanista→Bruxo: arcana/Cha) ou raça/poder.
  | { type: "castingAttrOverride"; scope: "arcana" | "divina" | "all"; attr: AttrKey }
  // Bundle de grants: um conjunto atômico de grants que pode ser selecionado
  // como opção de um nó 'choice'. O label é preservado para exibição na UI
  // ("você escolheu: Aggelus"). O engine expande via case "grantBundle".
  | { type: "grantBundle"; label: string; grants: Grant[] };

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
