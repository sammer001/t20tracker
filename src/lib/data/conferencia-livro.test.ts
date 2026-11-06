// Pontos conferidos contra o Livro Básico (capítulos Raças, Origens e Deuses)
// que já divergiram uma vez do catálogo — para não voltarem.
import { describe, it, expect } from "vitest";
import { ABILITY_DEFS } from "./abilities";
import { DIVINDADES, DIVINDADE_BY_ID } from "./divindades";
import { ORIGIN_BY_ID } from "../constants/origins";
import { selectableGods } from "../engine/devotion";

type Choice = { type: "choice"; options: { type: string; skill?: string; abilityId?: string }[] };
const opcoes = (origemId: string) =>
  (ORIGIN_BY_ID[origemId].grants!.find((g) => g.type === "choice") as unknown as Choice).options.map(
    (o) => o.skill ?? o.abilityId
  );

describe("raças", () => {
  it("elemento de ar é eletricidade (Qareen e Golem)", () => {
    const json = JSON.stringify([ABILITY_DEFS["resistencia-elemental"], ABILITY_DEFS["fonte-elemental"]]);
    expect(json).toContain("eletricidade");
    expect(json).not.toContain("trovao");
  });

  it("Golem: deslocamento 6m ignora armadura e carga, e tem penalidade de armadura –2", () => {
    const g = ABILITY_DEFS["chassi"].grants ?? [];
    expect(g).toContainEqual({ type: "movement", mode: "walk", value: 6, ignoreLoadPenalty: true });
    expect(g.filter((x) => x.type === "skillBonus" && x.value === -2).length).toBeGreaterThan(0);
  });

  it("Hynne: dano com funda e armas de arremesso sobe um passo", () => {
    expect((ABILITY_DEFS["arremessador"].grants ?? []).filter((g) => g.type === "damageStep")).toHaveLength(2);
  });

  it("Tatuagem Mística aceita magia de qualquer tradição", () => {
    const choice = ABILITY_DEFS["tatuagem-mistica"].grants![0] as { query: Record<string, unknown> };
    expect(choice.query.tradition).toBeUndefined();
  });
});

describe("origens", () => {
  it("benefícios batem com a tabela do livro", () => {
    expect(opcoes("curandeiro")).toEqual(["Cura", "Vontade", "medicina", "medico-de-campo", "veneficio"]);
    expect(opcoes("fazendeiro")).toEqual([
      "Adestramento", "Cavalgar", "Ofício", "Sobrevivência", "agua-no-feijao", "ginete",
    ]);
    expect(opcoes("forasteiro")).toEqual(["Cavalgar", "Pilotagem", "Sobrevivência", "cultura-exotica", "lobo-solitario"]);
    expect(opcoes("acolito")).toContain("medicina");
    expect(opcoes("criminoso")).not.toContain("combate-defensivo");
  });
});

describe("deuses", () => {
  it("nenhum deus ficou com texto de livro em branco", () => {
    expect(DIVINDADES.filter((d) => d.completeness === "placeholder").map((d) => d.id)).toEqual([]);
  });

  it("Tenebra usa adaga; Khalmyr aceita anões e aggelus; Tanna-Toh aceita golens", () => {
    expect(DIVINDADE_BY_ID["tenebra"].armaPreferida).toBe("Adaga");
    expect(DIVINDADE_BY_ID["khalmyr"].devotos.races).toEqual(expect.arrayContaining(["anao", "suraggel aggelus"]));
    expect(DIVINDADE_BY_ID["tanna-toh"].devotos.races).toContain("golem");
  });

  it("Aharadak aceita qualquer raça e classe", () => {
    const ctx = { raceSlug: "anao", classSlugs: ["guerreiro"] } as Parameters<typeof selectableGods>[0];
    expect(selectableGods(ctx, DIVINDADES).map((d) => d.id)).toContain("aharadak");
  });
});
