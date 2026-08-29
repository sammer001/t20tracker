// ============================================================
// TESTES — escolhas de item das origens (prosa → grant)
// ============================================================
// Invariantes que sustentam a conversão: toda escolha de item de origem
// resolve para uma lista NÃO vazia, é visível no picker e tem rótulo. Sem
// isto a escolha vira uma promessa que a UI não cumpre — que era exatamente
// o estado anterior (6 das 9 escolhas invisíveis).

import { describe, it, expect } from "vitest";
import { T, totalFor } from "../engine/modifiers";
import { ORIGINS } from "./origins";
import { CREATION_ITEMS, toCreationItem } from "./items";
import { SKILL_BY_NAME } from "./skills";
import { originGrants } from "../engine/character";
import { resolveGrants } from "../engine/grants";
import { shouldPickerHandle } from "../engine/claimedChoices";
import { resolveEntityQuery } from "../engine/queryResolver";
import { ALL_POWERS } from "../data/powers";
import type { PendingChoice } from "../../types/grants";

function itemChoicesOf(originId: string): PendingChoice[] {
  const origin = ORIGINS.find((o) => o.id === originId)!;
  const r = resolveGrants(originGrants(origin), {
    level: 1,
    resolvedChoices: {},
    itemCatalog: CREATION_ITEMS,
    powerCatalog: ALL_POWERS,
    skills: SKILL_BY_NAME,
  });
  return r.pendingChoices.filter((pc) => pc.options.some((g) => g.type === "item"));
}

// Origens cuja escolha de item era prosa em `grantedItems` antes desta conversão.
const CONVERTIDAS: Record<string, string> = {
  escravo: "escravo:arma",
  selvagem: "selvagem:arma",
  soldado: "soldado:arma",
  "membro-guilda": "membro-guilda:ferramenta",
  "heroi-campones": "heroi-campones:item-inicial",
  guarda: "guarda:armadura",
  taverneiro: "taverneiro:utensilio",
  pivete: "pivete:animal",
  herdeiro: "herdeiro:simbolo",
  gladiador: "gladiador:armadura",
  capanga: "capanga:marca",
};

describe("escolhas de item convertidas", () => {
  for (const [originId, choiceId] of Object.entries(CONVERTIDAS)) {
    it(`${originId} expõe ${choiceId} com opções reais`, () => {
      const pc = itemChoicesOf(originId).find((c) => c.choiceId === choiceId);
      expect(pc, choiceId).toBeDefined();
      expect(pc!.options.length, `${choiceId} resolveu vazio`).toBeGreaterThan(0);
      // Toda opção precisa existir no catálogo — itemId órfão vira card sem nome.
      for (const g of pc!.options) {
        if (g.type !== "item") continue;
        expect(CREATION_ITEMS[g.itemId], `${choiceId} → ${g.itemId}`).toBeDefined();
      }
    });
  }

  it("nenhuma origem deixou prosa de escolha em grantedItems", () => {
    // "T$" exclui o balde de valor livre ("um item de até T$ 100"), que não é
    // escolha de catálogo e sim tesouro inicial — ainda sem modelo na ficha.
    const prosa = ORIGINS.flatMap((o) =>
      o.grantedItems
        .filter((n) => / ou /.test(n) && !/T\$/.test(n))
        .map((n) => `${o.id} :: ${n}`)
    );
    expect(prosa).toEqual([]);
  });
});

describe("todas as escolhas de item das origens", () => {
  const todas = ORIGINS.flatMap((o) => itemChoicesOf(o.id));

  it("aparecem no picker", () => {
    const escondidas = todas.filter((pc) => !shouldPickerHandle(pc)).map((pc) => pc.choiceId);
    expect(escondidas).toEqual([]);
  });

  it("têm rótulo de apresentação", () => {
    const semLabel = todas.filter((pc) => !pc.label).map((pc) => pc.choiceId);
    expect(semLabel).toEqual([]);
  });

  it("os bichos de estimação não vazam para as queries de animal básico", () => {
    const amigo = todas.find((pc) => pc.choiceId === "amigo-dos-animais:item-inicial")!;
    const nomes = amigo.options.flatMap((g) => (g.type === "item" ? [g.itemId] : []));
    expect(nomes).not.toContain("Gato");
    expect(nomes).not.toContain("Rato");
  });
});

describe("Capanga — a marca da gangue", () => {
  function intimidacao(marca: PendingChoice["options"]) {
    const r = resolveGrants(originGrants(ORIGINS.find((o) => o.id === "capanga")!), {
      level: 1,
      resolvedChoices: { "capanga:marca": marca },
      itemCatalog: CREATION_ITEMS,
      powerCatalog: ALL_POWERS,
      skills: SKILL_BY_NAME,
    });
    return totalFor(r.modifiers, T.skill("Intimidação"));
  }

  // O ponto da modelagem: o bônus é da origem, não da marca. Se alguém mover o
  // grant para dentro do item, o adereço passa a exigir estar equipado e este
  // teste quebra.
  it("dá +2 em Intimidação com o adereço", () => {
    expect(intimidacao([{ type: "item", itemId: "Adereço de Gangue" }])).toBe(2);
  });

  it("dá o mesmo +2 com a tatuagem", () => {
    expect(intimidacao([{ type: "ability", abilityId: "tatuagem-de-gangue" }])).toBe(2);
  });
});

describe("itens exclusivos", () => {
  it("ficam fora de pool aberta (Herança do Herdeiro varre o catálogo por preço)", () => {
    const pool = resolveEntityQuery(
      { entity: "item", maxPrice: 1000 },
      { items: CREATION_ITEMS, powers: ALL_POWERS, skills: SKILL_BY_NAME }
    ).flatMap((g) => (g.type === "item" ? [g.itemId] : []));

    expect(pool).not.toContain("Rolo de Macarrão");
    expect(pool).not.toContain("Martelo de Carne");
    expect(pool).toContain("Couraça"); // a pool em si continua funcionando
  });

  it("continuam alcançáveis pela escolha nomeada do Taverneiro", () => {
    const pc = itemChoicesOf("taverneiro").find((c) => c.choiceId === "taverneiro:utensilio")!;
    const nomes = pc.options.flatMap((g) => (g.type === "item" ? [g.itemId] : []));
    expect(nomes).toEqual(["Rolo de Macarrão", "Martelo de Carne"]);
  });
});

describe("Gladiador — proficiência com a própria armadura concedida", () => {
  it("dá proficiência em armadura leve (Peitoral de Bronze/Armadura de Gladiador são leves)", () => {
    const r = resolveGrants(originGrants(ORIGINS.find((o) => o.id === "gladiador")!), {
      level: 1,
      resolvedChoices: {},
      itemCatalog: CREATION_ITEMS,
      powerCatalog: ALL_POWERS,
      skills: SKILL_BY_NAME,
    });
    expect(r.proficiencies.has("light-armor")).toBe(true);
  });
});

describe("trajes concedidos por origem", () => {
  it("são todos equipáveis (nenhum preso na mochila)", () => {
    const trajes = ORIGINS.flatMap((o) => o.grantedItems)
      .map((n) => toCreationItem(n, "x"))
      .filter((i) => CREATION_ITEMS[i.name] && /traje|roupa|veste|uniforme|avental|manto/i.test(i.name));

    expect(trajes.length).toBeGreaterThan(0);
    const presos = trajes.filter((i) => i.equipSlot === "none").map((i) => i.name);
    expect(presos).toEqual([]);
  });
});
