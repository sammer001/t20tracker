// ============================================================
// TESTES — Combinadores (a estratégia de fusão como dado)
// ============================================================
//
// `emptyResolved` e `mergeResolved` são DERIVADOS destes combinadores, então um
// combinador que não seja um monoide de verdade corrompe todo o motor de uma
// vez. As leis abaixo (neutro, associatividade) são verificadas por propriedade
// porque é barato e porque um exemplo escolhido a dedo não distingue "soma" de
// "soma que erra em zero".
//
// O contrato de `clone` tem seção própria: é ele que garante que fundir raça +
// classe não devolva o container da raça. Sem isso a memoização por fonte —
// razão de existir do merge — vira corrupção silenciosa na primeira escrita.

import { describe, it, expect } from "vitest";
import { test, fc } from "@fast-check/vitest";
import {
  byKey,
  combineAll,
  combineInto,
  concat,
  last,
  max,
  or,
  struct,
  sum,
  unionSet,
  zeroOf,
  type Combiner,
  type Shape,
} from "./combiners";
import { emptyResolved, RESOLVED_SHAPE } from "./grants";

// Verifica as leis de monoide de um combinador contra um gerador de valores.
function leisDeMonoide<T>(nome: string, c: Combiner<T>, arb: fc.Arbitrary<T>) {
  describe(`${nome} é um monoide`, () => {
    test.prop([arb])("neutro à esquerda e à direita", (x) => {
      expect(c.merge(c.empty(), x)).toEqual(x);
      expect(c.merge(x, c.empty())).toEqual(x);
    });
    test.prop([arb, arb, arb])("associatividade", (a, b, d) => {
      expect(c.merge(c.merge(a, b), d)).toEqual(c.merge(a, c.merge(b, d)));
    });
  });
}

const nat = fc.integer({ min: 0, max: 50 });
const inteiro = fc.integer({ min: -20, max: 50 });

leisDeMonoide("sum", sum, inteiro);
leisDeMonoide("or", or, fc.boolean());
// `max` só é monoide no domínio fechado embaixo em que é usado (deslocamento
// em metros, ≥ 0) — é exatamente o que o comentário do combinador declara.
leisDeMonoide("max", max, nat);
leisDeMonoide("concat", concat<number>(), fc.array(inteiro, { maxLength: 5 }));
leisDeMonoide(
  "unionSet",
  unionSet<string>(),
  fc.array(fc.constantFrom("a", "b", "c"), { maxLength: 4 }).map((xs) => new Set(xs))
);
leisDeMonoide(
  "byKey(sum)",
  byKey<Record<string, number>>(sum),
  fc.dictionary(fc.constantFrom("x", "y", "z"), inteiro, { maxKeys: 3 })
);
leisDeMonoide(
  "struct",
  struct<{ value: number; bonus: number; ignoreLoadPenalty: boolean }>({
    value: max,
    bonus: sum,
    ignoreLoadPenalty: or,
  }),
  fc.record({ value: nat, bonus: inteiro, ignoreLoadPenalty: fc.boolean() })
);

