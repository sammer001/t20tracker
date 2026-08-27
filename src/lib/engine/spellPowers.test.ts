// ============================================================
// TESTES — poderes que ENSINAM uma magia
// ============================================================
// Orar (Paladino), Truque Mágico (Ladino) e os Conhecimento Mágico tinham
// `grants: []`: o jogador escolhia o poder e não ganhava magia nenhuma. E,
// mesmo com a magia concedida, nada na ficha lia `grantedSpells` — o Paladino
// ainda via "esta classe não conjura magias".

import { describe, it, expect } from "vitest";
import { deriveCharacter } from "./character";
import { ALL_POWERS } from "../data/powers";
import { SPELLS } from "../constants/spells";
import type { Grant, ResolvedChoices } from "../../types/grants";

const NIVEL_2 = "classe-poder-nivel-2";

function derive(
  powerId: string,
  extra: ResolvedChoices = {},
  opts: { level?: number; classe?: string; progressao?: boolean } = {}
) {
  const level = opts.level ?? 6;
  return deriveCharacter({
    baseScores: { str: 12, dex: 12, con: 12, int: 14, wis: 14, cha: 14 },
    level,
    pmClasses: [{ pmPerLevel: 3, level }],
    pmAttr: "wis",
    grants: [
      {
        type: "choice",
        choiceId: NIVEL_2,
        pick: 1,
        options: [],
        query: { entity: "power", category: ["class"], sourceClasses: [opts.classe ?? "paladino"] },
      } as Grant,
    ],
    resolvedChoices: { [NIVEL_2]: [{ type: "ability", abilityId: powerId }], ...extra },
    trainedSkills: new Set(),
    inventory: [],
    tibares: 0,
    hasMochila: false,
    powerCatalog: ALL_POWERS,
    ...(opts.progressao
      ? {
          spellProgression: {
            atributoChave: "wis" as const,
            conhecidasPorNivel: { 1: 2 },
            circuloMaxPorNivel: { 1: 1, 5: 2 },
          },
        }
      : {}),
  });
}

describe("Orar (Paladino)", () => {
  it("cobra a escolha de uma magia divina de 1º círculo", () => {
    const d = derive("paladino-orar");
    const escolha = d.pendingChoices.find((c) => c.choiceId.endsWith("paladino-orar:magia"));
    expect(escolha, "a escolha da magia precisa ser cobrada").toBeDefined();
    expect(escolha!.pick).toBe(1);
    // Só magias divinas (ou "ambas") de 1º círculo entram na lista.
    for (const opt of escolha!.options) {
      expect(opt.type).toBe("spell");
      const sp = SPELLS.find((s) => s.id === (opt as { spellId: string }).spellId)!;
      expect(sp.circle).toBe(1);
      expect(["divina", "ambas"]).toContain(sp.tradition);
    }
    expect(escolha!.options.length).toBeGreaterThan(0);
  });

  it("a magia escolhida entra na ficha como divina, conjurada com Sabedoria", () => {
    const escolhaId = `${NIVEL_2}/paladino-orar:magia`;
    const alvo = SPELLS.find((s) => s.circle === 1 && (s.tradition === "divina" || s.tradition === "ambas"))!;
    const d = derive("paladino-orar", {
      [escolhaId]: [{ type: "spell", spellId: alvo.id, castingAttr: "wis", divine: true }],
    });
    expect(d.resolved.grantedSpells).toContain(alvo.id);
    expect(d.hasDivineSpellcasting).toBe(true);
    expect(d.spellCastingAttr[alvo.id]).toBe("wis");
    expect(d.pendingChoices.map((c) => c.choiceId)).not.toContain(escolhaId);
  });

  it("é repetível: cada aquisição pede a sua própria magia", () => {
    const nivel = (lvl: number): Grant => ({
      type: "choice",
      choiceId: `classe-poder-nivel-${lvl}`,
      pick: 1,
      options: [],
      query: { entity: "power", category: ["class"], sourceClasses: ["paladino"] },
    });
    const d = deriveCharacter({
      baseScores: { str: 12, dex: 12, con: 12, int: 12, wis: 14, cha: 14 },
      level: 8,
      pmClasses: [{ pmPerLevel: 3, level: 8 }],
      pmAttr: "wis",
      grants: [nivel(4), nivel(8)],
      resolvedChoices: {
        "classe-poder-nivel-4": [{ type: "ability", abilityId: "paladino-orar" }],
        "classe-poder-nivel-8": [{ type: "ability", abilityId: "paladino-orar" }],
      },
      trainedSkills: new Set(),
      inventory: [],
      tibares: 0,
      hasMochila: false,
      powerCatalog: ALL_POWERS,
    });
    const pendentes = d.pendingChoices.map((c) => c.choiceId);
    expect(pendentes).toContain("classe-poder-nivel-4/paladino-orar:magia");
    expect(pendentes).toContain("classe-poder-nivel-8/paladino-orar:magia");
  });
});

describe("Truque Mágico (Ladino)", () => {
  it("oferece magias ARCANAS de 1º círculo", () => {
    const d = derive("ladino-truque-magico", {}, { classe: "ladino" });
    const escolha = d.pendingChoices.find((c) => c.choiceId.endsWith("ladino-truque-magico:magia"))!;
    expect(escolha).toBeDefined();
    for (const opt of escolha.options) {
      const sp = SPELLS.find((s) => s.id === (opt as { spellId: string }).spellId)!;
      expect(sp.circle).toBe(1);
      expect(["arcana", "ambas"]).toContain(sp.tradition);
    }
  });
});

describe("Conhecimento Mágico — 'qualquer círculo que possa lançar'", () => {
  it("o teto de círculo acompanha a progressão da classe", () => {
    const ate1 = derive("clerigo-conhecimento-magico", {}, { classe: "clerigo", level: 1, progressao: true });
    const ate2 = derive("clerigo-conhecimento-magico", {}, { classe: "clerigo", level: 6, progressao: true });
    const circulos = (d: ReturnType<typeof derive>) =>
      new Set(
        d.pendingChoices
          .find((c) => c.choiceId.endsWith("clerigo-conhecimento-magico:magias"))!
          .options.map((o) => SPELLS.find((s) => s.id === (o as { spellId: string }).spellId)!.circle)
      );
    expect([...circulos(ate1)].every((c) => c <= 1)).toBe(true);
    expect([...circulos(ate2)].some((c) => c === 2)).toBe(true);
    expect([...circulos(ate2)].every((c) => c <= 2)).toBe(true);
  });

  it("pede DUAS magias de uma vez", () => {
    const d = derive("clerigo-conhecimento-magico", {}, { classe: "clerigo", progressao: true });
    const escolha = d.pendingChoices.find((c) =>
      c.choiceId.endsWith("clerigo-conhecimento-magico:magias")
    )!;
    expect(escolha.pick).toBe(2);
  });
});
