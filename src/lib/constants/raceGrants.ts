// ============================================================
// TORMENTA20 — Fonte canônica de Grants de Raça
// ============================================================
//
// RACE_GRANTS: grants explícitos para as 17 raças do livro básico. Cada
// entrada = modificadores de atributo (diretos ou attributeChoice) + os
// grants "estruturais" que não têm ability (sentidos/movimento fora de uma
// habilidade nomeada) + `{type:"ability", abilityId}` para cada habilidade
// racial nomeada — o CONTEÚDO mecânico de cada habilidade vive em
// `lib/data/abilities.ts` (ABILITY_DEFS), expandido recursivamente pelo
// motor (character.ts já mescla ABILITY_DEFS no abilityDefs de todo resolve).
//
// resolveRaceGrants: ponto de entrada único para character.ts —
//   usa RACE_GRANTS primeiro; cai para derivação genérica (DB Race)
//   para raças ainda não migradas (nenhuma, hoje — as 17 estão aqui).
//
// Suraggel virou DUAS linhas no seed ("Suraggel Aggelus" / "Suraggel
// Sulfure" — ver docs/racas-gaps-engine.md P0#13/#14), já que o schema
// `Race` do banco não modela uma escolha de linhagem dentro de uma raça.

import type { Grant, AttrKey } from "../../types/grants";
import type { Race } from "../../types/index";
import { classSlug } from "./classAbilities";

const ALL_ATTRS: AttrKey[] = ["str", "dex", "con", "int", "wis", "cha"];

function ability(abilityId: string): Grant {
  return { type: "ability", abilityId };
}

// ─── Humano ─────────────────────────────────────────────────
export const HUMANO_GRANTS: Grant[] = [
  // "+1 em três atributos diferentes, à sua escolha" — sem exclusão.
  { type: "attributeChoice", choiceId: "race:humano:boost", value: 1, count: 3 },
  ability("versatil"),
];

// ─── Anão ───────────────────────────────────────────────────
export const ANAO_GRANTS: Grant[] = [
  { type: "attribute", attr: "con", value: 2 },
  { type: "attribute", attr: "wis", value: 1 },
  { type: "attribute", attr: "dex", value: -1 },
  // Conhecimento das Rochas: visão no escuro (sempre) + testes no subterrâneo
  // (situacional — sem AbilityDef própria no catálogo, grant direto aqui).
  { type: "sense", sense: "darkvision", range: 18 },
  {
    type: "conditional",
    when: "subterraneo",
    grants: [
      { type: "skillBonus", skill: "Percepção", value: 2 },
      { type: "skillBonus", skill: "Sobrevivência", value: 2 },
    ],
  },
  ability("devagar-sempre"),
  ability("duro-como-pedra"),
  ability("tradicao-heredrimm"),
];

// ─── Dahllan ────────────────────────────────────────────────
export const DAHLLAN_GRANTS: Grant[] = [
  { type: "attribute", attr: "wis", value: 2 },
  { type: "attribute", attr: "dex", value: 1 },
  { type: "attribute", attr: "int", value: -1 },
  ability("amiga-das-plantas"),
  ability("armadura-alihanna"),
  ability("empatia-selvagem"),
];

// ─── Elfo ───────────────────────────────────────────────────
export const ELFO_GRANTS: Grant[] = [
  { type: "attribute", attr: "int", value: 2 },
  { type: "attribute", attr: "dex", value: 1 },
  { type: "attribute", attr: "con", value: -1 },
  ability("graca-glorienn"),
  ability("sangue-magico"),
  ability("sentidos-elficos"),
];

// ─── Goblin ─────────────────────────────────────────────────
export const GOBLIN_GRANTS: Grant[] = [
  { type: "attribute", attr: "dex", value: 2 },
  { type: "attribute", attr: "int", value: 1 },
  { type: "attribute", attr: "cha", value: -1 },
  // Espelunqueiro concede darkvision + deslocamento de escalada 9m (igual ao
  // terrestre, ver Peste Esguia). MovementMode ganhou "climb" nesta sessão.
  { type: "movement", mode: "climb", value: 9 },
  ability("engenhoso"),
  ability("espelunqueiro"),
  ability("peste-esguia"),
  ability("rato-ruas"),
];

// ─── Lefou ──────────────────────────────────────────────────
export const LEFOU_GRANTS: Grant[] = [
  // "+1 em três atributos diferentes (exceto Carisma), Carisma –1."
  { type: "attributeChoice", choiceId: "race:lefou:boost", value: 1, count: 3, exclude: ["cha"] },
  { type: "attribute", attr: "cha", value: -1 },
  ability("cria-tormenta"),
  ability("deformidade"),
];

