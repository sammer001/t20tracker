// ============================================================
// TESTES — cobertura dos grupos de arma usados por poderes
// ============================================================
// Um `weaponGroup` que nenhuma arma satisfaz é um bônus morto: o poder aparece
// na ficha, promete "+2 com armas de fogo", e a rolagem ignora. Estes testes
// varrem cada grant do catálogo de poderes e exigem que todo grupo
// referenciado case com pelo menos uma arma. `unarmed` e `natural` não são
// item de catálogo: casam com as armas virtuais, cobertas no último bloco.

import { describe, it, expect } from "vitest";
import {
  BASE_UNARMED_DICE,
  bestDice,
  naturalWeaponItems,
  unarmedWeapon,
  weaponInGroup,
} from "./weaponBonuses";
import { CREATION_ITEMS } from "../constants/items";
import type { CreationItemDef } from "../constants/items";
import { ALL_POWERS } from "../data/powers";
import { GRANTED_POWERS } from "../data/grantedPowers";
import { ABILITY_DEFS } from "../data/abilities";
import type { Grant } from "../../types/grants";

const WEAPONS: CreationItemDef[] = Object.values(CREATION_ITEMS).filter(
  (i) => i.category === "weapon"
);

const armasNo = (grupo: string) => WEAPONS.filter((w) => weaponInGroup(w, grupo)).map((w) => w.name);

// Não são item de catálogo (ninguém compra um punho), então a varredura por
// CREATION_ITEMS não os acha. Têm alvo de rolagem próprio — as armas virtuais
// de weaponBonuses.ts — cobertas no bloco "armas virtuais" mais abaixo.
const SEM_ITEM = new Set(["unarmed", "natural"]);

// Coleta recursiva de todo weaponGroup citado em grants de poder/habilidade.
function coletaGrupos(grants: Grant[] | undefined, out: Set<string>): void {
  for (const g of grants ?? []) {
    if ("weaponGroup" in g && typeof g.weaponGroup === "string") out.add(g.weaponGroup);
    if (g.type === "grantBundle") coletaGrupos(g.grants, out);
    if (g.type === "conditional") coletaGrupos(g.grants, out);
    if (g.type === "choice") coletaGrupos(g.options, out);
  }
}

const GRUPOS_USADOS = (() => {
  const out = new Set<string>();
  for (const p of ALL_POWERS) coletaGrupos(p.grants, out);
  for (const p of GRANTED_POWERS) coletaGrupos(p.grants, out);
  for (const a of Object.values(ABILITY_DEFS)) coletaGrupos(a.grants, out);
  return [...out].sort();
})();

describe("grupos de arma referenciados por poderes", () => {
  it("existe pelo menos um grupo em uso (a varredura não voltou vazia)", () => {
    expect(GRUPOS_USADOS.length).toBeGreaterThan(5);
  });

  for (const grupo of GRUPOS_USADOS) {
    if (SEM_ITEM.has(grupo)) continue;
    it(`"${grupo}" casa com pelo menos uma arma`, () => {
      expect(armasNo(grupo), `nenhuma arma no grupo "${grupo}"`).not.toEqual([]);
    });
  }
});

describe("grupos derivados", () => {
  it("light-melee = corpo a corpo leve ou ágil, sem armas à distância", () => {
    const nomes = armasNo("light-melee");
    expect(nomes).toContain("Adaga");
    expect(nomes).toContain("Espada Curta"); // leve
    expect(nomes).toContain("Florete"); // ágil
    expect(nomes).not.toContain("Pistola"); // leve, mas à distância
    expect(nomes).not.toContain("Montante");
  });

  it("melee-thrown inclui a azagaia (arremessada) e exclui arco/besta", () => {
    const nomes = armasNo("melee-thrown");
    expect(nomes).toContain("Azagaia");
    expect(nomes).toContain("Espada Longa");
    expect(nomes).not.toContain("Arco Longo");
    expect(nomes).not.toContain("Besta Pesada");
  });

  it("disparo é o oposto: arco/besta/funda/fogo, sem arremesso", () => {
    const nomes = armasNo("disparo");
    expect(nomes).toEqual(
      expect.arrayContaining(["Arco Curto", "Arco Longo", "Besta Leve", "Funda", "Mosquete"])
    );
    expect(nomes).not.toContain("Azagaia");
    expect(nomes).not.toContain("Lança");
  });

  it("duas-maos vem do trait, não de uma lista paralela", () => {
    expect(armasNo("duas-maos")).toContain("Montante");
    expect(armasNo("duas-maos")).not.toContain("Adaga");
  });
});

