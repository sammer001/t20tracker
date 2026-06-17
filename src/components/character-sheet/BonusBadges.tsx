import type { RaceOption } from "../../lib/character/buildCharacter";

const ATTR_KEYS = ["strBonus", "dexBonus", "conBonus", "intBonus", "wisBonus", "chaBonus"] as const;
const ATTR_DISPLAY: Record<(typeof ATTR_KEYS)[number], string> = {
  strBonus: "FOR", dexBonus: "DES", conBonus: "CON",
  intBonus: "INT", wisBonus: "SAB", chaBonus: "CAR",
};

type HasBonuses = Pick<RaceOption, "strBonus" | "dexBonus" | "conBonus" | "intBonus" | "wisBonus" | "chaBonus">;

export function BonusBadges({ entity }: { entity: HasBonuses }) {
  const badges = ATTR_KEYS.filter((k) => entity[k] !== 0);
  if (badges.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {badges.map((key) => (
        <span key={key} className="text-[10px] font-sans font-semibold bg-surface border border-line text-brand rounded px-2 py-0.5">
          {ATTR_DISPLAY[key]} {entity[key] > 0 ? "+" : ""}{entity[key]}
        </span>
      ))}
    </div>
  );
}
