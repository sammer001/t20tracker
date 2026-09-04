// ============================================================
// VALIDAÇÃO DE GRANT — a fronteira entre dado e motor
// ============================================================
//
// O motor não lança com dado malformado (ver robustez.test.ts), mas "não
// lançar" é o mínimo: ele ignora em silêncio, e o criador de conteúdo fica sem
// saber por que o poder dele não faz nada. Este arquivo é a outra metade —
// aqui o dado é examinado e o erro tem nome, caminho e mensagem.
//
// A divisão de trabalho:
//   • O motor NUNCA lança. Ignora o que não entende e segue.
//   • O validador NUNCA é ignorado. Roda na fronteira — ao carregar homebrew,
//     ao salvar no editor, ao importar um arquivo — e diz o que está errado.
//
// Por que zod e não uma checagem à mão: o schema é o único jeito de a mensagem
// de erro apontar o CAMINHO ("grants[2].byLevel[0].min: esperado número") sem
// escrever isso à mão em 37 variantes.
//
// A exaustividade é garantida pelo tipo, não pela disciplina: `SCHEMA_POR_TIPO`
// é um `Record<Grant["type"], …>`, então uma variante nova de Grant sem schema
// não compila — a mesma amarra que o registry de handlers usa.

import { z } from "zod";
import { ALL_SKILLS } from "../../types/grants";
import type { Grant, GrantType } from "../../types/grants";
import { SIZE_MODIFIER, type Size } from "../constants/sizes";

// ─── Peças compartilhadas ───────────────────────────────────────

const attr = z.enum(["str", "dex", "con", "int", "wis", "cha"]);
const naoVazia = z.string().min(1, "não pode ser vazio");

// Número que faz sentido numa ficha: nada de NaN, Infinity ou 10^9. O limite
// não é regra de jogo — é sanidade, para que um valor absurdo seja recusado na
// fronteira em vez de virar "Defesa Infinity" na tela.
const numeroDeFicha = z
  .number()
  .finite("precisa ser um número finito")
  .min(-1000)
  .max(1000);

const faixaPorNivel = z.object({
  min: z.number().int().min(0).max(30),
  value: numeroDeFicha,
});
const faixaDeDado = z.object({
  min: z.number().int().min(0).max(30),
  dice: naoVazia,
});

// Scaled: número, ou uma das cinco formas de escalar.
//
// A mensagem é custom porque o padrão do zod para união é "Invalid input", que
// não diz ao autor o que ELE PODE escrever ali — e essa é a única informação
// útil quando o campo aceita seis formas diferentes.
const ESCALAS = 'número, { base, porNivel, porPatamar }, { attr }, { attrCappedByLevel }, { byLevel } ou { porOutroPoderDaCategoria }';
const scaled: z.ZodType<unknown> = z.union([
  numeroDeFicha,
  z.object({
    base: numeroDeFicha.optional(),
    porNivel: numeroDeFicha.optional(),
    porPatamar: numeroDeFicha.optional(),
  }).strict(),
  z.object({ attr }).strict(),
  z.object({ attrCappedByLevel: attr }).strict(),
  z.object({ byLevel: z.array(faixaPorNivel).min(1) }).strict(),
  z.object({
    porOutroPoderDaCategoria: z.object({
      category: naoVazia,
      per: z.number().int().positive(),
      value: numeroDeFicha,
      base: numeroDeFicha.optional(),
    }),
  }).strict(),
], { errorMap: () => ({ message: `valor de escala inválido — esperava ${ESCALAS}` }) });

// Predicate: recursivo, com teto de profundidade no avaliador (conditions.ts).
// `sizeIs` valida contra os tamanhos que existem: aceitar "Enorme" e depois
// nunca casar é exatamente o no-op silencioso que este arquivo evita. A lista
// sai de SIZE_MODIFIER para não haver duas verdades sobre quais tamanhos há.
const TAMANHOS = Object.keys(SIZE_MODIFIER) as [Size, ...Size[]];

const FORMAS_DE_PREDICADO =
  "{ all }, { any }, { not }, { equipped }, { attrAtLeast }, { levelAtLeast }, { hasAbility }, { hasProficiency }, { sizeIs } ou { mounted }";
const predicado: z.ZodType<unknown> = z.lazy(() =>
  z.union([
    z.object({ all: z.array(predicado) }).strict(),
    z.object({ any: z.array(predicado) }).strict(),
    z.object({ not: predicado }).strict(),
    z.object({ equipped: z.enum(["escudo", "armadura", "armadura-leve", "armadura-pesada"]) }).strict(),
    z.object({ attrAtLeast: z.object({ attr, value: numeroDeFicha }) }).strict(),
    z.object({ levelAtLeast: z.number().int().min(1).max(30) }).strict(),
    z.object({ hasAbility: naoVazia }).strict(),
    z.object({ hasProficiency: naoVazia }).strict(),
    z.object({ sizeIs: z.enum(TAMANHOS) }).strict(),
    z.object({ mounted: z.boolean() }).strict(),
  ], { errorMap: () => ({ message: `predicado inválido — esperava ${FORMAS_DE_PREDICADO}` }) })
);

