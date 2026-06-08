"use client";

import dynamic from "next/dynamic";
import type { RaceOption, ClassOption } from "./CharacterSheet";

const CharacterSheet = dynamic(
  () =>
    import("./CharacterSheet").then((mod) => ({ default: mod.CharacterSheet })),
  {
    ssr: false,
    loading: () => <div className="min-h-screen bg-canvas" />,
  }
);

interface Props {
  races: RaceOption[];
  classes: ClassOption[];
}

export function CharacterSheetLoader({ races, classes }: Props) {
  return <CharacterSheet races={races} classes={classes} />;
}
