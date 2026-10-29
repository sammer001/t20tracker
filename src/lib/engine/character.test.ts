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
import { T, breakdown, closeDeferred, totalFor } from "./modifiers";

// Carisma +4 — para fechar os adiados nos testes.
const MODS_CHA4 = { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 4 };
import { deriveCharacter, arcanePathGrants, proficiencyGrants, originGrants, collectGrants, collectGrantSources, type DeriveInput, type ArmorPiece, type DerivedCharacter } from "./character";
import { ANAO_GRANTS } from "../constants/raceGrants";
import { ORIGIN_BY_ID } from "../constants/origins";
import type { Grant, ResolvedChoices } from "../../types/grants";
import { resolveGrants } from "./grants";
import { ALL_POWERS } from "../data/powers";
import type { CreationItemDef } from "../constants/items";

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
    expect(d.overloadPenalty).toBe(5);
  });

  it("dentro do limite não sobrecarrega", () => {
    const light = Array.from({ length: 5 }, () => ({ spaces: 1 }));
    const d = deriveCharacter(input({ inventory: light }));
    expect(d.overloaded).toBe(false);
    expect(d.overloadPenalty).toBe(0);
  });

  it("dinheiro carregado pesa: 1 espaço a cada 1.000 tibares", () => {
    // Trocados não ocupam nada; 2.500 T$ ocupam 2 espaços (fração não conta).
    expect(deriveCharacter(input({ tibares: 999 })).currentLoad).toBe(0);
    const d = deriveCharacter(input({ inventory: [{ spaces: 1 }], tibares: 2500 }));
    expect(d.currentLoad).toBe(3); // 1 do item + 2 do dinheiro
  });

  it("bolsa gorda sozinha sobrecarrega o personagem", () => {
    const d = deriveCharacter(input({ tibares: 11_000 })); // maxLoad 10
    expect(d.overloaded).toBe(true);
    expect(d.overloadPenalty).toBe(5);
  });
});

