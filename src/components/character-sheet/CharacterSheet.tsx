"use client";

import { useState } from "react";
import { CharacterWizard } from "./CharacterWizard";
import { CharacterSheetView } from "./CharacterSheetView";
import type { RaceOption, ClassOption } from "../../lib/character/buildCharacter";

export type { RaceOption, ClassOption };

interface CharacterSheetProps {
  races: RaceOption[];
  classes: ClassOption[];
}

export function CharacterSheet({ races, classes }: CharacterSheetProps) {
  const [done, setDone] = useState(false);

  if (!done) {
    return <CharacterWizard races={races} classes={classes} onComplete={() => setDone(true)} />;
  }
  return <CharacterSheetView />;
}
