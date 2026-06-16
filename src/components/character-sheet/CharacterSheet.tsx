"use client";

import { useState } from "react";
import { useCharacterStore } from "../../store/character-store";
import { CharacterCreationForm, type RaceOption, type ClassOption } from "./CharacterCreationForm";
import { CharacterWizard } from "./CharacterWizard";
import { CharacterSheetView } from "./CharacterSheetView";

export type { RaceOption, ClassOption };

interface CharacterSheetProps {
  races: RaceOption[];
  classes: ClassOption[];
}

export function CharacterSheet({ races, classes }: CharacterSheetProps) {
  const character = useCharacterStore((s) => s.character);
  const [phase, setPhase] = useState<"create" | "wizard" | "sheet">("create");

  if (phase === "wizard" && character) {
    return <CharacterWizard onComplete={() => setPhase("sheet")} />;
  }

  if (phase === "create" || !character) {
    return (
      <CharacterCreationForm
        races={races}
        classes={classes}
        onCreated={() => setPhase("wizard")}
      />
    );
  }

  return <CharacterSheetView />;
}
