// ============================================================
// TESTES — Suraggel (Aggelus / Sulfure) como duas linhas de raça
// ============================================================
// A raça Suraggel virou duas linhas no seed do banco ("Suraggel Aggelus" /
// "Suraggel Sulfure") porque o schema `Race` é flat e não modela a escolha
// de linhagem em tempo de jogo — ver docs/racas-gaps-engine.md P0#13/#14.
// Este teste tranca: (1) resolveRaceGrants resolve as DUAS linhagens pro
// grant list correto (não mais um `choice` em runtime); (2) a elegibilidade
// de devoção usa o slug completo ("suraggel aggelus"/"suraggel sulfure"),
// não os tokens soltos antigos ("aggelus"/"sulfure"/"suraggel").

import { describe, it, expect } from "vitest";
import { resolveRaceGrants } from "./raceGrants";
import { isGodSelectable } from "../engine/devotion";
import { TENEBRA } from "../data/divindades/tenebra";
import { AZGHER } from "../data/divindades/pantheon";
import type { Race } from "../../types/index";

function fakeRace(name: string): Race {
  return {
    id: "r", name, description: "", strBonus: 0, dexBonus: 0, conBonus: 0,
    intBonus: 0, wisBonus: 0, chaBonus: 0, specialAbilities: [],
    flexibleAttrCount: 0, restrictedAttrs: [], supplementSource: "Livro Básico",
    creatureType: "Humanoide", size: "Médio",
  } as unknown as Race;
}

describe("Suraggel Aggelus / Suraggel Sulfure — grants por linhagem (sem choice em runtime)", () => {
  it("Suraggel Aggelus resolve heranca-divina + Sab+2/Car+1 + luz-sagrada:aggelus", () => {
    const grants = resolveRaceGrants(fakeRace("Suraggel Aggelus"));
    expect(grants).toContainEqual({ type: "ability", abilityId: "heranca-divina" });
    expect(grants).toContainEqual({ type: "attribute", attr: "wis", value: 2 });
    expect(grants).toContainEqual({ type: "attribute", attr: "cha", value: 1 });
    expect(grants).toContainEqual({ type: "ability", abilityId: "luz-sagrada:aggelus" });
    // sem nó 'choice' — a linhagem já foi decidida ao escolher a raça, não em jogo
    expect(grants.some((g) => g.type === "choice")).toBe(false);
  });

  it("Suraggel Sulfure resolve heranca-divina + Des+2/Int+1 + sombras-profanas:sulfure", () => {
    const grants = resolveRaceGrants(fakeRace("Suraggel Sulfure"));
    expect(grants).toContainEqual({ type: "ability", abilityId: "heranca-divina" });
    expect(grants).toContainEqual({ type: "attribute", attr: "dex", value: 2 });
    expect(grants).toContainEqual({ type: "attribute", attr: "int", value: 1 });
    expect(grants).toContainEqual({ type: "ability", abilityId: "sombras-profanas:sulfure" });
  });

  it("Aggelus e Sulfure não colidem no mesmo bônus de atributo", () => {
    const aggelus = resolveRaceGrants(fakeRace("Suraggel Aggelus"));
    const sulfure = resolveRaceGrants(fakeRace("Suraggel Sulfure"));
    expect(aggelus).not.toContainEqual({ type: "attribute", attr: "dex", value: 2 });
    expect(sulfure).not.toContainEqual({ type: "attribute", attr: "wis", value: 2 });
  });
});

describe("Elegibilidade de devoção usa o slug completo da linhagem", () => {
  it("Tenebra aceita suraggel sulfure (abissal), não suraggel aggelus (celestial)", () => {
    expect(isGodSelectable(TENEBRA, { raceSlug: "suraggel sulfure", classSlugs: [] })).toBe(true);
    expect(isGodSelectable(TENEBRA, { raceSlug: "suraggel aggelus", classSlugs: [] })).toBe(false);
  });

  it("Azgher aceita suraggel aggelus (celestial/solar)", () => {
    expect(isGodSelectable(AZGHER, { raceSlug: "suraggel aggelus", classSlugs: [] })).toBe(true);
  });

  it("tokens soltos antigos ('aggelus'/'sulfure'/'suraggel') não casam mais com nada", () => {
    expect(isGodSelectable(TENEBRA, { raceSlug: "suraggel", classSlugs: [] })).toBe(false);
    expect(isGodSelectable(AZGHER, { raceSlug: "aggelus", classSlugs: [] })).toBe(false);
  });
});
