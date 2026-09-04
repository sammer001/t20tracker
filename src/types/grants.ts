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
import type { Predicate } from "../lib/engine/conditions";

// Apelidos semânticos usados pelo contrato.
export type AttrKey = AttributeKey;
export type SkillKey = string; // nome da perícia (ver lib/constants/skills.ts)

// Coringa de perícia em `skillBonus`: "+2 em testes de perícia" (sem dizer
// qual). Vale para TODAS as perícias — o pipeline soma o valor em cada uma.
// Poderes assim são comuns em bônus situacionais ("contra criaturas menores",
// "em testes estendidos"), onde listar 29 perícias seria ruído.
export const ALL_SKILLS: SkillKey = "*";

export type SenseKind = "lowlight" | "darkvision";
export type MovementMode = "walk" | "fly" | "swim" | "climb";

// Categoria marcial de uma arma (para recategorização — ver weaponCategory).
export type WeaponCategory = "simples" | "marcial";

// Categoria de proficiência de arma do catálogo de itens (ver
// CreationItemDef.weaponCategory em constants/items.ts) — mais ampla que
// WeaponCategory acima (que só cobre a recategorização simples/marcial).
export type ItemWeaponCategory = "simples" | "marcial" | "exotica" | "fogo";

// Alcance de arma — hoje 100% derivável de `groups` (groups:["ranged"] já
// existe em toda arma à distância do catálogo), então não precisou de
// popular um campo novo item a item; ver resolveItemChoice.
export type WeaponRange = "melee" | "ranged";

// Qualidade do item (T20: comum vs. aprimorado/obra-prima). Ausente = "standard".
export type ItemQuality = "inferior" | "standard" | "improved" | "masterwork";

// Filtro de catálogo de item para o grant `itemChoice` — mesmo vocabulário de
// EntityQuery{entity:"item"}, mais weaponRange/quality. Só strings/literais
// (não importa de constants/items.ts — mesma razão do EntityQuery abaixo).
export interface ItemFilter {
  itemCategory?: string[];
  weaponCategory?: ItemWeaponCategory | ItemWeaponCategory[];
  weaponRange?: WeaponRange;
  quality?: ItemQuality;
  tags?: string[];
}

// Tradição de conjuração (lado do CONJURADOR). O lado da MAGIA usa
// "arcana" | "divina" | "ambas" (ver SpellDef.tradition em constants/spells).
export type SpellTradition = "arcana" | "divina";

// ─── Valor escalável (Parte C) ────────────────────────────────
// Generaliza os perLevel/perPatamar espalhados. `number` continua valendo
// (constante) — então number ⊂ Scaled, e todo dado antigo `value: number`
// permanece válido sem migração. Objeto: base + porNivel×nível + porPatamar×patamar.
//   Patamar = tierOf(nível): Iniciante/Veterano/Campeão/Lenda em 1/5/11/17.
// { attr } = modificador do atributo, resolvido em tempo de EXIBIÇÃO (os
// modificadores finais só existem depois do passo de grants). Ex.: "soma sua
// Sabedoria no total de PM" (Totem Espiritual). { attrCappedByLevel } = igual,
// mas limitado pelo nível: min(mod, nível) — ex.: "soma seu Carisma na Defesa,
// limitado pelo seu nível" (Insolência, Autoconfiança, Braços Calejados).
// resolveScaled retorna 0 para AMBOS (é um marcador); o valor real é somado em
// character.ts a partir de ResolvedGrants.attrScalings/skillAttrScalings, onde
// os modifiers já estão disponíveis. Válido em pv/pm/defense/skillBonus.
// { porOutroPoderDaCategoria } = escala pela quantidade de OUTROS poderes já
// adquiridos de uma categoria (ex.: poderes da Tormenta: "+1, +1 a cada dois
// outros poderes Tormenta" → { category:"tormenta", per:2, value:1, base:1 }).
// Resolvido como base + floor(outros/per)×value, outros = max(0, contagem−1).
// A contagem vem de ResolveContext.categoryCounts (pré-computada pelo chamador
// a partir dos grants/escolhas ANTES de resolver — ver lib/engine/character.ts).
export type Scaled =
  | number
  | { base?: number; porNivel?: number; porPatamar?: number }
  | { attr: AttrKey }
  | { attrCappedByLevel: AttrKey }
  | { porOutroPoderDaCategoria: { category: string; per: number; value: number; base?: number } }
  // Degraus por nível: vale a MAIOR faixa cujo `min` o personagem já alcançou.
  // Cobre o padrão "+1; no 7º nível +2; no 15º nível +3" (Herói dos Sete
  // Instrumentos), que não é linear por nível nem por patamar.
  | { byLevel: { min: number; value: number }[] };

