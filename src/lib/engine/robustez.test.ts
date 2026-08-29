// ============================================================
// TESTES — o motor não cai com dado que o TypeScript não viu
// ============================================================
//
// `Grant[]` é um tipo, e tipo não sobrevive à serialização. Grants chegam de
// JSON: ficha salva por uma versão anterior, conteúdo de homebrew, resposta de
// API. Ali `type` pode ser qualquer string, `value` pode ser `"muito"`, e a
// lista pode ter um `null` sobrando.
//
// Isso importa porque `deriveCharacter` roda a CADA render da ficha. Um
// TypeError aqui não é um efeito faltando — é tela branca, e o jogador perde
// acesso ao personagem inteiro por causa de uma linha de dado.
//
// A regra que estes testes prendem: o motor NUNCA lança por causa do formato do
// dado. Ele ignora o que não entende e segue. Dizer ao criador O QUE está
// errado é trabalho do validador (ver grantSchema.ts) — aqui o contrato é só
// "não derruba".

import { describe, it, expect } from "vitest";
import { deriveCharacter, type ArmorPiece, type DeriveInput } from "./character";
import { resolveGrants } from "./grants";
import type { Grant } from "../../types/grants";

const entrada = (grants: unknown): DeriveInput => ({
  baseScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
  level: 5,
  pvClasses: [{ pvBase: 16, pvPerLevel: 4, level: 5 }],
  pmClasses: [],
  pmAttr: "int",
  grants: grants as Grant[],
  resolvedChoices: {},
  trainedSkills: new Set(),
  inventory: [],
  tibares: 0,
  hasMochila: false,
  equippedArmor: null,
  equippedShield: null,
  size: "Médio",
});

// Um predicado que se referencia — o caso que estourava a pilha.
const predicadoCircular = () => {
  const p: Record<string, unknown> = {};
  p.not = p;
  return p;
};

const HOSTIS: [string, unknown][] = [
  ["null na lista", [null]],
  ["string na lista", ["defense"]],
  ["número na lista", [42]],
  ["objeto sem type", [{ value: 3 }]],
  ["type não-string", [{ type: 7, value: 3 }]],
  ["tipo de grant inexistente", [{ type: "teleporte", value: 9 }]],
  ["campo obrigatório faltando", [{ type: "defense" }]],
  ["valor de tipo errado", [{ type: "defense", value: "muito" }]],
  ["atributo inventado", [{ type: "attribute", attr: "sorte", value: 2 }]],
  ["perícia inexistente", [{ type: "skillBonus", skill: "Alquimia Proibida", value: 2 }]],
  ["grants aninhado null", [{ type: "grantBundle", label: "x", grants: null }]],
  ["conditional sem grants (condição falsa)", [{ type: "conditional", when: "empunhando-escudo" }]],
  ["choice sem options", [{ type: "choice", choiceId: "c", pick: 1 }]],
  ["choice com pick negativo", [{ type: "choice", choiceId: "c", pick: -5, options: [] }]],
  ["byLevel não-array", [{ type: "damageDice", byLevel: "sempre" }]],
  ["byLevel com item null", [{ type: "unarmedDamage", byLevel: [null] }]],
  ["modo de deslocamento inventado", [{ type: "movement", mode: "teleporte", value: 9 }]],
  ["attributeSwap sem scope", [{ type: "attributeSwap", from: "str", to: "dex" }]],
  ["abilityId não-string", [{ type: "ability", abilityId: { a: 1 } }]],
  ["predicado circular", [{ type: "conditional", when: predicadoCircular(), grants: [] }]],
  ["skill vazio", [{ type: "skillBonus", skill: "", value: 2 }]],
];

describe("deriveCharacter não lança com dado malformado", () => {
  const limpo = deriveCharacter(entrada([]));

  for (const [nome, grants] of HOSTIS) {
    it(nome, () => {
      const d = deriveCharacter(entrada(grants));
      // Não basta não lançar: a ficha precisa continuar utilizável. Se o dado
      // ruim zerasse a Defesa ou o PV, o jogador teria um personagem errado em
      // vez de um personagem sem um efeito.
      expect(Number.isFinite(d.defense)).toBe(true);
      expect(Number.isFinite(d.maxPv)).toBe(true);
      expect(Object.keys(d.skillModifiers).length).toBe(Object.keys(limpo.skillModifiers).length);
    });
  }
});

// A condição VERDADEIRA é o caso que quebra — com ela falsa, o `grants`
// ausente nunca chega a ser espalhado e o teste passa sem tocar no bug. Foi
// exatamente o que aconteceu: a forma estava coberta, e o motor caía mesmo
// assim. Um teste que cobre a forma mas não o caminho é pior que nenhum,
// porque compra silêncio.
describe("conditional sem grants, com a condição VERDADEIRA", () => {
  const escudo: ArmorPiece = { defenseBonus: 0, armorPenalty: 0, armorCategory: "escudo" };

  it("intrínseco ativo não derruba a ficha", () => {
    const d = deriveCharacter({
      ...entrada([{ type: "conditional", when: "empunhando-escudo" }]),
      equippedShield: escudo,
    });
    expect(Number.isFinite(d.defense)).toBe(true);
  });

  it("situacional sem grants também não", () => {
    // Este vai para `situationalBonuses`, que a ficha itera para montar as
    // linhas de bônus situacional.
    const d = deriveCharacter(entrada([{ type: "conditional", when: "subterraneo" }]));
    expect(d.situationalBonuses.every((s) => Array.isArray(s.grants))).toBe(true);
  });

  it("predicado verdadeiro sem grants também não", () => {
    const d = deriveCharacter({
      ...entrada([{ type: "conditional", when: { equipped: "escudo" } }]),
      equippedShield: escudo,
    });
    expect(Number.isFinite(d.defense)).toBe(true);
  });
});

describe("resolveGrants registra o que não entendeu", () => {
  it("um tipo desconhecido vira diagnóstico, não exceção", () => {
    const r = resolveGrants([{ type: "teleporte", value: 9 } as unknown as Grant], { level: 1 });
    expect([...r.unknownGrantTypes]).toEqual(["teleporte"]);
  });

  it("o grant válido ao lado do inválido continua valendo", () => {
    // O ponto todo: um efeito ruim não pode levar os bons junto.
    const r = resolveGrants(
      [
        { type: "teleporte" } as unknown as Grant,
        { type: "defense", value: 3 },
        null as unknown as Grant,
        { type: "pv", base: 5 },
      ],
      { level: 1 }
    );
    expect(r.modifiers).toHaveLength(2);
    expect(r.unknownGrantTypes.size).toBe(2);
  });

  it("lista limpa não reporta nada", () => {
    expect(resolveGrants([{ type: "defense", value: 1 }], { level: 1 }).unknownGrantTypes.size).toBe(0);
  });
});
