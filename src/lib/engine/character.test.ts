// ============================================================
// TESTES — Pipeline de derivação (deriveCharacter)
// ============================================================
//
// Fecha os gaps **High**:
//   - "Character Derivation Pipeline Untested": base → final → stats
//   - "Grant Resolution Edge Cases": ordem/avaliação de condicionais
//     (intrínseco ativo → soma fixa; intrínseco falso → ignora;
//      situacional → exposto sem somar) e soma de resistências entre fontes.

import { describe, it, expect } from "vitest";
import { deriveCharacter, derivePoC, arcanePathGrants, type DeriveInput, type ArmorPiece } from "./character";
import type { Grant } from "../../types/grants";

function input(over: Partial<DeriveInput> = {}): DeriveInput {
  return {
    baseScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
    level: 1,
    pmClasses: [],
    pmAttr: "int",
    grants: [],
    resolvedChoices: {},
    trainedSkills: new Set(),
    inventory: [],
    tibares: 0,
    hasMochila: false,
    equippedArmor: null,
    equippedShield: null,
    size: "Médio",
    ...over,
  };
}

const shieldPiece: ArmorPiece = { defenseBonus: 0, armorPenalty: 0 };

// ─── (1→3) Atributos: base → final → modificadores ──────────────
describe("pipeline de atributos", () => {
  it("soma grants 'attribute' sobre o modificador base T20", () => {
    // base STR 14 → mod +2; grant +2 → final +4
    const d = deriveCharacter(input({
      baseScores: { str: 14, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
      grants: [{ type: "attribute", attr: "str", value: 2 }],
    }));
    expect(d.baseAttributes.str).toBe(2);
    expect(d.finalAttributes.str).toBe(4);
    expect(d.modifiers.str).toBe(4); // em T20 o atributo final É o modificador
  });

  it("empilha múltiplos grants do mesmo atributo no pipeline", () => {
    const d = deriveCharacter(input({
      grants: [
        { type: "attribute", attr: "dex", value: 1 },
        { type: "attribute", attr: "dex", value: 2 },
      ],
    }));
    expect(d.finalAttributes.dex).toBe(3);
  });
});

// ─── (Parte B) Avaliação de condicionais ────────────────────────
describe("condicionais — intrínseco ativo soma fixo", () => {
  const cond: Grant = {
    type: "conditional",
    when: "empunhando-escudo",
    grants: [{ type: "defense", value: 2 }],
  };

  it("aplica o bônus quando a condição é verdadeira (escudo equipado)", () => {
    const semEscudo = deriveCharacter(input({ grants: [cond], equippedShield: null }));
    const comEscudo = deriveCharacter(input({ grants: [cond], equippedShield: shieldPiece }));
    // diferença exata = +2 de defesa do condicional ativo
    expect(comEscudo.defense - semEscudo.defense).toBe(2);
    expect(comEscudo.defenseBreakdown.other).toBe(2);
  });

  it("NÃO aplica quando a condição intrínseca é falsa (sem escudo)", () => {
    const d = deriveCharacter(input({ grants: [cond], equippedShield: null }));
    expect(d.defenseBreakdown.other).toBe(0);
    expect(d.situationalBonuses).toHaveLength(0); // intrínseco falso ≠ situacional
  });
});

describe("condicionais — situacional é exposto, não somado", () => {
  it("vs-tipo:* vai para situationalBonuses sem alterar a Defesa", () => {
    const cond: Grant = {
      type: "conditional",
      when: "vs-tipo:morto-vivo",
      grants: [{ type: "defense", value: 5 }],
    };
    const base = deriveCharacter(input({}));
    const d = deriveCharacter(input({ grants: [cond] }));
    expect(d.situationalBonuses).toHaveLength(1);
    expect(d.situationalBonuses[0].when).toBe("vs-tipo:morto-vivo");
    expect(d.defense).toBe(base.defense); // não soma fixo
  });
});

describe("condicionais — resistências somam entre fontes", () => {
  it("resistência fixa + resistência condicional ativa acumulam", () => {
    const grants: Grant[] = [
      { type: "resistance", damageType: "fogo", value: 5 },
      {
        type: "conditional",
        when: "empunhando-escudo",
        grants: [{ type: "resistance", damageType: "fogo", value: 3 }],
      },
    ];
    const d = deriveCharacter(input({ grants, equippedShield: shieldPiece }));
    expect(d.resistances.fogo).toBe(8);
  });
});

// ─── Carga e sobrecarga ─────────────────────────────────────────
describe("carga / sobrecarga", () => {
  it("maxLoad = 10 + 2×mod(FOR) (Médio, sem mochila)", () => {
    // STR 14 → mod +2 → 10 + 4 = 14
    const d = deriveCharacter(input({
      baseScores: { str: 14, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
    }));
    expect(d.maxLoad).toBe(14);
  });

  it("excedente do limite marca overloaded e aplica penalidade", () => {
    const heavy = Array.from({ length: 11 }, () => ({ spaces: 1 }));
    const d = deriveCharacter(input({ inventory: heavy })); // maxLoad 10
    expect(d.overloaded).toBe(true);
    expect(d.overloadPenalty).toBe(2);
  });

  it("dentro do limite não sobrecarrega", () => {
    const light = Array.from({ length: 5 }, () => ({ spaces: 1 }));
    const d = deriveCharacter(input({ inventory: light }));
    expect(d.overloaded).toBe(false);
    expect(d.overloadPenalty).toBe(0);
  });
});

// ─── PM ─────────────────────────────────────────────────────────
describe("PM máximo", () => {
  it("Σ(pmPorNível×nível) + mod do atributo de PM (uma vez)", () => {
    const d = deriveCharacter(input({
      baseScores: { str: 10, dex: 10, con: 10, int: 16, wis: 10, cha: 10 }, // mod INT +3
      pmAttr: "int",
      pmClasses: [{ pmPerLevel: 4, level: 3 }], // 12
    }));
    expect(d.maxPm).toBe(15); // 12 + 3
  });
});

// ─── Carga — itens especiais fora da carga pessoal ─────────────
describe("carga — itens especiais fora da carga pessoal", () => {
  it("companion/mount/vehicle não contam na carga", () => {
    const d = deriveCharacter(input({
      inventory: [
        { spaces: 1, category: "gear" },
        { spaces: 1, category: "companion" },
      ],
    }));
    expect(d.currentLoad).toBe(1); // só o 'gear'
  });
});

// ─── Bônus tipado consumido na ficha (Fase 4) ───────────────────
describe("bônus tipado consumido na ficha (Fase 4)", () => {
  it("skillBonus (typed) soma na perícia — diferença exata", () => {
    const sem = deriveCharacter(input({}));
    const com = deriveCharacter(input({
      grants: [{ type: "skillBonus", skill: "Percepção", value: 2, bonusType: "parceiro" }],
    }));
    expect(com.skillModifiers["Percepção"] - sem.skillModifiers["Percepção"]).toBe(2);
  });
  it("skillBonus SEM bonusType (flat) também soma na perícia", () => {
    const sem = deriveCharacter(input({}));
    const com = deriveCharacter(input({
      grants: [{ type: "skillBonus", skill: "Furtividade", value: 1 }],
    }));
    expect(com.skillModifiers["Furtividade"] - sem.skillModifiers["Furtividade"]).toBe(1);
  });
  it("dois skillBonus de mesmo bonusType na mesma perícia → vale o maior (não somam)", () => {
    const com = deriveCharacter(input({
      grants: [
        { type: "skillBonus", skill: "Percepção", value: 2, bonusType: "parceiro" },
        { type: "skillBonus", skill: "Percepção", value: 1, bonusType: "parceiro" },
      ],
    }));
    const sem = deriveCharacter(input({}));
    expect(com.skillModifiers["Percepção"] - sem.skillModifiers["Percepção"]).toBe(2); // max, não 3
  });
  it("defense com bonusType soma na Defesa final", () => {
    const sem = deriveCharacter(input({}));
    const com = deriveCharacter(input({
      grants: [{ type: "defense", value: 2, bonusType: "armadura-natural" }],
    }));
    expect(com.defense - sem.defense).toBe(2);
  });
});

// ─── Bônus de atributo tipado consumido na ficha ────────────────
describe("bônus de atributo tipado consumido na ficha", () => {
  it("attribute com bonusType soma no atributo final (e mesmo tipo não acumula)", () => {
    const sem = deriveCharacter(input({}));
    const com = deriveCharacter(input({
      grants: [{ type: "attribute", attr: "str", value: 2, bonusType: "item" }],
    }));
    expect(com.finalAttributes.str - sem.finalAttributes.str).toBe(2);
    expect(com.modifiers.str - sem.modifiers.str).toBe(2);
    // dois mesmo bonusType → vale o maior
    const max = deriveCharacter(input({
      grants: [
        { type: "attribute", attr: "str", value: 2, bonusType: "item" },
        { type: "attribute", attr: "str", value: 1, bonusType: "item" },
      ],
    }));
    expect(max.finalAttributes.str - sem.finalAttributes.str).toBe(2); // não 3
  });
});

// ─── Atributo-chave de conjuração ────────────────────────────────
describe("atributo-chave de conjuração", () => {
  it("default: arcana=Int, divina=Wis sem override nem classe", () => {
    const d = deriveCharacter(input());
    expect(d.castingKeyAttr.arcana).toBe("int");
    expect(d.castingKeyAttr.divina).toBe("wis");
  });

  it("default de classe define a chave da tradição arcana", () => {
    const d = deriveCharacter(input({
      spellProgression: { atributoChave: "cha", conhecidasPorNivel: {}, circuloMaxPorNivel: {} },
      classSpellTradition: "arcana",
    }));
    expect(d.castingKeyAttr.arcana).toBe("cha");
  });

  it("castingAttrOverride arcana/Cha vence o default (simula Bruxo)", () => {
    const d = deriveCharacter(input({
      grants: [{ type: "castingAttrOverride", scope: "arcana", attr: "cha" }],
    }));
    expect(d.castingKeyAttr.arcana).toBe("cha");
  });

  it("castingCd usa o modificador do atributo resolvido", () => {
    // base CHA 18 → mod +4; nível 1 → cd = 10 + 0 + 4 = 14
    const d = deriveCharacter(input({
      baseScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 18 },
      grants: [{ type: "castingAttrOverride", scope: "arcana", attr: "cha" }],
    }));
    expect(d.castingCd.arcana).toBe(14);
  });

  it("override de fonte vence o default de classe (Bruxo sobre classe arcana)", () => {
    const d = deriveCharacter(input({
      spellProgression: { atributoChave: "int", conhecidasPorNivel: {}, circuloMaxPorNivel: {} },
      classSpellTradition: "arcana",
      grants: [{ type: "castingAttrOverride", scope: "arcana", attr: "cha" }],
    }));
    expect(d.castingKeyAttr.arcana).toBe("cha"); // override, não o "int" da classe
  });

  it("scope 'all' sobrescreve arcana e divina", () => {
    const d = deriveCharacter(input({
      grants: [{ type: "castingAttrOverride", scope: "all", attr: "wis" }],
    }));
    expect(d.castingKeyAttr.arcana).toBe("wis");
    expect(d.castingKeyAttr.divina).toBe("wis");
  });

  it("override vindo de conditional ativo é honrado", () => {
    // "sem-armadura" é intrínseco e verdadeiro sem armadura (input padrão: equippedArmor null)
    const d = deriveCharacter(input({
      grants: [{ type: "conditional", when: "sem-armadura", grants: [
        { type: "castingAttrOverride", scope: "arcana", attr: "cha" },
      ] }],
    }));
    expect(d.castingKeyAttr.arcana).toBe("cha");
  });

  it("aliases divineKeyAttr/divineCd espelham a tradição divina", () => {
    const d = deriveCharacter(input({
      grants: [{ type: "castingAttrOverride", scope: "divina", attr: "cha" }],
    }));
    expect(d.divineKeyAttr).toBe(d.castingKeyAttr.divina);
    expect(d.divineCd).toBe(d.castingCd.divina);
    expect(d.divineKeyAttr).toBe("cha");
  });
});

// ─── Integração de ponta a ponta (PoC do projeto) ───────────────
describe("derivePoC (Anão + Acólito + Caminho do Mago)", () => {
  it("deriva sem erro e produz stats coerentes", () => {
    const d = derivePoC();
    expect(d.finalAttributes.int).toBe(3); // base INT 16 → +3
    expect(d.maxPm).toBeGreaterThan(0);
    expect(typeof d.cd("int")).toBe("number");
    // Mago (resolvedChoices) concede uma magia extra conhecida
    expect(d.resolved.bonusSpellsKnown).toBeGreaterThanOrEqual(1);
  });
});

// ─── Caminho do Arcanista — override de chave ────────────────────
describe("caminho do Arcanista — override de chave", () => {
  it("Bruxo emite castingAttrOverride arcana/Cha", () => {
    expect(arcanePathGrants("bruxo")).toContainEqual({
      type: "castingAttrOverride", scope: "arcana", attr: "cha",
    });
  });
  it("Mago emite castingAttrOverride arcana/Int", () => {
    expect(arcanePathGrants("mago")).toContainEqual({
      type: "castingAttrOverride", scope: "arcana", attr: "int",
    });
  });
});