// ─── PM ─────────────────────────────────────────────────────────
describe("PM máximo", () => {
  it("Σ nível × (PM por nível + atributo-chave) — o atributo entra a CADA nível", () => {
    const d = deriveCharacter(input({
      baseScores: { str: 10, dex: 10, con: 10, int: 16, wis: 10, cha: 10 }, // mod INT +3
      pmAttr: "int",
      pmClasses: [{ pmPerLevel: 4, level: 3 }],
    }));
    // 3 × (4 + 3) = 21. Este teste esperava 15 (12 + 3), do tempo em que o
    // atributo-chave era somado uma vez só no total — ver maxPM em grants.ts.
    expect(d.maxPm).toBe(21);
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

// ─── Item equipado (paper-doll) → grants → ficha ────────────────
// Cobre a cadeia completa: CreationItemDef.grants → creationItemGrants →
// collectGrants({ equippedCreationItems }) → deriveCharacter. Sem isso,
// itens de vestuário/ferramentas/esotéricos cadastrados no catálogo do
// livro (Tabardo +1 Diplomacia, Coleção de Livros +1 Religião etc.) não
// teriam efeito mecânico algum — só a `description`.
describe("item equipado (paper-doll) alimenta os grants finais", () => {
  const tabardo: CreationItemDef = {
    name: "Tabardo", category: "gear", weight: 0.5, price: "10 TO",
    equipSlot: "body", spaces: 1,
    description: "Concede +1 em testes de Diplomacia.",
    grants: [{ type: "skillBonus", skill: "Diplomacia", value: 1 }],
  };

  it("grants de um item equipado chegam ao skillModifiers final", () => {
    const semItem = deriveCharacter(input({ grants: collectGrants({}) }));
    const comItem = deriveCharacter(input({
      grants: collectGrants({ equippedCreationItems: [tabardo] }),
    }));
    expect(comItem.skillModifiers["Diplomacia"] - semItem.skillModifiers["Diplomacia"]).toBe(1);
  });

  it("item equipado sem `grants` não quebra o pipeline (grants ausente → [])", () => {
    const semGrants: CreationItemDef = {
      name: "Traje de Viajante", category: "armor", weight: 1, price: "10 TO",
      defenseBonus: 0, armorPenalty: 0, equipSlot: "body",
      description: "Sem grants.",
    };
    expect(() =>
      deriveCharacter(input({ grants: collectGrants({ equippedCreationItems: [semGrants] }) }))
    ).not.toThrow();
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

// ─── Fixture: um personagem completo pelo contrato unificado ────
// Anão (raça) + Acólito (origem) + Caminho do Mago, montado só com grants —
// nenhuma lógica bespoke por fonte. Isto morava em `engine/character.ts`, como
// `derivePoC` exportado: código de demonstração no módulo de produção, sem
// nenhum chamador fora daqui. O teste que ele serve é valioso (é a única
// cobertura ponta a ponta do pipeline), então vive agora onde é usado.
function derivePoC(): DerivedCharacter {
  const grants: Grant[] = [
    ...ANAO_GRANTS,                              // Raça
    ...proficiencyGrants(["simple-weapons"]),    // Classe (parcial)
    ...originGrants(ORIGIN_BY_ID["acolito"]),    // Origem (emite o nó 'choice')
    {
      type: "choice",                            // Caminho do Arcanista
      choiceId: "arcanista-caminho",
      pick: 1,
      options: [
        { type: "ability", abilityId: "arcanista-caminho:bruxo" },
        { type: "ability", abilityId: "arcanista-caminho:mago" },
        { type: "ability", abilityId: "arcanista-caminho:feiticeiro" },
      ],
    },
  ];

  const resolvedChoices: ResolvedChoices = {
    // Origem: 2 benefícios escolhidos (perícia + poder).
    "origin:acolito": [
      { type: "skill", skill: "Religião" },
      { type: "ability", abilityId: "acolito-devoto" },
    ],
    // Mago: a escolha resolve para os grants reais (Grimório + magia extra).
    "arcanista-caminho": arcanePathGrants("mago"),
  };

  return deriveCharacter({
    baseScores: { str: 10, dex: 12, con: 14, int: 16, wis: 12, cha: 8 },
    level: 3,
    pmClasses: [{ pmPerLevel: 4, level: 3 }],
    pmAttr: "int",
    grants,
    resolvedChoices,
    trainedSkills: new Set(),
    inventory: [],
    tibares: 0,
    hasMochila: true,
    equippedArmor: null,
    equippedShield: null,
    size: "Médio",
  });
}

// ─── Integração de ponta a ponta ────────────────────────────────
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

// ─── P0/P1 (poderes-gaps-engine.md): escalonamento Tormenta, Carisma, swap ──
describe("Scaled.porOutroPoderDaCategoria — escalonamento por contagem de poderes", () => {
  it("Antenas: +1 base com 1 poder Tormenta, +2 com 3 poderes Tormenta", () => {
    const um = deriveCharacter(input({
      grants: [{ type: "ability", abilityId: "antenas" }],
      powerCatalog: ALL_POWERS,
    }));
    const tres = deriveCharacter(input({
      grants: [
        { type: "ability", abilityId: "antenas" },
        { type: "ability", abilityId: "carapaca" },
        { type: "ability", abilityId: "anatomia-insana" },
      ],
      powerCatalog: ALL_POWERS,
    }));
    expect(tres.skillModifiers["Iniciativa"] - um.skillModifiers["Iniciativa"]).toBe(1);
  });
});

describe("Perda de Carisma por poderes da Tormenta", () => {
  it("3 poderes Tormenta (sem Afinidade): –2 Carisma", () => {
    const sem = deriveCharacter(input({}));
    const com = deriveCharacter(input({
      grants: [
        { type: "ability", abilityId: "antenas" },
        { type: "ability", abilityId: "carapaca" },
        { type: "ability", abilityId: "anatomia-insana" },
      ],
      powerCatalog: ALL_POWERS,
    }));
    expect(sem.finalAttributes.cha - com.finalAttributes.cha).toBe(2);
    expect(com.tormentaCharismaPenalty).toBe(2);
  });

  it("Afinidade com a Tormenta isenta o primeiro poder da contagem", () => {
    const comAfinidade = deriveCharacter(input({
      grants: [
        { type: "ability", abilityId: "aharadak-afinidade-com-tormenta" },
        { type: "ability", abilityId: "antenas" },
      ],
    }));
    expect(comAfinidade.tormentaCharismaPenalty).toBe(0);
  });
});

describe("Grant 'attributeSwap'", () => {
  it("troca o atributo de uma perícia (Acrobático: Atletismo usa Destreza)", () => {
    const d = deriveCharacter(input({
      baseScores: { str: 18, dex: 10, con: 10, int: 10, wis: 10, cha: 10 }, // For +4, Des 0
      grants: [{ type: "attributeSwap", scope: { kind: "skill", skill: "Atletismo" }, from: "str", to: "dex" }],
    }));
    const semSwap = deriveCharacter(input({
      baseScores: { str: 18, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
    }));
    expect(semSwap.skillModifiers["Atletismo"] - d.skillModifiers["Atletismo"]).toBe(4);
  });

  it("troca o atributo usado no cálculo de PV (Dom da Esperança: PV usa Sabedoria)", () => {
    const d = deriveCharacter(input({
      baseScores: { str: 10, dex: 10, con: 18, int: 10, wis: 14, cha: 10 }, // Con +4, Sab +2
      pvClasses: [{ pvBase: 10, pvPerLevel: 2, level: 1 }],
      grants: [{ type: "attributeSwap", scope: { kind: "pv" }, from: "con", to: "wis" }],
    }));
    const semSwap = deriveCharacter(input({
      baseScores: { str: 10, dex: 10, con: 18, int: 10, wis: 14, cha: 10 },
      pvClasses: [{ pvBase: 10, pvPerLevel: 2, level: 1 }],
    }));
    expect(semSwap.maxPv - d.maxPv).toBe(2); // Con+4 → Sab+2: -2 PV
  });
});

// ─── Fila de escolhas pendentes ────────────────────────────────
describe("pendingChoices expostos pelo pipeline", () => {
  const powerChoice: Grant = {
    type: "choice",
    choiceId: "classe-poder-nivel-2",
    pick: 1,
    options: [],
    query: { entity: "power", category: ["combat"] },
  };

  // Regressão: o mesmo choiceId chegando por duas fontes (ou repetido por um
  // conditional ativo) enfileirava a MESMA escolha duas vezes — o FAB dizia
  // "2 escolhas pendentes" e o drawer mostrava duas bolinhas para um pedido
  // só (resolver uma resolvia as duas).
  it("a mesma escolha vinda de duas fontes entra uma vez só na fila", () => {
    const d = deriveCharacter(input({
      grants: [powerChoice, powerChoice],
      powerCatalog: ALL_POWERS,
    }));
    expect(d.pendingChoices.filter((c) => c.choiceId === "classe-poder-nivel-2")).toHaveLength(1);
  });

  it("escolhas distintas continuam todas na fila, na ordem das fontes", () => {
    const d = deriveCharacter(input({
      grants: [
        powerChoice,
        { ...powerChoice, choiceId: "classe-poder-nivel-3" },
      ],
      powerCatalog: ALL_POWERS,
    }));
    expect(d.pendingChoices.map((c) => c.choiceId)).toEqual([
      "classe-poder-nivel-2",
      "classe-poder-nivel-3",
    ]);
  });

  it("as opções da pool não repetem poder", () => {
    const d = deriveCharacter(input({ grants: [powerChoice], powerCatalog: ALL_POWERS }));
    const ids = d.pendingChoices[0].options.map((o) => (o.type === "ability" ? o.abilityId : o.type));
    expect(new Set(ids).size).toBe(ids.length);
  });
});

// ─── Escalas por atributo, ponta a ponta ────────────────────────
//
// O motor não sabe o valor de um Scaled { attr } — os modificadores finais só
// existem depois dele. Ele emite um recado (attrScalings / skillAttrScalings) e
// o pipeline fecha a conta. Enquanto `resolveScaled` devolvia 0 para esse caso,
// era fácil consumir o marcador como se fosse número e perder o bônus calado;
// estes testes prendem o caminho inteiro, do grant ao número na ficha.
describe("Scaled adiado por atributo chega até a ficha", () => {
  const car18 = { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 18 }; // Car +4

  it("soma o modificador na perícia (Presença Paralisante: +Car na Iniciativa)", () => {
    const d = deriveCharacter(input({
      baseScores: car18,
      level: 1,
      grants: [{ type: "skillBonus", skill: "Iniciativa", value: { attr: "cha" } }],
    }));
    const semPoder = deriveCharacter(input({ baseScores: car18, level: 1 }));
    expect(d.skillModifiers["Iniciativa"] - semPoder.skillModifiers["Iniciativa"]).toBe(4);
  });

  it("capByLevel limita pelo nível (Insolência: +Car na Defesa, até o nível)", () => {
    const noNivel2 = deriveCharacter(input({
      baseScores: car18,
      level: 2,
      grants: [{ type: "defense", value: { attrCappedByLevel: "cha" } }],
    }));
    const base2 = deriveCharacter(input({ baseScores: car18, level: 2 }));
    // Car +4, mas o nível é 2 → soma 2.
    expect(noNivel2.defense - base2.defense).toBe(2);

    const noNivel9 = deriveCharacter(input({
      baseScores: car18,
      level: 9,
      grants: [{ type: "defense", value: { attrCappedByLevel: "cha" } }],
    }));
    const base9 = deriveCharacter(input({ baseScores: car18, level: 9 }));
    expect(noNivel9.defense - base9.defense).toBe(4);
  });

  it("soma o modificador no PV (Vitalidade das Fadas: +Car em PV)", () => {
    const d = deriveCharacter(input({
      baseScores: car18,
      grants: [{ type: "pv", value: { attr: "cha" } }],
    }));
    const semPoder = deriveCharacter(input({ baseScores: car18 }));
    expect(d.maxPv - semPoder.maxPv).toBe(4);
  });

  it("um grant adiado não deixa 0 residual no bônus plano da perícia", () => {
    // Antes o resolvedor gravava `skillBonusFlat[perícia] = 0` para o marcador,
    // um zero que nunca significou nada e sobrevivia à fusão de fontes. Hoje o
    // adiado vai só para skillAttrScalings, e a soma final é a mesma — este
    // teste prende as duas metades: nada no plano, tudo na escala.
    const r = resolveGrants(
      [{ type: "skillBonus", skill: "Iniciativa", value: { attr: "cha" } }],
      { level: 1 }
    );
    // O adiado é o próprio modificador, não um item de lista paralela — e vale
    // 0 enquanto não for fechado, para que ninguém o some por engano.
    expect(r.modifiers).toEqual([
      { target: T.skill("Iniciativa"), op: "add", value: { attr: "cha", capByLevel: false } },
    ]);
    expect(totalFor(r.modifiers, T.skill("Iniciativa"))).toBe(0);
    expect(totalFor(closeDeferred(r.modifiers, MODS_CHA4, 9), T.skill("Iniciativa"))).toBe(4);
  });
});

// ─── Fusão das fases: base + condicionais ativos ────────────────
//
// O pipeline resolve os grants fixos numa fase e os condicionais intrínsecos
// verdadeiros noutra, e as duas precisam virar UMA antes que qualquer total
// seja calculado. Enquanto essa fusão foi escrita à mão aqui — campo a campo,
// uma terceira cópia da regra que já existia no resolvedor e no merge — ela
// divergiu: a Defesa colapsava os baldes tipados de CADA fase antes de somar.
describe("bônus tipado não acumula entre a fase base e a condicional", () => {
  const escudo: ArmorPiece = { defenseBonus: 0, armorPenalty: 0, armorCategory: "escudo" };
  const mesmoTipo = (tipo: string): Grant[] => [
    { type: "defense", value: 2, bonusType: tipo },
    { type: "conditional", when: "empunhando-escudo", grants: [{ type: "defense", value: 3, bonusType: tipo }] },
  ];

  it("Defesa: dois bônus 'esquiva' de fases diferentes valem o maior, não a soma", () => {
    const com = deriveCharacter(input({ grants: mesmoTipo("esquiva"), equippedShield: escudo }));
    const sem = deriveCharacter(input({ equippedShield: escudo }));
    // Era +5 (2 + 3): cada fase colapsava o seu balde antes de somar.
    expect(com.defense - sem.defense).toBe(3);
  });

  it("Defesa: tipos DIFERENTES continuam somando", () => {
    const grants: Grant[] = [
      { type: "defense", value: 2, bonusType: "esquiva" },
      { type: "conditional", when: "empunhando-escudo", grants: [{ type: "defense", value: 3, bonusType: "armadura" }] },
    ];
    const com = deriveCharacter(input({ grants, equippedShield: escudo }));
    const sem = deriveCharacter(input({ equippedShield: escudo }));
    expect(com.defense - sem.defense).toBe(5);
  });

  it("perícia: mesma regra, que ali já estava certa", () => {
    const grants: Grant[] = [
      { type: "skillBonus", skill: "Percepção", value: 2, bonusType: "esquiva" },
      { type: "conditional", when: "empunhando-escudo", grants: [{ type: "skillBonus", skill: "Percepção", value: 3, bonusType: "esquiva" }] },
    ];
    const com = deriveCharacter(input({ grants, equippedShield: escudo }));
    const sem = deriveCharacter(input({ equippedShield: escudo }));
    expect(com.skillModifiers["Percepção"] - sem.skillModifiers["Percepção"]).toBe(3);
  });

  it("o condicional inativo não contribui nada", () => {
    const semEscudo = deriveCharacter(input({ grants: mesmoTipo("esquiva") }));
    const nada = deriveCharacter(input());
    expect(semEscudo.defense - nada.defense).toBe(2);
  });
});

// ─── Condição de homebrew, sem PR no motor ──────────────────────
//
// Este é o teto que o predicado derrubou. Antes, `conditional.when` era uma
// chave que indexava CONDITIONS: um criador de conteúdo que quisesse "vale se
// você usa escudo E é nível 5+" não tinha como dizer isso — precisava que
// alguém adicionasse a chave ao registry do app. Num motor cujo propósito
// declarado é ser data-driven, isso é um teto baixo.
describe("condição declarada como predicado (homebrew)", () => {
  const escudo: ArmorPiece = { defenseBonus: 0, armorPenalty: 0, armorCategory: "escudo" };
  // Uma condição que NÃO existe no vocabulário do app, escrita só como dado.
  const poderCaseiro: Grant[] = [
    {
      type: "conditional",
      when: { all: [{ equipped: "escudo" }, { levelAtLeast: 5 }] },
      grants: [{ type: "defense", value: 3 }],
    },
  ];

  it("soma quando as duas metades valem", () => {
    const d = deriveCharacter(input({ grants: poderCaseiro, level: 5, equippedShield: escudo }));
    const base = deriveCharacter(input({ level: 5, equippedShield: escudo }));
    expect(d.defense - base.defense).toBe(3);
  });

  it("não soma se faltar o escudo", () => {
    const d = deriveCharacter(input({ grants: poderCaseiro, level: 5 }));
    expect(d.defense).toBe(deriveCharacter(input({ level: 5 })).defense);
  });

  it("não soma se faltar o nível", () => {
    const d = deriveCharacter(input({ grants: poderCaseiro, level: 4, equippedShield: escudo }));
    const base = deriveCharacter(input({ level: 4, equippedShield: escudo }));
    expect(d.defense - base.defense).toBe(0);
  });

  it("um predicado nunca vira bônus situacional — o motor sabe avaliá-lo", () => {
    const d = deriveCharacter(input({ grants: poderCaseiro, level: 5, equippedShield: escudo }));
    expect(d.situationalBonuses).toHaveLength(0);
  });

  it("sobrevive a JSON — é dado, não código", () => {
    // O caminho real de um homebrew: arquivo, banco ou API.
    const viaJson = JSON.parse(JSON.stringify(poderCaseiro)) as Grant[];
    const d = deriveCharacter(input({ grants: viaJson, level: 5, equippedShield: escudo }));
    const base = deriveCharacter(input({ level: 5, equippedShield: escudo }));
    expect(d.defense - base.defense).toBe(3);
  });

  it("condição que depende de outro poder (hasAbility)", () => {
    const grants: Grant[] = [
      { type: "ability", abilityId: "esquiva" },
      {
        type: "conditional",
        when: { all: [{ hasAbility: "esquiva" }, { attrAtLeast: { attr: "dex", value: 2 } }] },
        grants: [{ type: "skillBonus", skill: "Reflexos", value: 2 }],
      },
    ];
    const destro = { str: 10, dex: 14, con: 10, int: 10, wis: 10, cha: 10 }; // DES +2
    const com = deriveCharacter(input({ grants, baseScores: destro }));
    const sem = deriveCharacter(input({ baseScores: destro }));
    expect(com.skillModifiers["Reflexos"] - sem.skillModifiers["Reflexos"]).toBe(2);
  });
});

// ─── Catálogo de habilidades por derivação ──────────────────────
//
// A união ABILITY_DEFS + catálogo de poderes é montada uma vez e guardada por
// catálogo. Era remontada a cada derivação e custava 15,7 ms — 94% do custo
// total, um quadro inteiro por clique de toggle. Estes testes prendem o que o
// cache não pode quebrar: catálogos diferentes não se misturam, e trocar de
// catálogo entre derivações é visto.
describe("catálogo de poderes injetado", () => {
  const poder = (id: string, pv: number) => ({
    id,
    name: id,
    category: "general" as const,
    prerequisites: [],
    grants: [{ type: "pv" as const, base: pv }],
  });

  it("expande os grants de um poder do catálogo injetado", () => {
    const catalogo = [poder("caseiro-a", 7)];
    const d = deriveCharacter(input({
      grants: [{ type: "ability", abilityId: "caseiro-a" }],
      powerCatalog: catalogo as never,
    }));
    expect(d.maxPv - deriveCharacter(input()).maxPv).toBe(7);
  });

  it("dois catálogos distintos não vazam um no outro", () => {
    const a = [poder("so-no-a", 5)];
    const b = [poder("so-no-b", 3)];
    const usandoA = deriveCharacter(input({
      grants: [{ type: "ability", abilityId: "so-no-b" }],
      powerCatalog: a as never,
    }));
    const usandoB = deriveCharacter(input({
      grants: [{ type: "ability", abilityId: "so-no-b" }],
      powerCatalog: b as never,
    }));
    const nada = deriveCharacter(input()).maxPv;
    expect(usandoA.maxPv).toBe(nada);      // o poder não existe no catálogo A
    expect(usandoB.maxPv - nada).toBe(3);  // existe no B
  });

  it("sem catálogo, as habilidades de raça/classe continuam valendo", () => {
    // O cache guarda também o caso "nenhum catálogo", e ele não pode vir vazio.
    const d = deriveCharacter(input({ grants: [{ type: "ability", abilityId: "duro-como-pedra" }], level: 5 }));
    expect(d.maxPv).toBeGreaterThan(deriveCharacter(input({ level: 5 })).maxPv);
  });

  it("um id de poder chamado como propriedade de Object resolve pelo catálogo", () => {
    // Ids vêm de dado, e dado pode chamar um poder de "toString". O mapa tem
    // protótipo nulo por precaução; medido, hoje isso não é load-bearing (o
    // resolvedor só lê `.grants`, que a função herdada não tem, então a busca
    // falharia de forma segura de qualquer jeito). O teste prende o
    // comportamento, não a implementação.
    const d = deriveCharacter(input({
      grants: [{ type: "ability", abilityId: "toString" }],
      powerCatalog: [poder("toString", 4)] as never,
    }));
    expect(d.maxPv - deriveCharacter(input()).maxPv).toBe(4);
  });
});

// ─── Conteúdo de fora do repositório ────────────────────────────
//
// O motor se descreve como resolvedor puro: o que existe no mundo é ENTRADA,
// não algo que ele saiba de cor. Isso valia para poderes e não valia para
// itens, magias e perícias, que eram fixos nas constantes do módulo — então
// homebrew de item não tinha por onde entrar, mesmo com o contexto do
// resolvedor já sabendo recebê-lo.
describe("catálogos injetados", () => {
  const base = () => input({ level: 3 });

  it("item de homebrew fica disponível para uma escolha de item", () => {
    const catalogoCaseiro = {
      "Adaga Cintilante": {
        name: "Adaga Cintilante",
        category: "weapon" as const,
        weight: 0.5,
        price: "50 T$",
        equipSlot: "mainHand" as const,
        description: "Uma adaga de homebrew.",
        weaponCategory: "simples" as const,
      },
    };
    const grants: Grant[] = [
      { type: "itemChoice", choiceId: "hb:arma", filter: { itemCategory: ["weapon"] }, quantity: 1, label: "Sua arma" },
    ];
    const d = deriveCharacter({ ...base(), grants, itemCatalog: catalogoCaseiro as never });
    const pendente = d.pendingChoices.find((c) => c.choiceId === "hb:arma");
    expect(pendente?.options.map((o) => (o.type === "item" ? o.itemId : ""))).toEqual(["Adaga Cintilante"]);
  });

  it("sem injeção, vale o catálogo do livro — e ele é grande", () => {
    const grants: Grant[] = [
      { type: "itemChoice", choiceId: "hb:arma", filter: { itemCategory: ["weapon"] }, quantity: 1, label: "Sua arma" },
    ];
    const d = deriveCharacter({ ...base(), grants });
    const pendente = d.pendingChoices.find((c) => c.choiceId === "hb:arma");
    expect(pendente!.options.length).toBeGreaterThan(10);
  });

  it("injetar substitui, não soma — de onde veio cada efeito continua rastreável", () => {
    // Se o motor unisse o catálogo do livro com o injetado por conta própria,
    // ninguém saberia dizer se uma opção veio do livro ou do homebrew. Quem
    // quiser os dois junta antes de chamar.
    const grants: Grant[] = [
      { type: "itemChoice", choiceId: "hb:arma", filter: { itemCategory: ["weapon"] }, quantity: 1, label: "Sua arma" },
    ];
    const d = deriveCharacter({ ...base(), grants, itemCatalog: {} as never });
    expect(d.pendingChoices.find((c) => c.choiceId === "hb:arma")?.options).toEqual([]);
  });
});

// ─── De onde veio cada efeito ───────────────────────────────────
//
// `source` existia só para grants expandidos de dentro de uma habilidade. Numa
// ficha real isso deixava metade dos modificadores anônimos — os que vêm
// direto da raça, da classe, do item —, e o `breakdown` não conseguia explicar
// a Defesa. Rotular as fontes na coleta fecha esse buraco.
describe("fonte de cada modificador", () => {
  const anao = {
    id: "r1", name: "Anão", description: "", strBonus: 0, dexBonus: 0, conBonus: 2,
    intBonus: 0, wisBonus: 1, chaBonus: -1, specialAbilities: [], flexibleAttrCount: 0,
    restrictedAttrs: [], supplementSource: "Livro Básico", creatureType: "Humanoide", size: "Médio",
  } as unknown as Parameters<typeof collectGrantSources>[0]["race"];

  it("coleta as fontes com nome e domínio", () => {
    const fontes = collectGrantSources({ race: anao });
    expect(fontes).toHaveLength(1);
    expect(fontes[0].label).toBe("Anão");
    expect(fontes[0].kind).toBe("race");
    expect(fontes[0].grants.length).toBeGreaterThan(0);
  });

  it("nenhum modificador fica anônimo", () => {
    const d = deriveCharacter(input({
      grants: [],
      grantSources: collectGrantSources({ race: anao }),
      level: 5,
    }));
    const anonimos = d.resolved.modifiers.filter((m) => !m.source);
    expect(anonimos).toEqual([]);
  });

  it("a habilidade vence a fonte: o jogador quer ler o poder, não a raça", () => {
    // "Duro como Pedra" é mais informativo que "Anão" para explicar +7 PV.
    const d = deriveCharacter(input({
      grants: [],
      grantSources: collectGrantSources({ race: anao }),
      level: 5,
    }));
    const dePv = d.resolved.modifiers.filter((m) => m.target === T.pv);
    expect(dePv.length).toBeGreaterThan(0);
    expect(dePv.every((m) => m.source !== "Anão")).toBe(true);
  });

  it("o grant solto da raça leva o nome dela", () => {
    const d = deriveCharacter(input({
      grants: [],
      grantSources: collectGrantSources({ race: anao }),
    }));
    const con = d.resolved.modifiers.find((m) => m.target === T.attribute("con"));
    expect(con?.source).toBe("Anão");
  });

  it("rotular não muda conta nenhuma — é a lei do homomorfismo no pipeline", () => {
    // Resolver por fonte e fundir tem que dar o MESMO que resolver tudo junto.
    // Se não desse, o rótulo teria virado semântica, e aí a ficha mudaria de
    // valor só por passar a saber de onde veio cada coisa.
    const fontes = collectGrantSources({ race: anao });
    const achatado = fontes.flatMap((f) => f.grants);
    const porFonte = deriveCharacter(input({ grants: [], grantSources: fontes, level: 7 }));
    const junto = deriveCharacter(input({ grants: achatado, level: 7 }));

    expect(porFonte.defense).toBe(junto.defense);
    expect(porFonte.maxPv).toBe(junto.maxPv);
    expect(porFonte.displacement).toEqual(junto.displacement);
    expect(porFonte.skillModifiers).toEqual(junto.skillModifiers);
    expect(porFonte.resistances).toEqual(junto.resistances);
  });

  it("breakdown explica a Defesa parcela a parcela", () => {
    const d = deriveCharacter(input({
      grants: [
        { type: "defense", value: 1 },
        { type: "defense", value: 3, bonusType: "esquiva" },
        { type: "defense", value: 2, bonusType: "esquiva" },
      ],
      level: 3,
    }));
    const partes = breakdown(closeDeferred(d.resolved.modifiers, d.modifiers, 3), T.defense);
    // O +2 perdeu o empate por tipo com o +3 e por isso NÃO aparece: o
    // breakdown lista o que está no total, não o que foi declarado.
    expect(partes.map((p) => p.value).sort()).toEqual([1, 3]);
  });
});

// ─── A explicação chega à ficha ─────────────────────────────────
describe("defenseParts — a composição da Defesa, parcela a parcela", () => {
  it("cada efeito vira uma linha com o nome da sua fonte", () => {
    const d = deriveCharacter(input({
      grants: [{ type: "ability", abilityId: "esquiva" }],
      powerCatalog: ALL_POWERS,
      level: 3,
    }));
    // "esquiva" é o id; o jogador lê o nome.
    expect(d.defenseParts.map((p) => p.label)).toContain("Esquiva");
  });

  it("a soma das parcelas é o `other` do breakdown", () => {
    // Se divergissem, o tooltip mostraria linhas que não fecham com o total —
    // pior que não mostrar nada.
    const d = deriveCharacter(input({
      grants: [
        { type: "defense", value: 1 },
        { type: "defense", value: 3, bonusType: "esquiva" },
        { type: "defense", value: 2, bonusType: "armadura-natural" },
      ],
    }));
    const soma = d.defenseParts.reduce((n, p) => n + p.value, 0);
    expect(soma).toBe(d.defenseBreakdown.other);
  });

  it("o perdedor de um empate por tipo não aparece — ele não está no total", () => {
    const d = deriveCharacter(input({
      grants: [
        { type: "defense", value: 3, bonusType: "esquiva" },
        { type: "defense", value: 2, bonusType: "esquiva" },
      ],
    }));
    expect(d.defenseParts).toHaveLength(1);
    expect(d.defenseParts[0].value).toBe(3);
    expect(d.defenseParts[0].bonusType).toBe("esquiva");
    expect(d.defenseBreakdown.other).toBe(3);
  });

  it("fonte sem rótulo cai em 'Outros' em vez de mostrar um id cru", () => {
    const d = deriveCharacter(input({ grants: [{ type: "defense", value: 2 }] }));
    expect(d.defenseParts[0].label).toBe("Outros");
  });

  it("sem efeito de grant, não há parcela nenhuma", () => {
    expect(deriveCharacter(input()).defenseParts).toEqual([]);
  });
});
