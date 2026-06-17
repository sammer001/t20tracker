export type CreationStepId =
  | "identity" | "race" | "class"
  | "class-abilities" | "devotion" | "attributes" | "skills"
  | "origin" | "inventory" | "spellbook";

export type StepStatus = "done" | "current" | "locked";

export function computeStepStatus(
  steps: CreationStepId[],
  currentIndex: number,
  maxReached: number
): { id: CreationStepId; status: StepStatus }[] {
  return steps.map((id, i) => ({
    id,
    status: i === currentIndex ? "current" : i <= maxReached ? "done" : "locked",
  }));
}

export function stepsToRevert(
  steps: CreationStepId[],
  currentIndex: number,
  targetIndex: number,
  hasCommitment: (id: CreationStepId) => boolean
): CreationStepId[] {
  if (targetIndex >= currentIndex) return [];
  const out: CreationStepId[] = [];
  for (let i = currentIndex - 1; i > targetIndex; i--) {
    if (hasCommitment(steps[i])) out.push(steps[i]);
  }
  return out;
}