// ─── Minotauro ──────────────────────────────────────────────
export const MINOTAURO_GRANTS: Grant[] = [
  // Chifrada: o ataque extra por 1 PM continua sem grant type (é ação ativa).
  { type: "naturalWeapon", name: "Chifres", damage: "1d6 perf", critMultiplier: 2 },
  { type: "attribute", attr: "str", value: 2 },
  { type: "attribute", attr: "con", value: 1 },
  { type: "attribute", attr: "wis", value: -1 },
  ability("chifres"),
  ability("couro-rigido"),
  ability("faro"),
  ability("medo-altura"),
];

// ─── Qareen ─────────────────────────────────────────────────
export const QAREEN_GRANTS: Grant[] = [
  { type: "attribute", attr: "cha", value: 2 },
  { type: "attribute", attr: "int", value: 1 },
  { type: "attribute", attr: "wis", value: -1 },
  ability("desejos"),
  ability("resistencia-elemental"),
  ability("tatuagem-mistica"),
];

// ─── Golem ──────────────────────────────────────────────────
export const GOLEM_GRANTS: Grant[] = [
  { type: "attribute", attr: "str", value: 2 },
  { type: "attribute", attr: "con", value: 1 },
  { type: "attribute", attr: "cha", value: -1 },
  ability("chassi"),
  ability("criatura-artificial"),
  ability("proposito-criacao"),
  ability("fonte-elemental"),
];

// ─── Hynne ──────────────────────────────────────────────────
export const HYNNE_GRANTS: Grant[] = [
  { type: "attribute", attr: "dex", value: 2 },
  { type: "attribute", attr: "cha", value: 1 },
  { type: "attribute", attr: "str", value: -1 },
  ability("arremessador"),
  ability("pequeno-rechonchudo"),
  ability("sorte-salvadora"),
];

// ─── Kliren ─────────────────────────────────────────────────
export const KLIREN_GRANTS: Grant[] = [
  { type: "attribute", attr: "int", value: 2 },
  { type: "attribute", attr: "cha", value: 1 },
  { type: "attribute", attr: "str", value: -1 },
  ability("hibrido"),
  ability("engenhosidade"),
  ability("ossos-frageis"),
  ability("vanguardista"),
];

// ─── Medusa ─────────────────────────────────────────────────
export const MEDUSA_GRANTS: Grant[] = [
  { type: "attribute", attr: "dex", value: 2 },
  { type: "attribute", attr: "cha", value: 1 },
  ability("cria-megalokk"),
  ability("natureza-venenosa"),
  ability("olhar-atordoante"),
];

// ─── Osteon ─────────────────────────────────────────────────
export const OSTEON_GRANTS: Grant[] = [
  // "+1 em três atributos diferentes (exceto Constituição), Constituição –1."
  { type: "attributeChoice", choiceId: "race:osteon:boost", value: 1, count: 3, exclude: ["con"] },
  { type: "attribute", attr: "con", value: -1 },
  ability("armadura-ossea"),
  ability("memoria-postuma"),
  ability("natureza-esqueletica"),
  ability("preco-nao-vida"),
];

// ─── Sereia/Tritão ──────────────────────────────────────────
export const SEREIA_TRITAO_GRANTS: Grant[] = [
  // "+1 em três atributos diferentes" — sem exclusão.
  { type: "attributeChoice", choiceId: "race:sereia-tritao:boost", value: 1, count: 3 },
  ability("cancao-dos-mares"),
  ability("mestre-tridente"),
  ability("transformacao-anfibia"),
];

// ─── Sílfide ────────────────────────────────────────────────
export const SILFIDE_GRANTS: Grant[] = [
  { type: "attribute", attr: "cha", value: 2 },
  { type: "attribute", attr: "dex", value: 1 },
  { type: "attribute", attr: "str", value: -2 },
  ability("asas-borboleta"),
  ability("espirito-natureza"),
  ability("magia-fadas"),
];

// ─── Suraggel (Aggelus / Sulfure) ───────────────────────────
// Herança Divina (visão no escuro) é comum às duas linhagens. A linhagem
// (Aggelus celestial / Sulfure abissal) NÃO é mais uma escolha em tempo de
// jogo — o schema `Race` do banco é flat (não modela variantes por linha),
// então cada linhagem virou sua PRÓPRIA linha em prisma/seed.ts ("Suraggel
// Aggelus" / "Suraggel Sulfure"), escolhida como qualquer outra raça na
// criação. Ver docs/racas-gaps-engine.md P0#13/#14.
export const SURAGGEL_AGGELUS_GRANTS: Grant[] = [
  ability("heranca-divina"),
  { type: "attribute", attr: "wis", value: 2 },
  { type: "attribute", attr: "cha", value: 1 },
  ability("luz-sagrada:aggelus"),
];

