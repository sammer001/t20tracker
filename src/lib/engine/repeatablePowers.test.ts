// ============================================================
// TESTES — poder repetível escolhido mais de uma vez
// ============================================================
// Aumento de Atributo é repetível, mas a escolha interna dele tinha um
// choiceId FIXO: pegar o poder no 4º e no 8º nível gravava as duas escolhas na
// mesma chave e a segunda sobrescrevia a primeira — o jogador ficava com um
// +1 só. Cada aquisição agora vive sob a chave da escolha que a concedeu.

import { describe, it, expect } from "vitest";
import { deriveCharacter } from "./character";
import { ALL_POWERS, POWER_BY_ID } from "../data/powers";
import type { Grant, ResolvedChoices } from "../../types/grants";

const AUMENTO = "classe-aumento-de-atributo";

// Dois "poderes de nível" abertos, como a classe emite a partir do 2º nível.
function derive(resolvedChoices: ResolvedChoices) {
  const poderDeNivel = (lvl: number): Grant => ({
    type: "choice",
    choiceId: `classe-poder-nivel-${lvl}`,
    pick: 1,
    options: [],
    query: { entity: "power", category: ["class"], sourceClasses: ["guerreiro"] },
  });
  return deriveCharacter({
    baseScores: { str: 14, dex: 12, con: 12, int: 10, wis: 10, cha: 10 },
    level: 8,
    pmClasses: [{ pmPerLevel: 3, level: 8 }],
    pmAttr: "int",
    grants: [poderDeNivel(4), poderDeNivel(8)],
    resolvedChoices,
    trainedSkills: new Set(),
    inventory: [],
    tibares: 0,
    hasMochila: false,
    powerCatalog: ALL_POWERS,
  });
}

const escolheu = (lvl: number, powerId: string): [string, Grant[]] => [
  `classe-poder-nivel-${lvl}`,
  [{ type: "ability", abilityId: powerId }],
];

describe("Aumento de Atributo escolhido duas vezes", () => {
  it("cada aquisição cobra a SUA escolha de atributo", () => {
    const d = derive(Object.fromEntries([escolheu(4, AUMENTO), escolheu(8, AUMENTO)]));
    const pendentes = d.pendingChoices.map((c) => c.choiceId);
    expect(pendentes).toContain("classe-poder-nivel-4/classe-aumento-atributo");
    expect(pendentes).toContain("classe-poder-nivel-8/classe-aumento-atributo");
  });

  it("os dois +1 somam em vez de um sobrescrever o outro", () => {
    const d = derive(
      Object.fromEntries([
        escolheu(4, AUMENTO),
        escolheu(8, AUMENTO),
        ["classe-poder-nivel-4/classe-aumento-atributo", [{ type: "attribute", attr: "str", value: 1 }]],
        ["classe-poder-nivel-8/classe-aumento-atributo", [{ type: "attribute", attr: "str", value: 1 }]],
      ])
    );
    const base = derive(Object.fromEntries([escolheu(4, AUMENTO), escolheu(8, AUMENTO)]));
    expect(d.finalAttributes.str - base.finalAttributes.str).toBe(2);
    expect(d.pendingChoices.map((c) => c.choiceId)).not.toContain(
      "classe-poder-nivel-4/classe-aumento-atributo"
    );
  });

  it("atributos diferentes em cada aquisição", () => {
    const d = derive(
      Object.fromEntries([
        escolheu(4, AUMENTO),
        escolheu(8, AUMENTO),
        ["classe-poder-nivel-4/classe-aumento-atributo", [{ type: "attribute", attr: "str", value: 1 }]],
        ["classe-poder-nivel-8/classe-aumento-atributo", [{ type: "attribute", attr: "dex", value: 1 }]],
      ])
    );
    const base = derive({});
    expect(d.finalAttributes.str - base.finalAttributes.str).toBe(1);
    expect(d.finalAttributes.dex - base.finalAttributes.dex).toBe(1);
  });
});

describe("poder NÃO repetível mantém o choiceId de sempre", () => {
  it("Foco em Arma continua com a chave crua (dado salvo antigo segue válido)", () => {
    const d = derive(Object.fromEntries([escolheu(4, "foco-em-arma")]));
    expect(d.pendingChoices.map((c) => c.choiceId)).toContain("foco-em-arma:alvo");
  });
});

describe("marcador `repeatable` bate com o texto do livro", () => {
  const casos = [
    "foco-em-pericia",
    "treinamento-em-pericia",
    "foco-em-magia",
    "heranca",
    "classe-aumento-de-atributo",
    "guerreiro-especializacao-em-arma",
    "paladino-orar",
  ];
  for (const id of casos) {
    it(`${id} é repetível`, () => {
      expect(POWER_BY_ID[id]?.repeatable, id).toBe(true);
    });
  }

  it("Foco em Arma NÃO é repetível (o livro não permite)", () => {
    expect(POWER_BY_ID["foco-em-arma"]?.repeatable).toBeUndefined();
  });
});
