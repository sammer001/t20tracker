import { DIVINDADES } from "../src/lib/data/divindades";
import { CREATION_ITEMS } from "../src/lib/constants/items";
const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
const byNorm = new Map(Object.values(CREATION_ITEMS).filter(i => i.category === "weapon").map(i => [norm(i.name), i.name]));
for (const d of DIVINDADES) {
  const hit = byNorm.get(norm(d.armaPreferida));
  console.log(`${hit ? "OK " : "!! "} ${d.id.padEnd(14)} "${d.armaPreferida}" -> ${hit ?? "SEM MATCH"}`);
}
