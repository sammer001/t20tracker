import { describe, it, expect } from "vitest";
import { computeStepStatus, stepsToRevert, type CreationStepId } from "./creationFlow";

const STEPS: CreationStepId[] = ["identity", "race", "class", "attributes", "origin"];

describe("computeStepStatus", () => {
  it("marca done < current, current, e locked > maxReached", () => {
    const r = computeStepStatus(STEPS, 2, 2);
    expect(r.map((s) => s.status)).toEqual(["done", "done", "current", "locked", "locked"]);
  });
  it("etapas <= maxReached porém != current ficam done (revisitáveis)", () => {
    const r = computeStepStatus(STEPS, 1, 3);
    expect(r.map((s) => s.status)).toEqual(["done", "current", "done", "done", "locked"]);
  });
});

describe("stepsToRevert", () => {
  const hasCommitment = (id: CreationStepId) => id === "class" || id === "attributes";
  it("ao pular pra trás, reverte de current-1 até target, só com commitment", () => {
    expect(stepsToRevert(STEPS, 4, 1, hasCommitment)).toEqual(["attributes", "class"]);
  });
  it("sem commitment no intervalo, lista vazia", () => {
    expect(stepsToRevert(STEPS, 4, 3, hasCommitment)).toEqual([]);
  });
  it("alvo >= current (não é voltar) → vazio", () => {
    expect(stepsToRevert(STEPS, 1, 3, hasCommitment)).toEqual([]);
  });
});