const fonteDeBonus = z.union([
  z.object({ flat: numeroDeFicha }).strict(),
  z.object({ attr }).strict(),
]);

const escopoDeArma = {
  weaponGroup: naoVazia.optional(),
  weaponNames: z.array(naoVazia).optional(),
};

// `grant` é recursivo (choice, conditional, grantBundle contêm grants).
const grant: z.ZodType<unknown> = z.lazy(() => uniaoDeGrant);

// ─── Uma entrada por variante ───────────────────────────────────
//
// O Record obriga a chave: variante nova de Grant sem schema não compila.
const SCHEMA_POR_TIPO: Record<GrantType, z.ZodTypeAny> = {
  attribute: z.object({ attr, value: numeroDeFicha, bonusType: naoVazia.optional() }),
  skill: z.object({ skill: naoVazia }),
  proficiency: z.object({ proficiencyId: naoVazia }),
  sense: z.object({ sense: z.enum(["lowlight", "darkvision"]), range: numeroDeFicha.optional() }),
  movement: z.object({
    mode: z.enum(["walk", "fly", "swim", "climb"]),
    value: numeroDeFicha,
    kind: z.enum(["base", "bonus"]).optional(),
    ignoreLoadPenalty: z.boolean().optional(),
    bonusType: naoVazia.optional(),
  }),
  pv: z.object({ base: numeroDeFicha.optional(), perLevel: numeroDeFicha.optional(), value: scaled.optional() }),
  pm: z.object({
    base: numeroDeFicha.optional(),
    perLevel: numeroDeFicha.optional(),
    perPatamar: numeroDeFicha.optional(),
    value: scaled.optional(),
  }),
  resistance: z.object({ damageType: naoVazia, value: scaled }),
  defense: z.object({ value: scaled, bonusType: naoVazia.optional() }),
  ability: z.object({ abilityId: naoVazia }),
  item: z.object({ itemId: naoVazia, qty: z.number().int().positive().max(999).optional() }),
  spell: z.object({
    spellId: naoVazia.optional(),
    bonusKnown: numeroDeFicha.optional(),
    divine: z.boolean().optional(),
    castingAttr: attr.optional(),
  }),
  spellAccess: z.object({
    traditions: z.array(z.enum(["arcana", "divina"])).min(1),
    schools: z.array(naoVazia).optional(),
  }),
  pmCostReduction: z.object({ scope: naoVazia, value: numeroDeFicha }),
  weaponCategory: z.object({
    weapons: z.array(naoVazia).min(1),
    treatAs: z.enum(["simples", "marcial"]),
  }),
  attributeChoice: z.object({
    choiceId: naoVazia,
    value: numeroDeFicha,
    count: z.number().int().positive().max(6),
    exclude: z.array(attr).optional(),
  }),
  conditional: z.object({
    when: z.union([naoVazia, predicado], {
      errorMap: () => ({
        message: `condição inválida — esperava a chave de uma condição conhecida ou um predicado (${FORMAS_DE_PREDICADO})`,
      }),
    }),
    grants: z.array(grant),
  }),
  choice: z.object({
    choiceId: naoVazia,
    pick: z.number().int().positive().max(20),
    options: z.array(grant),
    swappable: z.object({ match: z.literal("skill"), to: grant }).optional(),
    query: z.record(z.unknown()).optional(),
    label: z.string().optional(),
  }),
  itemChoice: z.object({
    choiceId: naoVazia,
    filter: z.record(z.unknown()),
    quantity: z.number().int().positive().max(20),
    label: z.string(),
  }),
  skillChoice: z.object({
    choiceId: naoVazia,
    pick: z.number().int().positive().max(20),
    options: z.array(naoVazia).min(1),
  }),
  skillBonus: z.object({
    skill: naoVazia,
    value: scaled,
    bonusType: naoVazia.optional(),
    onlyUntrained: z.boolean().optional(),
  }),
  // `skills` aceita a lista de nomes OU o coringa ALL_SKILLS ("*"). Lista vazia
  // é rejeitada: uma oferta que não vale em perícia nenhuma é um no-op
  // silencioso — exatamente o que este validador existe para pegar.
  rollOption: z.object({
    id: naoVazia,
    label: naoVazia,
    skills: z.union([z.array(naoVazia).min(1), z.literal(ALL_SKILLS)]),
    value: scaled,
    pmCost: z.number().int().nonnegative().optional(),
  }),
  castingAttrOverride: z.object({ scope: z.enum(["arcana", "divina", "all"]), attr }),
  grantBundle: z.object({ label: z.string(), grants: z.array(grant) }),
  attackBonus: z.object({ source: fonteDeBonus, ...escopoDeArma }),
  damageBonus: z.object({ source: fonteDeBonus, ...escopoDeArma }),
  damageDice: z.object({ byLevel: z.array(faixaDeDado).min(1), ...escopoDeArma }),
  damageDiceUpgrade: z.object({ abilityId: naoVazia, die: naoVazia, ...escopoDeArma }),
  damageStep: z.object({ value: scaled, ...escopoDeArma }),
  healBonus: z.object({ source: fonteDeBonus, magicalOnly: z.boolean().optional() }),
  healPerDie: z.object({ value: numeroDeFicha }),
  healing: z.object({
    name: naoVazia,
    byLevel: z.array(faixaDeDado).min(1),
    pmCost: numeroDeFicha.optional(),
  }),
  critModifier: z.object({
    rangeBonus: numeroDeFicha.optional(),
    multiplierBonus: numeroDeFicha.optional(),
    ...escopoDeArma,
  }),
  maneuverBonus: z.object({
    maneuver: z.enum(["derrubar", "desarmar", "quebrar", "agarrar"]),
    value: numeroDeFicha,
  }),
  carryCapacity: z.object({ value: scaled }),
  unarmedDamage: z.object({ byLevel: z.array(faixaDeDado).min(1) }),
  naturalWeapon: z.object({
    name: naoVazia,
    damage: naoVazia,
    critMargin: numeroDeFicha.optional(),
    critMultiplier: numeroDeFicha.optional(),
  }),
  attributeSwap: z.object({
    scope: z.union([
      z.object({ kind: z.literal("skill"), skill: naoVazia }).strict(),
      z.object({ kind: z.literal("pv") }).strict(),
    ]),
    from: attr,
    to: attr,
  }),
};

