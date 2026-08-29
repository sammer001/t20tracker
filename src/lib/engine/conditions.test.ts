// ============================================================
// TESTES — Vocabulário controlado de condições (Parte B)
// ============================================================

import { describe, it, expect } from "vitest";
import {
  CONDITIONS,
  evalCondition,
  evalPredicate,
  isSituationalCondition,
  type ConditionContext,
  type Predicate,
} from "./conditions";

const ctx = (over: Partial<ConditionContext> = {}): ConditionContext => ({
  level: 1,
  size: "Médio",
  modifiers: { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 },
  equippedArmorCategory: null,
  hasShield: false,
  proficiencies: new Set(),
  abilities: new Set(),
  montado: false,
  ...over,
});

describe("CONDITIONS — escudo e armadura", () => {
  it("empunhando-escudo / sem-escudo são complementares", () => {
    expect(evalPredicate(CONDITIONS["empunhando-escudo"], ctx({ hasShield: true }))).toBe(true);
    expect(evalPredicate(CONDITIONS["sem-escudo"], ctx({ hasShield: true }))).toBe(false);
    expect(evalPredicate(CONDITIONS["sem-escudo"], ctx({ hasShield: false }))).toBe(true);
  });
  it("categorias de armadura", () => {
    expect(evalPredicate(CONDITIONS["armadura-leve"], ctx({ equippedArmorCategory: "leve" }))).toBe(true);
    expect(evalPredicate(CONDITIONS["armadura-pesada"], ctx({ equippedArmorCategory: "pesada" }))).toBe(true);
    expect(evalPredicate(CONDITIONS["com-armadura"], ctx({ equippedArmorCategory: "leve" }))).toBe(true);
    expect(evalPredicate(CONDITIONS["sem-armadura"], ctx({ equippedArmorCategory: null }))).toBe(true);
  });
  it("tamanho", () => {
    expect(evalPredicate(CONDITIONS["tamanho-pequeno"], ctx({ size: "Pequeno" }))).toBe(true);
    expect(evalPredicate(CONDITIONS["tamanho-grande"], ctx({ size: "Grande" }))).toBe(true);
    expect(evalPredicate(CONDITIONS["tamanho-pequeno"], ctx({ size: "Médio" }))).toBe(false);
  });
  it("proficiências derivadas", () => {
    const c = ctx({ proficiencies: new Set(["martial-weapons", "light-armor"]) });
    expect(evalPredicate(CONDITIONS["proficiente-armas-marciais"], c)).toBe(true);
    expect(evalPredicate(CONDITIONS["proficiente-armadura-leve"], c)).toBe(true);
    expect(evalPredicate(CONDITIONS["proficiente-armadura-pesada"], c)).toBe(false);
  });
});

describe("isSituationalCondition", () => {
  it("reconhece prefixo vs-tipo: e a lista explícita", () => {
    expect(isSituationalCondition("vs-tipo:morto-vivo")).toBe(true);
    expect(isSituationalCondition("subterraneo")).toBe(true);
    expect(isSituationalCondition("flanqueando")).toBe(true);
  });
  it("condições intrínsecas não são situacionais", () => {
    expect(isSituationalCondition("empunhando-escudo")).toBe(false);
  });
});

describe("evalCondition", () => {
  it("avalia intrínsecas pelo registry", () => {
    expect(evalCondition("empunhando-escudo", ctx({ hasShield: true }))).toBe(true);
    expect(evalCondition("empunhando-escudo", ctx({ hasShield: false }))).toBe(false);
  });
  it("condição situacional retorna false (tratada à parte no pipeline)", () => {
    expect(evalCondition("vs-tipo:morto-vivo", ctx())).toBe(false);
    expect(evalCondition("subterraneo", ctx())).toBe(false);
  });
  it("condição desconhecida retorna false (nunca soma fixo)", () => {
    expect(evalCondition("condicao-inexistente", ctx())).toBe(false);
  });
});