// Query dinâmica de choices: o nó 'choice' busca opções em tempo de resolução
// contra um catálogo. `category` é string[] (NÃO ItemCategory[]) de propósito —
// types/grants.ts não pode importar de constants/items.ts (import circular: items
// já importa Grant daqui). A validação contra ItemCategory vive no queryResolver.
export type EntityQuery =
  | { entity: "power"; category?: string[]; sourceClasses?: string[] }
  | { entity: "item";  category?: string[]; weaponCategory?: "simples" | "marcial" | "exotica" | "fogo"; maxPrice?: number; tags?: string[] }
  // castingAttr: quando presente, é grudado em CADA opção de magia resultante
  // (ex.: Tatuagem Mística do Qareen → magia escolhida conjurada com Carisma),
  // tornando o override por-magia — multiclasse-safe (não mexe na chave da classe).
  // circle = círculo EXATO ("uma magia de 1º círculo" — Orar, Truque Mágico).
  // upToMaxCircle = "qualquer círculo que você possa lançar" (Conhecimento
  // Mágico e afins): o resolvedor corta pelo círculo máximo do personagem
  // (ResolveContext.maxCircle). divine marca a magia resultante como divina
  // (conta para hasDivineSpellcasting e para a chave da tradição).
  | { entity: "spell"; circle?: number; upToMaxCircle?: boolean; school?: string[]; tradition?: SpellTradition; castingAttr?: AttrKey; divine?: boolean }
  // Coringa de perícia: resolve para { type:"skill" } de todas as perícias do catálogo.
  // exclude: nomes de perícias a omitir (ex.: já treinadas pela classe).
  | { entity: "skill"; exclude?: string[] };

// Alias de compatibilidade: o campo existente `query?: ChoiceQuery` segue compilando.
export type ChoiceQuery = EntityQuery;

// Fonte de bônus: valor fixo OU modificador de atributo resolvido em tempo de exibição.
// Usado por attackBonus e damageBonus.
export type BonusSource = { flat: number } | { attr: AttrKey };

// Coringa de `weaponNames`: "a arma preferida da sua divindade". O nome real
// só existe depois que o jogador escolhe o deus, então o dado guarda o
// marcador e o resolvedor troca pelo nome do catálogo
// (ResolveContext.deityWeapons). Sem devoção, o escopo não casa com arma
// nenhuma — que é o comportamento certo para Lena e Marah ("não há" arma
// preferida). Nimb ("nenhuma e todas") vira escopo sem restrição de nome.
export const DEITY_WEAPON = "@arma-preferida";

