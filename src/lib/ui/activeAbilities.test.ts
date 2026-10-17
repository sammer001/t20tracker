// Todo poder ATIVO precisa ser ligável em algum lugar: os grants dele só
// entram na derivação com o toggle ligado, e a UI de toggles só enxergava
// ABILITY_DEFS. Mira Apurada, En Garde, Touché, Investida Destruidora, Chave e
// Vindicação ficavam inertes — escolhidos na ficha, sem efeito nenhum.

import { describe, it, expect } from "vitest";
import {
  activeDefOf,
  activeTogglesFor,
  temOndeLigar,
  ALL_TOGGLE_GRANTS,
  COMBAT_TOGGLE_GRANTS,
} from "./activeAbilities";
import { ALL_POWERS } from "../data/powers";

const COMBATE = COMBAT_TOGGLE_GRANTS;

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
    // Exatamente o que a UI expõe — nem um tipo a mais, senão o teste passa
    // com uma família que nenhuma tela renderiza.
    const familias = ALL_TOGGLE_GRANTS;
    for (const p of ALL_POWERS.filter((x) => x.activation === "active")) {
      expect(activeTogglesFor([p.id], familias), p.id).toHaveLength(1);
    }
  });
});

// ─── Poder ativo da Forja ───────────────────────────────────────
// A ficha guarda a cópia do poder; sem passar as cópias, o toggle não
// aparecia e o poder ativo homebrew nunca valia.
describe("poder ativo da Forja", () => {
  const extras = {
    "forja:x": {
      def: {
        id: "forja:x", name: "Golpe Trovejante", description: "", category: "combat" as const,
        prerequisites: [], activation: "active" as const,
        grants: [{ type: "damageBonus" as const, source: { flat: 2 } }],
      },
    },
  };

  it("é encontrado pelas cópias da ficha", () => {
    expect(activeDefOf("forja:x")).toBeNull();
    expect(activeDefOf("forja:x", extras)?.name).toBe("Golpe Trovejante");
  });

  it("aparece no painel da família dele", () => {
    expect(activeTogglesFor(["forja:x"], COMBATE, extras).map((c) => c.id)).toEqual(["forja:x"]);
  });
});

describe("temOndeLigar", () => {
  it("efeito de combate ou perícia tem botão; PV sozinho não", () => {
    expect(temOndeLigar([{ type: "defense", value: 2 }])).toBe(true);
    expect(temOndeLigar([{ type: "conditional", when: { levelAtLeast: 2 }, grants: [{ type: "skillBonus", skill: "Luta", value: 1 }] }])).toBe(true);
    expect(temOndeLigar([{ type: "pv", value: 5 }])).toBe(false);
  });
});
