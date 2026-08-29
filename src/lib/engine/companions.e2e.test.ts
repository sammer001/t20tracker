import { describe, it, expect } from "vitest";
import { COMPANIONS } from "../constants/companions";
import { collectGrants, deriveCharacter, type DeriveInput } from "./character";

function baseInput(grants: ReturnType<typeof collectGrants> = []): DeriveInput {
  return {
    baseScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
    level: 1, pmClasses: [], pmAttr: "int",
    grants,
    resolvedChoices: {}, trainedSkills: new Set(),
    inventory: [], tibares: 0, hasMochila: false,
    equippedArmor: null, equippedShield: null, size: "Médio",
  };
}

describe("e2e: companion equipado concede bônus reativo", () => {
  it("Cão de Caça → +2 Percepção e +2 Sobrevivência via collectGrants", () => {
    const grants = collectGrants({ equippedCreationItems: [COMPANIONS["Cão de Caça"]] });
    const sem = deriveCharacter(baseInput());
    const com = deriveCharacter(baseInput(grants));
    expect(com.skillModifiers["Percepção"] - sem.skillModifiers["Percepção"]).toBe(2);
    expect(com.skillModifiers["Sobrevivência"] - sem.skillModifiers["Sobrevivência"]).toBe(2);
  });

  it("dois Cães de Caça (mesmo bonusType 'parceiro') NÃO somam — vale o maior", () => {
    const grants = collectGrants({
      equippedCreationItems: [COMPANIONS["Cão de Caça"], COMPANIONS["Cão de Caça"]],
    });
    const sem = deriveCharacter(baseInput());
    const com = deriveCharacter(baseInput(grants));
    expect(com.skillModifiers["Percepção"] - sem.skillModifiers["Percepção"]).toBe(2); // não 4
    expect(com.skillModifiers["Sobrevivência"] - sem.skillModifiers["Sobrevivência"]).toBe(2); // não 4
  });
});

// ─── Montaria: deslocamento só enquanto se cavalga ──────────────
//
// O grant de deslocamento da montaria era tipado (`bonusType: "montaria"`), e
// o pipeline nunca lia os bônus tipados de deslocamento — ficava inerte. Ao
// passar a lê-los, o cavalo passou a andar pelo cavaleiro o tempo todo, mesmo
// com o animal só amarrado ali na ficha.
//
// A correção é no DADO, não no pipeline: montaria concede sob a condição
// "montado", que é estado de cena (o jogador liga), como habilidade ativa.
describe("e2e: deslocamento de montaria", () => {
  const comCavalo = () => collectGrants({ equippedCreationItems: [COMPANIONS["Cavalo"]] });

  it("a pé, ter o cavalo não muda o deslocamento", () => {
    expect(deriveCharacter(baseInput(comCavalo())).displacement.walk).toBe(
      deriveCharacter(baseInput()).displacement.walk
    );
  });

  it("montado, o cavalo leva o cavaleiro a 15m", () => {
    const d = deriveCharacter({ ...baseInput(comCavalo()), montado: true });
    expect(d.displacement.walk).toBe(15);
  });

  it("montado sem montaria nenhuma não inventa deslocamento", () => {
    const d = deriveCharacter({ ...baseInput(), montado: true });
    expect(d.displacement.walk).toBe(deriveCharacter(baseInput()).displacement.walk);
  });

  it("duas montarias não somam — mesmo bonusType, vale a maior", () => {
    const duas = collectGrants({
      equippedCreationItems: [COMPANIONS["Cavalo"], COMPANIONS["Pônei"]],
    });
    // Cavalo +6, Pônei +4: 9 + 6, não 9 + 10.
    expect(deriveCharacter({ ...baseInput(duas), montado: true }).displacement.walk).toBe(15);
  });

  it("companheiro que não é montaria segue valendo sempre", () => {
    // A correção não pode ter condicionado o Cão de Caça junto.
    const cao = collectGrants({ equippedCreationItems: [COMPANIONS["Cão de Caça"]] });
    const com = deriveCharacter(baseInput(cao));
    const sem = deriveCharacter(baseInput());
    expect(com.skillModifiers["Percepção"] - sem.skillModifiers["Percepção"]).toBe(2);
  });

  it("toda montaria do catálogo é condicional — nenhuma ficou solta", () => {
    const montarias = Object.values(COMPANIONS).filter((c) => c.category === "mount");
    expect(montarias.length).toBeGreaterThan(0);
    for (const m of montarias) {
      const soltos = (m.grants ?? []).filter((g) => g.type === "movement");
      expect(soltos, m.name).toEqual([]);
    }
  });
});