// ─── O DSL de predicados ────────────────────────────────────────
describe("evalPredicate", () => {
  const rico = ctx({
    level: 7,
    size: "Pequeno",
    modifiers: { str: 1, dex: 4, con: 2, int: 0, wis: -1, cha: 3 },
    equippedArmorCategory: "leve",
    hasShield: true,
    proficiencies: new Set(["light-armor", "shields"]),
    abilities: new Set(["esquiva", "reflexos-de-combate"]),
  });

  it("equipped conhece escudo e as categorias de armadura", () => {
    expect(evalPredicate({ equipped: "escudo" }, rico)).toBe(true);
    expect(evalPredicate({ equipped: "armadura" }, rico)).toBe(true);
    expect(evalPredicate({ equipped: "armadura-leve" }, rico)).toBe(true);
    expect(evalPredicate({ equipped: "armadura-pesada" }, rico)).toBe(false);
  });

  it("attrAtLeast compara com o modificador final", () => {
    expect(evalPredicate({ attrAtLeast: { attr: "dex", value: 4 } }, rico)).toBe(true);
    expect(evalPredicate({ attrAtLeast: { attr: "dex", value: 5 } }, rico)).toBe(false);
    // Modificador negativo não é caso especial.
    expect(evalPredicate({ attrAtLeast: { attr: "wis", value: -1 } }, rico)).toBe(true);
  });

  it("levelAtLeast, hasAbility, hasProficiency e sizeIs", () => {
    expect(evalPredicate({ levelAtLeast: 7 }, rico)).toBe(true);
    expect(evalPredicate({ levelAtLeast: 8 }, rico)).toBe(false);
    expect(evalPredicate({ hasAbility: "esquiva" }, rico)).toBe(true);
    expect(evalPredicate({ hasAbility: "furia" }, rico)).toBe(false);
    expect(evalPredicate({ hasProficiency: "shields" }, rico)).toBe(true);
    expect(evalPredicate({ sizeIs: "Pequeno" }, rico)).toBe(true);
  });

  it("all/any/not compõem", () => {
    expect(evalPredicate({ all: [{ equipped: "escudo" }, { levelAtLeast: 5 }] }, rico)).toBe(true);
    expect(evalPredicate({ all: [{ equipped: "escudo" }, { levelAtLeast: 9 }] }, rico)).toBe(false);
    expect(evalPredicate({ any: [{ equipped: "armadura-pesada" }, { levelAtLeast: 5 }] }, rico)).toBe(true);
    expect(evalPredicate({ not: { equipped: "armadura-pesada" } }, rico)).toBe(true);
  });

  it("aninha em profundidade", () => {
    const p: Predicate = {
      all: [
        { any: [{ sizeIs: "Pequeno" }, { sizeIs: "Grande" }] },
        { not: { all: [{ equipped: "armadura-pesada" }, { levelAtLeast: 1 }] } },
        { attrAtLeast: { attr: "cha", value: 3 } },
      ],
    };
    expect(evalPredicate(p, rico)).toBe(true);
  });

  it("all vazio é verdadeiro e any vazio é falso — as identidades do E e do OU", () => {
    // Sem isso, um filtro que não sobrou nada viraria um caso especial na
    // chamada em vez de cair naturalmente do operador.
    expect(evalPredicate({ all: [] }, rico)).toBe(true);
    expect(evalPredicate({ any: [] }, rico)).toBe(false);
  });

  it("forma desconhecida é falsa, não explode", () => {
    // Predicado vem de dado, e dado pode estar malformado: a ficha não pode
    // cair, nem conceder o bônus por engano.
    expect(evalPredicate({ inventado: true } as unknown as Predicate, rico)).toBe(false);
    expect(evalPredicate({ equipped: "capacete" }, rico)).toBe(false);
  });
});

describe("o vocabulário virou açúcar sobre o predicado", () => {
  it("evalCondition aceita chave e predicado pelo mesmo caminho", () => {
    const comEscudo = ctx({ hasShield: true });
    expect(evalCondition("empunhando-escudo", comEscudo)).toBe(true);
    expect(evalCondition({ equipped: "escudo" }, comEscudo)).toBe(true);
    expect(evalCondition({ not: { equipped: "escudo" } }, comEscudo)).toBe(false);
  });

  it("todas as condições do vocabulário são predicados serializáveis", () => {
    // É o que garante que homebrew possa copiar qualquer uma como ponto de
    // partida — e que não sobrou nenhuma função escondida no registry.
    for (const [nome, p] of Object.entries(CONDITIONS)) {
      expect(typeof p, nome).toBe("object");
      expect(JSON.parse(JSON.stringify(p)), nome).toEqual(p);
    }
  });

  it("um predicado nunca é situacional: se o motor sabe avaliar, ele soma fixo", () => {
    expect(isSituationalCondition({ equipped: "escudo" })).toBe(false);
    expect(isSituationalCondition("subterraneo")).toBe(true);
  });

  it("chave desconhecida não vira bônus", () => {
    expect(evalCondition("condicao-que-nao-existe", ctx())).toBe(false);
  });
});

// ─── `not` sobre forma desconhecida ─────────────────────────────
describe("negar o que não se entendeu", () => {
  const c = ctx();

  it("`not` de um predicado malformado NÃO concede o bônus", () => {
    // Era o pior sentido para errar: a forma desconhecida avaliava como false,
    // e o `not` a transformava em true — homebrew quebrado virava homebrew
    // poderoso. Agora `not` só nega o que reconhece.
    expect(evalPredicate({ not: {} } as unknown as Predicate, c)).toBe(false);
    expect(evalPredicate({ not: { vibes: "boas" } } as unknown as Predicate, c)).toBe(false);
    expect(evalPredicate({ not: null } as unknown as Predicate, c)).toBe(false);
  });

  it("`not` de predicado válido continua negando", () => {
    expect(evalPredicate({ not: { equipped: "escudo" } }, c)).toBe(true);
    expect(evalPredicate({ not: { equipped: "escudo" } }, ctx({ hasShield: true }))).toBe(false);
  });

  it("`not` aninhado em all/any também não vaza", () => {
    expect(evalPredicate({ all: [{ not: {} }] } as unknown as Predicate, c)).toBe(false);
    expect(evalPredicate({ any: [{ not: {} }] } as unknown as Predicate, c)).toBe(false);
  });
});

describe("montado", () => {
  it("distingue cavalgando de a pé", () => {
    expect(evalCondition("montado", ctx({ montado: true }))).toBe(true);
    expect(evalCondition("montado", ctx({ montado: false }))).toBe(false);
    expect(evalCondition("a-pe", ctx({ montado: false }))).toBe(true);
    expect(evalCondition("a-pe", ctx({ montado: true }))).toBe(false);
  });

  it("é intrínseco, não situacional: o motor sabe avaliá-lo", () => {
    expect(isSituationalCondition("montado")).toBe(false);
  });
});