/** A união discriminada completa, montada da tabela acima. */
export const GrantSchema: z.ZodTypeAny = z.discriminatedUnion(
  "type",
  Object.entries(SCHEMA_POR_TIPO).map(([tipo, corpo]) =>
    (corpo as z.AnyZodObject).extend({ type: z.literal(tipo) })
  ) as unknown as [z.ZodDiscriminatedUnionOption<"type">, ...z.ZodDiscriminatedUnionOption<"type">[]]
);

const uniaoDeGrant = GrantSchema;

export const GrantListSchema = z.array(GrantSchema);

// ─── A fronteira ────────────────────────────────────────────────

export interface ProblemaNoGrant {
  /** Índice na lista original — é assim que o editor destaca a linha certa. */
  indice: number;
  /** Caminho dentro do grant, ex.: "byLevel.0.min". Vazio = o grant inteiro. */
  caminho: string;
  mensagem: string;
}

export interface ResultadoDaValidacao {
  /** Só os grants que passaram. O motor pode consumir esta lista sem medo. */
  validos: Grant[];
  problemas: ProblemaNoGrant[];
}

/**
 * Separa o joio do trigo numa lista vinda de fora.
 *
 * Não lança e não descarta a lista inteira por causa de um item: um poder de
 * homebrew com três efeitos, um deles errado, entrega os dois que funcionam e
 * relata o terceiro. É o comportamento que um editor precisa para mostrar
 * "isto aqui está quebrado" sem impedir o autor de continuar.
 */
export function validarGrants(entrada: unknown): ResultadoDaValidacao {
  const problemas: ProblemaNoGrant[] = [];
  if (!Array.isArray(entrada)) {
    return { validos: [], problemas: [{ indice: -1, caminho: "", mensagem: "esperava uma lista de grants" }] };
  }
  const validos: Grant[] = [];
  entrada.forEach((cru, indice) => {
    const r = GrantSchema.safeParse(cru);
    if (r.success) {
      validos.push(r.data as Grant);
      return;
    }
    for (const issue of r.error.issues) {
      problemas.push({
        indice,
        caminho: issue.path.join("."),
        mensagem: issue.message,
      });
    }
  });
  return { validos, problemas };
}

/** Um grant só. Conveniência para o editor validar campo a campo. */
export function validarGrant(entrada: unknown): ResultadoDaValidacao {
  return validarGrants([entrada]);
}

/** Mensagem legível de um problema — para log e para a UI. */
export function descreverProblema(p: ProblemaNoGrant): string {
  const onde = p.indice < 0 ? "" : `grants[${p.indice}]`;
  const campo = p.caminho ? `${onde}.${p.caminho}` : onde;
  return campo ? `${campo}: ${p.mensagem}` : p.mensagem;
}