export const SURAGGEL_SULFURE_GRANTS: Grant[] = [
  ability("heranca-divina"),
  { type: "attribute", attr: "dex", value: 2 },
  { type: "attribute", attr: "int", value: 1 },
  ability("sombras-profanas:sulfure"),
];

// ─── Trog ───────────────────────────────────────────────────
export const TROG_GRANTS: Grant[] = [
  // Mordida: idem — o ataque extra por 1 PM é ação ativa, sem grant type.
  { type: "naturalWeapon", name: "Mordida", damage: "1d6 perf", critMultiplier: 2 },
  { type: "attribute", attr: "con", value: 2 },
  { type: "attribute", attr: "str", value: 1 },
  { type: "attribute", attr: "int", value: -1 },
  ability("mau-cheiro"),
  ability("mordida"),
  ability("reptiliano"),
  ability("sangue-frio"),
];

// ─── Duende (Heróis de Arton) ─────────────────────────────────
// Raça altamente modular: o livro pede escolhas de Natureza (Passo 1),
// Tamanho (Passo 2), Dons (Passo 3) e Presentes (Passo 4) na criação, além
// das Limitações fixas (Passo 5). Tamanho variável NÃO é modelável pelo
// campo único `Race.size` do schema atual — ver docs/superpowers/plans/
// herois-arton-races-draft.md, Known gaps #6.
export const DUENDE_GRANTS: Grant[] = [
  { type: "choice", choiceId: "race:duende:natureza", pick: 1, options: [
    { type: "grantBundle", label: "Animal", grants: [
      { type: "attributeChoice", choiceId: "race:duende:natureza:animal", value: 1, count: 1 },
    ] },
    { type: "grantBundle", label: "Vegetal", grants: [
      ability("natureza-vegetal"),
      ability("florescer-ferico"),
    ] },
    { type: "grantBundle", label: "Mineral", grants: [
      ability("corpo-mineral"),
    ] },
  ] },
  { type: "choice", choiceId: "race:duende:tamanho", pick: 1, options: [
    { type: "grantBundle", label: "Minúsculo", grants: [
      { type: "movement", mode: "walk", value: 6 },
      { type: "attribute", attr: "str", value: -1 },
    ] },
    { type: "grantBundle", label: "Pequeno", grants: [
      { type: "movement", mode: "walk", value: 6 },
    ] },
    { type: "grantBundle", label: "Médio", grants: [
      { type: "movement", mode: "walk", value: 9 },
    ] },
    { type: "grantBundle", label: "Grande", grants: [
      { type: "movement", mode: "walk", value: 9 },
      { type: "attribute", attr: "dex", value: -1 },
    ] },
  ] },
  { type: "attributeChoice", choiceId: "race:duende:dons", value: 1, count: 2 },
  { type: "choice", choiceId: "race:duende:presentes", pick: 3, options: [
    ability("afinidade-elemental"),
    ability("encantar-objetos"),
    ability("enfeiticar-fada"),
    ability("invisibilidade-fada"),
    ability("lingua-da-natureza"),
    ability("maldicao-duende"),
    ability("mais-la-do-que-aqui"),
    ability("metamorfose-animal-duende"),
    ability("sonhos-profeticos"),
    ability("velocidade-do-pensamento"),
    ability("visao-ferica"),
    ability("voo-fadico"),
  ] },
  ability("aversao-a-ferro"),
  ability("aversao-a-sinos"),
  ability("tabu-duende"),
];

// ─── Eiradaan (Heróis de Arton) ────────────────────────────────
export const EIRADAAN_GRANTS: Grant[] = [
  { type: "attribute", attr: "wis", value: 2 },
  { type: "attribute", attr: "cha", value: 1 },
  { type: "attribute", attr: "str", value: -1 },
  ability("essencia-ferica"),
  ability("magia-instintiva"),
  ability("sentidos-misticos"),
  ability("cancao-da-melancolia"),
];

// ─── Galokk (Heróis de Arton) ──────────────────────────────────
export const GALOKK_GRANTS: Grant[] = [
  { type: "attribute", attr: "str", value: 1 },
  { type: "attribute", attr: "con", value: 1 },
  { type: "attribute", attr: "cha", value: -1 },
  { type: "attributeChoice", choiceId: "race:galokk:boost", value: 1, count: 1 },
  ability("forca-dos-titas"),
  ability("meio-gigante"),
  ability("infancia-entre-os-pequenos"),
];

