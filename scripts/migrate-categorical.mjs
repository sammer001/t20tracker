// ============================================================
// MIGRAÇÃO CATEGÓRICA — cores DE IDENTIDADE (escola de magia, domínio de
// divindade, linhagem) ficam fora dos tokens semânticos: a variedade de matiz
// é informação (distingue categorias). Aqui só INVERTEMOS a escala escura →
// clara, preservando o matiz, para casar a direção "cards claros".
//   node scripts/migrate-categorical.mjs [--apply]
// ============================================================
import { readFileSync, writeFileSync } from "node:fs";

const APPLY = process.argv.includes("--apply");

const FILES = [
  "src/lib/constants/spells.ts",
  "src/lib/data/divindades/index.ts",
  "src/components/character-sheet/ClassAbilitiesManager.tsx",
  "src/components/character-sheet/DevotionSelection.tsx",
];

// Matizes categóricos (allowlist) — neutros (gray/zinc/slate) NÃO entram.
const HUES = "amber|teal|orange|pink|red|cyan|purple|green|sky|violet|emerald|blue|rose|fuchsia|indigo";

// Mapa determinístico (util:shade[/op]) → shade claro. Opacidade é descartada.
const MAP = {
  "bg:950/20": "50", "bg:950/30": "50", "bg:950/70": "100",
  "bg:900/30": "100", "bg:900/40": "100", "bg:900/50": "100",
  "bg:900/60": "100", "bg:900": "100",
  "border:900/50": "200", "border:800/50": "200", "border:800": "300",
  "border:700/70": "400", "border:700": "300", "border:600/70": "400",
  "border:600": "400", "border:500/40": "500", "border:500": "500",
  "border:400": "500",
  "ring:400/50": "300", "ring:300/50": "300",
  "text:300": "700", "text:200": "700",
};

const RE = new RegExp(
  `((?:[a-z-]+:)?)(bg|border|text|ring)-(${HUES})-(\\d{2,3})(\\/\\d{1,3})?`,
  "g"
);

let total = 0;
for (const file of FILES) {
  const src = readFileSync(file, "utf8");
  let count = 0;
  const out = src.replace(RE, (m, variant, util, hue, shade, op = "") => {
    const key = `${util}:${shade}${op}`;
    const light = MAP[key];
    if (!light) return m; // fora do padrão conhecido → intacto
    count++;
    return `${variant}${util}-${hue}-${light}`;
  });
  if (count) {
    total += count;
    console.log(`  ${String(count).padStart(3)}×  ${file}`);
    if (APPLY && out !== src) writeFileSync(file, out, "utf8");
  }
}
console.log(`\n${APPLY ? "APPLIED" : "DRY-RUN"} · ${total} átomos de cor categórica → claro`);