// ─── União discriminada de Grant ──────────────────────────────
export type Grant =
  | { type: "attribute"; attr: AttrKey; value: number; bonusType?: string }
  | { type: "skill"; skill: SkillKey }
  | { type: "proficiency"; proficiencyId: string }
  | { type: "sense"; sense: SenseKind; range?: number }
  // kind: "base" (padrão) = deslocamento ABSOLUTO daquele modo — é o valor do
  // personagem naquele modo (raça: Anão 6m, Elfo 12m). Entre vários "base" do
  // mesmo modo vale o MAIOR. "bonus" = soma ao base (Atlético +3m, Mensageiro
  // +3m). Sem esta distinção, um +3m de poder era comparado com o 9m da raça e
  // simplesmente sumia (o maior vencia) — o bug que motivou o campo.
  | { type: "movement"; mode: MovementMode; value: number; kind?: "base" | "bonus"; ignoreLoadPenalty?: boolean; bonusType?: string }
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
  // Grant condicional (Parte B): contribui `grants` SÓ quando `when` é
  // verdadeira para o personagem. `when` é uma CHAVE do vocabulário controlado
  // (ver lib/engine/conditions.ts) ou um PREDICADO escrito à mão — este último
  // é o que permite homebrew declarar uma condição que o app não previu, sem PR.
  // Condições de alvo/ambiente (vs-tipo:*, subterraneo) só existem como chave e
  // viram bônus SITUACIONAL na ficha, não soma fixa.
  | { type: "conditional"; when: string | Predicate; grants: Grant[] }
  // Recursivo de propósito: modela Humano (distribuir atributos), Osteon
  // ("+2 em três atributos exceto CON") e Origem (2 benefícios entre perícias/poderes).
  // swappable (Parte D): uma opção escolhida que case com `match` (ex.: perícia)
  // pode ser trocada por `to` (ex.: um poder geral) — sem inflar a lista de opções.
  // query (Poderes/Origens): quando presente, o resolver busca opções dinamicamente
  // em vez de usar a lista estática `options` (que pode ser [] neste caso).
  // `label` é só apresentação (título do picker) — o resolver não olha pra ele.
  | { type: "choice"; choiceId: string; pick: number; options: Grant[]; swappable?: { match: "skill"; to: Grant }; query?: ChoiceQuery; label?: string }
  // Escolha de item por categoria/atributo (arma simples corpo a corpo, arma
  // exótica...) em vez de string abstrata em grantedItems. filter resolve
  // contra o catálogo em runtime (ver lib/engine/itemChoice.ts); label é só
  // apresentação (o resolver não olha pra ele).
  | { type: "itemChoice"; choiceId: string; filter: ItemFilter; quantity: number; label: string }
  // Açúcar sobre 'choice' para escolha de PERÍCIAS: options é uma lista de nomes
  // de perícia (string[]). O resolver "desugar" para um 'choice' mapeando cada
  // nome para { type: 'skill', skill } — ver case "skillChoice" em engine/grants.ts.
  // Usado por classes (ex.: Caçador "Luta ou Pontaria", Nobre "Diplomacia ou Intimidação").
  | { type: "skillChoice"; choiceId: string; pick: number; options: string[] }
  // Bônus NUMÉRICO de perícia (≠ 'skill', que só TREINA). value escalável.
  // bonusType: mesmo tipo NÃO acumula (vale o maior); ausente/tipos distintos somam.
  // `onlyUntrained` só vale com o coringa ALL_SKILLS: é o bônus "em perícias
  // nas quais você NÃO é treinado" (Herói dos Sete Instrumentos). Sem o
  // marcador, o coringa somaria também nas treinadas — o dobro do prometido.
  | { type: "skillBonus"; skill: SkillKey; value: Scaled; bonusType?: string; onlyUntrained?: boolean }
  // Bônus OPCIONAL de UMA rolagem, pago na hora (Busca Interior: "gaste 1 PM
  // para somar sua Sabedoria em um teste de qualquer perícia").
  //
  // Por que não é `skillBonus` com toggle: um grant ligado vale ENQUANTO
  // estiver ligado. "Em um teste" não é isso — o bônus continuaria valendo até
  // o jogador lembrar de desligar, e o motor estaria mentindo por omissão no
  // meio da sessão. Por isso este grant não entra em `modifiers`: ele não é um
  // modificador da ficha, é uma oferta que a UI de rolagem apresenta e some
  // depois de usada.
  //
  // `skills` restringe onde a oferta aparece: lista de nomes do catálogo, ou o
  // coringa ALL_SKILLS. Nomes explícitos (e não "toda perícia de Carisma") para
  // manter o grant serializável — homebrew e ficha salva precisam sobreviver a
  // JSON.stringify. `porAtributo()` em constants/skills gera a lista.
  | { type: "rollOption"; id: string; label: string; skills: string[] | SkillKey; value: Scaled; pmCost?: number }
  // Sobrescreve o atributo-chave de uma tradição (ou ambas) para o personagem.
  // Emitido por caminho de classe (Arcanista→Bruxo: arcana/Cha) ou raça/poder.
  | { type: "castingAttrOverride"; scope: "arcana" | "divina" | "all"; attr: AttrKey }
  // Bundle de grants: um conjunto atômico de grants que pode ser selecionado
  // como opção de um nó 'choice'. O label é preservado para exibição na UI
  // ("você escolheu: Aggelus"). O engine expande via case "grantBundle".
  | { type: "grantBundle"; label: string; grants: Grant[] }
  // Bônus de ataque/dano por arma. source: valor fixo ou modificador de atributo.
  // weaponNames: nomes EXATOS do catálogo, para bônus de arma ESCOLHIDA (Foco
  // em Arma). Combina com weaponGroup — com os dois, precisa casar os dois.
  // weaponGroup: tag de grupo de arma (ex: "melee", "axes-and-hammers"); ausente = todas.
  | { type: "attackBonus"; source: BonusSource; weaponGroup?: string; weaponNames?: string[] }
  | { type: "damageBonus"; source: BonusSource; weaponGroup?: string; weaponNames?: string[] }
  // DADOS extras de dano (Golpe Divino: "+1d8 na rolagem"), diferente de
  // damageBonus, que soma um valor. Tabela por nivel como unarmedDamage —
  // a faixa de maior `min` alcancada vence.
  | { type: "damageDice"; byLevel: { min: number; dice: string }[]; weaponGroup?: string; weaponNames?: string[] }
  // Troca o DADO dos `damageDice` concedidos por outra habilidade ("ao usar
  // Golpe Divino com a arma preferida da divindade, o dado aumenta para d12").
  // Não soma dados novos e não mexe nos dados de outras fontes: casa por
  // `abilityId`, mantendo a quantidade (3d8 → 3d12). O escopo de arma é o
  // mesmo dos demais grants de arma — e aceita DEITY_WEAPON em weaponNames.
  | { type: "damageDiceUpgrade"; abilityId: string; die: string; weaponGroup?: string; weaponNames?: string[] }
  // Move o dano da arma na tabela de Passos de Dano do livro ("aumenta o
  // dano em um passo"). NAO e o mesmo que damageDice: aquele ADICIONA dados,
  // este TROCA o dado por outro degrau. value e Scaled porque ha poder que
  // escala por quantidade de outros poderes da categoria (Corpo Aberrante).
  | { type: "damageStep"; value: Scaled; weaponGroup?: string; weaponNames?: string[] }
  // ─── Cura ───────────────────────────────────────────────────
  // Somado UMA VEZ ao total curado (Cura Gentil: "soma seu Carisma aos PV
  // restaurados"). `magicalOnly` reflete o "habilidades magicas de cura" do
  // livro — cura mundana (pericia Cura, item) nao recebe.
  | { type: "healBonus"; source: BonusSource; magicalOnly?: boolean }
  // Somado POR DADO rolado (Aura Restauradora: "+1 PV por dado"). Escala com
  // o tamanho da cura, por isso nao cabe em healBonus.
  | { type: "healPerDie"; value: number }
  // Efeito de cura proprio, rolavel (Cura pelas Maos do Paladino). Tabela por
  // nivel como damageDice: a faixa de maior `min` alcancada vence.
  | { type: "healing"; name: string; byLevel: { min: number; dice: string }[]; pmCost?: number }
  // Bônus de margem de ameaça / multiplicador de crítico (ex.: Ataque Preciso,
  // Tradição de Lin-Wu). Coletado em ResolvedGrants.critModifiers — mesmo nível
  // de exibição que attackBonus/damageBonus (sem resolvedor de ataque ainda).
  | { type: "critModifier"; rangeBonus?: number; multiplierBonus?: number; weaponGroup?: string; weaponNames?: string[] }
  // Bônus em testes de uma manobra específica (Derrubar/Desarmar/Quebrar
  // Aprimorado). T20 não tem perícia própria de manobra — usa Luta/Atletismo
  // opostos — por isso não cabe em skillBonus.
  | { type: "maneuverBonus"; maneuver: "derrubar" | "desarmar" | "quebrar" | "agarrar"; value: number }
  // Limite de carga em ESPAÇOS (Mochileiro +5, Costas Largas +5, Carga
  // Escondida +2, Inventário Organizado +Int). Escalável para cobrir o
  // "+ seu modificador de Inteligência" sem um grant novo por poder.
  | { type: "carryCapacity"; value: Scaled }
  // Sobrescreve o dado do ataque desarmado (Estilo Desarmado, Briga do
  // Lutador). Sempre uma tabela por nível — a Briga escala de 1d6 a 2d10 —,
  // mesmo quando tem uma faixa só. Vale a faixa de maior `min` alcançada; entre
  // grants diferentes vence o maior dado (ver weaponBonuses.ts::bestDice).
  | { type: "unarmedDamage"; byLevel: { min: number; dice: string }[] }
  // Arma natural concedida por poder/raça (mordida, patas, chifre). Não é item
  // de catálogo: não se compra nem se equipa, mas rola ataque e dano como arma.
  | { type: "naturalWeapon"; name: string; damage: string; critMargin?: number; critMultiplier?: number }
  // Troca o atributo usado em um cálculo específico (perícia ou PV). scope
  // fecha o conjunto de casos hoje computados pelo pipeline (character.ts);
  // ataque/dano ainda não têm resolvedor de rolagem para trocar (ver docs).
  | { type: "attributeSwap"; scope: { kind: "skill"; skill: SkillKey } | { kind: "pv" }; from: AttrKey; to: AttrKey };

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
  // Rótulo de apresentação — hoje só populado por grants `itemChoice`.
  label?: string;
}