describe("semântica de cada combinador", () => {
  it("sum acumula e or basta uma fonte ligar", () => {
    expect(sum.merge(2, 3)).toBe(5);
    expect(or.merge(false, true)).toBe(true);
    expect(or.merge(false, false)).toBe(false);
  });

  it("max vale o maior e parte de 0 (não de -Infinity)", () => {
    expect(max.merge(6, 12)).toBe(12);
    // Um modo que só recebeu bônus tem base 0 — o motor sempre partiu daí, e
    // -Infinity vazaria para o deslocamento exibido na ficha.
    expect(max.empty()).toBe(0);
  });

  it("last deixa a última fonte vencer", () => {
    expect(last<string>().merge("wis", "cha")).toBe("cha");
  });

  it("last recusa ser usado fora de byKey em vez de inventar um neutro", () => {
    // Sem esta guarda, um `last` no topo do SHAPE devolveria `undefined`
    // disfarçado do tipo do campo — e o erro só apareceria na ficha.
    expect(() => last<string>().empty()).toThrow(/neutro/);
  });

  it("concat preserva a ordem das fontes", () => {
    expect(concat<number>().merge([1, 2], [3])).toEqual([1, 2, 3]);
  });

  it("unionSet une sem duplicar", () => {
    const u = unionSet<string>().merge(new Set(["Luta"]), new Set(["Luta", "Pontaria"]));
    expect([...u].sort()).toEqual(["Luta", "Pontaria"]);
  });

  it("byKey une chaves e funde só as que colidem", () => {
    const c = byKey<Record<string, number>>(sum);
    expect(c.merge({ fogo: 5 }, { fogo: 3, frio: 2 })).toEqual({ fogo: 8, frio: 2 });
  });

  it("byKey copia a chave presente num lado só, sem passar pelo neutro", () => {
    // Por isso um bônus tipado negativo sobrevive: `max(0, -2)` o cortaria.
    expect(byKey<Record<string, number>>(max).merge({}, { parceiro: -2 })).toEqual({
      parceiro: -2,
    });
  });

  it("byKey não confunde chave própria com herdada do protótipo", () => {
    // "constructor" e "toString" vêm de dado (nome de perícia, tipo de bônus);
    // um `k in out` acusaria presença falsa e fundiria com lixo do protótipo.
    const c = byKey<Record<string, number>>(sum);
    expect(c.merge({}, { toString: 2, constructor: 3 })).toEqual({ toString: 2, constructor: 3 });
    expect(c.merge({ toString: 1 }, { toString: 2 })).toEqual({ toString: 3 });
  });

  it("struct aplica a estratégia de cada campo (a regra do deslocamento)", () => {
    const modo = struct<{ value: number; bonus: number; ignoreLoadPenalty: boolean }>({
      value: max,
      bonus: sum,
      ignoreLoadPenalty: or,
    });
    // Anão 6m base + Atlético +3m, fundido com Elfo 12m base + Mensageiro +3m.
    expect(
      modo.merge(
        { value: 6, bonus: 3, ignoreLoadPenalty: true },
        { value: 12, bonus: 3, ignoreLoadPenalty: false }
      )
    ).toEqual({ value: 12, bonus: 6, ignoreLoadPenalty: true });
  });
});

// ─── O contrato de clone ────────────────────────────────────────
//
// A razão de existir do merge é memoizar por fonte: raça e classe resolvidas
// uma vez, toggles a cada clique. Se o merge devolvesse o container da raça, a
// primeira escrita no resultado corromperia a raça memoizada — e o bug só
// apareceria depois de um clique, num campo aparentemente sem relação.
describe("merge nunca devolve o container de uma fonte (contrato de clone)", () => {
  it("concat: a lista devolvida é nova mesmo vindo de um lado só", () => {
    const fonte = [1, 2];
    const r = concat<number>().merge([], fonte);
    r.push(3);
    expect(fonte).toEqual([1, 2]);
  });

  it("unionSet: o conjunto devolvido é novo", () => {
    const fonte = new Set(["Luta"]);
    const r = unionSet<string>().merge(new Set(), fonte);
    r.add("Pontaria");
    expect([...fonte]).toEqual(["Luta"]);
  });

  it("byKey: o mapa aninhado de uma chave não-colidida é copiado em profundidade", () => {
    const c = byKey<Record<string, Record<string, number>>>(byKey<Record<string, number>>(max));
    const fonte = { Percepção: { parceiro: 2 } };
    const r = c.merge({}, fonte);
    r["Percepção"].magia = 99;
    expect(fonte).toEqual({ Percepção: { parceiro: 2 } });
  });

  it("struct: o registro devolvido não aliasa o da fonte", () => {
    const modo = struct<{ value: number; bonus: number; ignoreLoadPenalty: boolean }>({
      value: max,
      bonus: sum,
      ignoreLoadPenalty: or,
    });
    const c = byKey<Record<string, { value: number; bonus: number; ignoreLoadPenalty: boolean }>>(modo);
    const fonte = { walk: { value: 9, bonus: 0, ignoreLoadPenalty: false } };
    const r = c.merge({}, fonte);
    r.walk.bonus = 3;
    expect(fonte.walk.bonus).toBe(0);
  });
});

