// ============================================================
// TESTES — o validador de Grant
// ============================================================
//
// Duas obrigações, e as duas precisam de teste porque falham em direções
// opostas: um schema frouxo deixa lixo passar; um schema apertado demais
// recusa conteúdo legítimo, e aí quebra o jogo inteiro em vez do poder errado.

import { describe, it, expect } from "vitest";
import { validarGrants, validarGrant, descreverProblema, GrantSchema } from "./grantSchema";
import { deriveCharacter } from "./character";
import type { Grant } from "../../types/grants";
import { RACE_GRANTS } from "../constants/raceGrants";
import { ALL_POWERS } from "../data/powers";
import { ABILITY_DEFS } from "../data/abilities";
import { ORIGINS } from "../constants/origins";
import { GRANTED_POWERS } from "../data/grantedPowers";

// ─── Não recusar o que é legítimo ───────────────────────────────
describe("o catálogo do jogo inteiro passa", () => {
  // É o teste que mais importa: se o schema divergir do que o motor aceita, é
  // aqui que aparece — e aparece antes de recusar o poder de alguém.
  const fontes: [string, Grant[]][] = [
    ...Object.entries(RACE_GRANTS).map(([k, g]) => [`raça:${k}`, g] as [string, Grant[]]),
    ...ALL_POWERS.filter((p) => p.grants?.length).map((p) => [`poder:${p.id}`, p.grants!] as [string, Grant[]]),
    ...Object.entries(ABILITY_DEFS)
      .filter(([, d]) => d.grants?.length)
      .map(([id, d]) => [`hab:${id}`, d.grants as Grant[]] as [string, Grant[]]),
    ...(Object.values(ORIGINS) as { id?: string; grants?: Grant[] }[])
      .filter((o) => o?.grants?.length)
      .map((o) => [`origem:${o.id}`, o.grants!] as [string, Grant[]]),
    ...((GRANTED_POWERS ?? []) as { id?: string; grants?: Grant[] }[])
      .filter((p) => p?.grants?.length)
      .map((p) => [`concedido:${p.id}`, p.grants!] as [string, Grant[]]),
  ];

  it("nenhuma fonte real é recusada", () => {
    const recusadas = fontes
      .map(([nome, g]) => [nome, validarGrants(g).problemas] as const)
      .filter(([, p]) => p.length)
      .map(([nome, p]) => `${nome}: ${p.map(descreverProblema).join(", ")}`);
    expect(recusadas).toEqual([]);
  });

  it("são muitas fontes — o teste acima não passa por ser vazio", () => {
    // Números medidos no catálogo atual (666 fontes, 1066 grants), com folga
    // para baixo: o teste guarda contra a lista esvaziar por um import quebrado,
    // não contra o conteúdo crescer.
    expect(fontes.length).toBeGreaterThan(600);
    expect(fontes.reduce((n, [, g]) => n + g.length, 0)).toBeGreaterThan(1000);
  });
});

// ─── Recusar o que é lixo ───────────────────────────────────────
describe("dado malformado é recusado, com caminho e motivo", () => {
  const casos: [string, unknown, string][] = [
    ["tipo de grant inexistente", { type: "teleporte", value: 9 }, "type"],
    ["campo obrigatório faltando", { type: "defense" }, "value"],
    ["número onde se espera número", { type: "defense", value: "muito" }, "value"],
    ["atributo inventado", { type: "attribute", attr: "sorte", value: 2 }, "attr"],
    ["valor fora de escala humana", { type: "defense", value: 999999 }, "value"],
    ["NaN", { type: "pv", value: NaN }, "value"],
    ["Infinity", { type: "defense", value: Infinity }, "value"],
    ["string vazia onde se espera nome", { type: "skillBonus", skill: "", value: 2 }, "skill"],
    ["null", null, ""],
    ["faixa de nível incompleta", { type: "unarmedDamage", byLevel: [{ min: 1 }] }, "byLevel.0.dice"],
    ["predicado inventado", { type: "conditional", when: { vibes: "boas" }, grants: [] }, "when"],
  ];

  for (const [nome, cru, caminhoEsperado] of casos) {
    it(nome, () => {
      const { validos, problemas } = validarGrant(cru);
      expect(validos).toHaveLength(0);
      expect(problemas.length).toBeGreaterThan(0);
      expect(problemas.some((p) => p.caminho === caminhoEsperado)).toBe(true);
    });
  }

  it("o erro aponta o caminho DENTRO de um grant aninhado", () => {
    // Sem isto o autor de um bundle com cinco efeitos não sabe qual quebrou.
    const { problemas } = validarGrant({
      type: "grantBundle",
      label: "x",
      grants: [{ type: "defense", value: 1 }, { type: "defense", value: "?" }],
    });
    expect(problemas[0].caminho).toBe("grants.1.value");
  });

  it("entrada que nem é lista", () => {
    const { problemas } = validarGrants({ type: "defense", value: 1 });
    expect(descreverProblema(problemas[0])).toContain("lista");
  });
});