// ─── Meio-Elfo (Heróis de Arton) ───────────────────────────────
export const MEIO_ELFO_GRANTS: Grant[] = [
  { type: "attribute", attr: "int", value: 1 },
  { type: "attributeChoice", choiceId: "race:meio-elfo:boost", value: 1, count: 2, exclude: ["con"] },
  ability("ambicao-herdada"),
  ability("entre-dois-mundos"),
  ability("sangue-elfico"),
];

// ─── Sátiro (Heróis de Arton) ──────────────────────────────────
export const SATIRO_GRANTS: Grant[] = [
  { type: "attribute", attr: "cha", value: 2 },
  { type: "attribute", attr: "dex", value: 1 },
  { type: "attribute", attr: "wis", value: -1 },
  ability("festeiro-ferico"),
  ability("instrumentista-magico"),
  // Arma natural direto no grant da raça — mesmo padrão do Trog (Mordida)
  // logo acima. O ataque extra por 1 PM (ver descrição de "marrada" em
  // abilities.ts) segue sem grant type, como a Mordida do Trog.
  { type: "naturalWeapon", name: "Marrada", damage: "1d6 cont", critMultiplier: 2 },
  ability("marrada"),
  ability("pernas-caprinas"),
];

// Registro por slug. classSlug() só normaliza acento/caixa — preserva
// espaços/barras, então a chave precisa bater com classSlug(race.name) do
// banco (ex.: "Sereia/Tritão" → "sereia/tritão" sem acento).
export const RACE_GRANTS: Record<string, Grant[]> = {
  humano: HUMANO_GRANTS,
  anao: ANAO_GRANTS,
  dahllan: DAHLLAN_GRANTS,
  elfo: ELFO_GRANTS,
  goblin: GOBLIN_GRANTS,
  lefou: LEFOU_GRANTS,
  minotauro: MINOTAURO_GRANTS,
  qareen: QAREEN_GRANTS,
  golem: GOLEM_GRANTS,
  hynne: HYNNE_GRANTS,
  kliren: KLIREN_GRANTS,
  medusa: MEDUSA_GRANTS,
  osteon: OSTEON_GRANTS,
  "sereia/tritao": SEREIA_TRITAO_GRANTS,
  silfide: SILFIDE_GRANTS,
  "suraggel aggelus": SURAGGEL_AGGELUS_GRANTS,
  "suraggel sulfure": SURAGGEL_SULFURE_GRANTS,
  trog: TROG_GRANTS,
  // ── Heróis de Arton ──
  duende: DUENDE_GRANTS,
  eiradaan: EIRADAAN_GRANTS,
  galokk: GALOKK_GRANTS,
  "meio-elfo": MEIO_ELFO_GRANTS,
  satiro: SATIRO_GRANTS,
};

// Exportado para getRaceGrants legado (usado em RaceSelection.tsx).
export function getRaceGrants(raceName: string | undefined): Grant[] | undefined {
  if (!raceName) return undefined;
  return RACE_GRANTS[classSlug(raceName)];
}

// ─── Derivação genérica (fallback para raças fora das 17 do livro) ───
// Converte os campos numéricos do tipo Race (DB) em Grant[]. Só é usada
// para homebrew/raças de suplemento futuras — as 17 do básico sempre
// resolvem via RACE_GRANTS acima.
function deriveRaceGrants(race: Race): Grant[] {
  const grants: Grant[] = [];

  const fixed: Record<AttrKey, number> = {
    str: race.strBonus, dex: race.dexBonus, con: race.conBonus,
    int: race.intBonus, wis: race.wisBonus, cha: race.chaBonus,
  };
  for (const attr of ALL_ATTRS) {
    if (fixed[attr] !== 0) grants.push({ type: "attribute", attr, value: fixed[attr] });
  }

  if (race.flexibleAttrCount > 0) {
    const options: Grant[] = ALL_ATTRS
      .filter((a) => !race.restrictedAttrs.includes(a))
      .map((attr) => ({ type: "attribute", attr, value: 1 }));
    grants.push({
      type: "choice",
      choiceId: `race:${race.id}:flex`,
      pick: race.flexibleAttrCount,
      options,
    });
  }

  for (const ab of race.specialAbilities ?? []) {
    grants.push({ type: "ability", abilityId: ab.name });
  }

  return grants;
}

// ─── Ponto de entrada único para engine/character.ts ──────────
// Tenta RACE_GRANTS (migrado); cai para derivação genérica do DB.
export function resolveRaceGrants(race: Race): Grant[] {
  return RACE_GRANTS[classSlug(race.name)] ?? deriveRaceGrants(race);
}
