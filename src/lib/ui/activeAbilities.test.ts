// Todo poder ATIVO precisa ser ligável em algum lugar: os grants dele só
// entram na derivação com o toggle ligado, e a UI de toggles só enxergava
// ABILITY_DEFS. Mira Apurada, En Garde, Touché, Investida Destruidora, Chave e
// Vindicação ficavam inertes — escolhidos na ficha, sem efeito nenhum.

import { describe, it, expect } from "vitest";
import { activeDefOf, activeTogglesFor } from "./activeAbilities";
import { ALL_POWERS } from "../data/powers";

const COMBATE = new Set(["attackBonus", "damageBonus", "damageDice", "damageStep", "critModifier"]);

describe("activeDefOf", () => {
  it("acha habilidade ativa do catálogo de habilidades", () => {
    expect(activeDefOf("ladino-ataque-furtivo")?.name).toBeTruthy();
  });

  it("acha poder ativo do catálogo de poderes", () => {
    expect(activeDefOf("mira-apurada")?.name).toBe("Mira Apurada");
  });

  it("passiva não vira toggle", () => {
    expect(activeDefOf("atletico")).toBeNull();
  });

  it("id desconhecido é null", () => {
    expect(activeDefOf("nao-existe")).toBeNull();
  });
});

describe("activeTogglesFor", () => {
  it("filtra pelas famílias de grant pedidas", () => {
    const ids = ["mira-apurada", "atletico"];
    expect(activeTogglesFor(ids, COMBATE).map((c) => c.id)).toEqual(["mira-apurada"]);
    expect(activeTogglesFor(ids, new Set(["healing"]))).toEqual([]);
  });

  it("todo poder ativo do catálogo é alcançável por alguma família", () => {
    const familias = new Set([
      ...COMBATE, "skillBonus", "healing", "defense", "movement", "resistance",
      "attribute", "attributeChoice",
    ]);
    for (const p of ALL_POWERS.filter((x) => x.activation === "active")) {
      expect(activeTogglesFor([p.id], familias), p.id).toHaveLength(1);
    }
  });
});