describe("grupos escritos no item", () => {
  it("azagaias-lancas-tridentes tem exatamente as três armas nomeadas pelo poder", () => {
    expect(armasNo("azagaias-lancas-tridentes").sort()).toEqual(["Azagaia", "Lança", "Tridente"]);
  });

  // Lista fechada: toda arma da seção "Armas de Fogo" do catálogo entra aqui,
  // porque é o alvo de qualquer poder que prometa bônus "com armas de fogo".
  it("firearms tem todas as armas de fogo do catálogo", () => {
    expect(armasNo("firearms").sort()).toEqual([
      "Canhão Portátil",
      "Garrucha",
      "Mosquete",
      "Pistola",
      "Sifão Cáustico",
    ]);
  });

  it("katana só a katana", () => {
    expect(armasNo("katana")).toEqual(["Katana"]);
  });

  it("axes-and-hammers cobre machados, martelos e picareta", () => {
    const nomes = armasNo("axes-and-hammers");
    expect(nomes).toEqual(
      expect.arrayContaining(["Machado Grande", "Machadinha", "Martelo de Guerra", "Picareta"])
    );
  });
});

describe("armas virtuais (punho e armas naturais)", () => {
  it("o punho cobre o grupo unarmed — e tambem melee, para somar Forca", () => {
    const punho = unarmedWeapon();
    expect(weaponInGroup(punho, "unarmed")).toBe(true);
    expect(weaponInGroup(punho, "melee")).toBe(true);
    expect(weaponInGroup(punho, "melee-thrown")).toBe(true);
    expect(weaponInGroup(punho, "natural")).toBe(false);
  });

  it("a arma natural cobre o grupo natural, nao o unarmed", () => {
    const [mordida] = naturalWeaponItems([{ name: "Mordida", damage: "1d4 cort" }]);
    expect(weaponInGroup(mordida, "natural")).toBe(true);
    expect(weaponInGroup(mordida, "unarmed")).toBe(false);
    expect(weaponInGroup(mordida, "melee")).toBe(true);
  });

  it("punho sem poder usa o dado base de T20", () => {
    expect(unarmedWeapon().damage).toBe(`${BASE_UNARMED_DICE} impacto`);
  });

  it("poder que declara dado melhor vence a base", () => {
    // Estilo Desarmado: "seus ataques desarmados causam 1d6".
    expect(unarmedWeapon(["1d6"]).damage).toBe("1d6 impacto");
  });

  it("arma natural preserva o perfil de critico declarado", () => {
    const [m] = naturalWeaponItems([
      { name: "Mordida", damage: "1d4 cort", critMultiplier: 2 },
    ]);
    expect(m.critMultiplier).toBe(2);
    expect(m.name).toBe("Mordida");
  });
});

describe("bestDice", () => {
  it("mais faces vence", () => {
    expect(bestDice(["1d4", "1d6"])).toBe("1d6");
  });

  it("empate de faces: mais dados vence", () => {
    expect(bestDice(["1d6", "2d6"])).toBe("2d6");
  });

  it("nunca fica abaixo da base", () => {
    expect(bestDice([])).toBe(BASE_UNARMED_DICE);
    expect(bestDice(["1d2"])).toBe(BASE_UNARMED_DICE);
  });
});