// ─── O comportamento que o editor precisa ───────────────────────
describe("um efeito ruim não leva os bons junto", () => {
  it("devolve os válidos e relata só o inválido", () => {
    // É o que permite um editor dizer "o efeito 2 está quebrado" sem impedir o
    // autor de salvar e continuar trabalhando nos outros.
    const { validos, problemas } = validarGrants([
      { type: "defense", value: 2 },
      { type: "defense", value: "muito" },
      { type: "pv", base: 5 },
    ]);
    expect(validos).toHaveLength(2);
    expect(problemas).toHaveLength(1);
    expect(problemas[0].indice).toBe(1);
  });

  it("o que sai do validador é seguro para o motor", () => {
    const sujo = [
      null,
      { type: "teleporte" },
      { type: "defense", value: 3 },
      { type: "skillBonus", skill: "Furtividade", value: { attr: "cha" } },
      { type: "defense", value: "?" },
    ];
    const { validos } = validarGrants(sujo);
    const entrada = {
      baseScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 14 },
      level: 3,
      pvClasses: [],
      pmClasses: [],
      pmAttr: "int" as const,
      resolvedChoices: {},
      trainedSkills: new Set<string>(),
      inventory: [],
      tibares: 0,
      hasMochila: false,
      equippedArmor: null,
      equippedShield: null,
      size: "Médio" as const,
    };
    const d = deriveCharacter({ ...entrada, grants: validos });
    const base = deriveCharacter({ ...entrada, grants: [] });
    expect(d.defense - base.defense).toBe(3);
    // E nada foi ignorado em silêncio pelo motor: o validador já tirou o lixo.
    expect(d.resolved.unknownGrantTypes.size).toBe(0);
  });
});

describe("exaustividade", () => {
  it("o schema cobre exatamente as variantes de Grant", () => {
    // `SCHEMA_POR_TIPO` é um Record sobre Grant["type"], então variante nova sem
    // schema não compila. Este teste guarda o outro lado: schema a mais, para
    // uma variante que não existe mais.
    const doSchema = new Set(
      (GrantSchema as unknown as { options: { shape: { type: { value: string } } }[] }).options.map(
        (o) => o.shape.type.value
      )
    );
    const doCatalogo = new Set<string>();
    for (const g of Object.values(RACE_GRANTS).flat()) doCatalogo.add(g.type);
    for (const t of doCatalogo) expect(doSchema.has(t), t).toBe(true);
    expect(doSchema.size).toBe(38);
  });
});

describe("sizeIs só aceita tamanho que existe", () => {
  it("recusa um tamanho inventado", () => {
    // Aceitar "Enorme" e depois nunca casar é o no-op silencioso que este
    // validador existe para impedir — o irmão `equipped` já era enum.
    const { problemas } = validarGrant({
      type: "conditional",
      when: { sizeIs: "Enorme" },
      grants: [],
    });
    expect(problemas.length).toBeGreaterThan(0);
  });

  it("aceita os quatro tamanhos do sistema", () => {
    for (const t of ["Minúsculo", "Pequeno", "Médio", "Grande"]) {
      const { problemas } = validarGrant({ type: "conditional", when: { sizeIs: t }, grants: [] });
      expect(problemas, t).toEqual([]);
    }
  });

  it("aceita o predicado `mounted`", () => {
    const { problemas } = validarGrant({
      type: "conditional",
      when: { mounted: true },
      grants: [{ type: "movement", mode: "walk", value: 6, kind: "bonus" }],
    });
    expect(problemas).toEqual([]);
  });
});