// ─── Derivação ──────────────────────────────────────────────────
describe("zeroOf e combineAll", () => {
  interface Ficha {
    pv: number;
    pericias: Set<string>;
    resistencias: Record<string, number>;
  }
  const FORMA: Shape<Ficha> = {
    pv: sum,
    pericias: unionSet<string>(),
    resistencias: byKey<Record<string, number>>(sum),
  };

  it("zeroOf põe cada campo no seu próprio zero", () => {
    expect(zeroOf(FORMA)).toEqual({ pv: 0, pericias: new Set(), resistencias: {} });
  });

  it("combineAll funde N partes de uma vez", () => {
    const raça: Ficha = { pv: 3, pericias: new Set(["Luta"]), resistencias: { fogo: 5 } };
    const classe: Ficha = { pv: 8, pericias: new Set(["Luta", "Furtividade"]), resistencias: { fogo: 2, frio: 1 } };
    expect(combineAll(FORMA, [raça, classe])).toEqual({
      pv: 11,
      pericias: new Set(["Luta", "Furtividade"]),
      resistencias: { fogo: 7, frio: 1 },
    });
  });

  it("combineAll de nenhuma parte é o zero", () => {
    expect(combineAll(FORMA, [])).toEqual(zeroOf(FORMA));
  });

  it("combineAll não aliasa as partes que recebeu", () => {
    const raça: Ficha = { pv: 3, pericias: new Set(["Luta"]), resistencias: { fogo: 5 } };
    const r = combineAll(FORMA, [raça]);
    r.pericias.add("Ladinagem");
    r.resistencias.fogo = 99;
    expect([...raça.pericias]).toEqual(["Luta"]);
    expect(raça.resistencias.fogo).toBe(5);
  });
});

// ─── O SHAPE do motor ───────────────────────────────────────────
describe("o SHAPE de ResolvedGrants concorda com emptyResolved", () => {
  it("o neutro escrito à mão é o neutro derivado do SHAPE", () => {
    // `emptyResolved` é literal por desempenho (~6 µs por resolução), e o tipo
    // garante que nenhum campo FALTE — mas não que cada um esteja no zero da
    // sua estratégia. Um `defenseBonus: 5` distraído compilaria. Esta é a
    // amarra que falta: se as duas descrições divergirem, quebra aqui.
    expect(emptyResolved()).toEqual(zeroOf(RESOLVED_SHAPE));
  });

  it("o SHAPE cobre exatamente os campos de ResolvedGrants", () => {
    expect(Object.keys(RESOLVED_SHAPE).sort()).toEqual(Object.keys(emptyResolved()).sort());
  });
});

describe("combineInto escreve no acumulador do chamador", () => {
  interface Ficha {
    pv: number;
    pericias: Set<string>;
  }
  const FORMA: Shape<Ficha> = { pv: sum, pericias: unionSet<string>() };

  it("devolve o próprio acumulador, já fundido", () => {
    const acc: Ficha = { pv: 0, pericias: new Set() };
    const r = combineInto(FORMA, acc, [
      { pv: 3, pericias: new Set(["Luta"]) },
      { pv: 8, pericias: new Set(["Furtividade"]) },
    ]);
    expect(r).toBe(acc);
    expect(r).toEqual({ pv: 11, pericias: new Set(["Luta", "Furtividade"]) });
  });

  it("não toca nas partes que recebeu, nem nos containers delas", () => {
    const parte: Ficha = { pv: 3, pericias: new Set(["Luta"]) };
    const r = combineInto(FORMA, { pv: 0, pericias: new Set() }, [parte]);
    r.pericias.add("Ladinagem");
    expect([...parte.pericias]).toEqual(["Luta"]);
  });
});
