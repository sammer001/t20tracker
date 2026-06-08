// ============================================================
// MIGRAÇÃO DE COR — classes Tailwind arbitrárias (#hex) → tokens semânticos
// ------------------------------------------------------------
// Só toca em classes no formato `util-[#hex]` (com variantes/opacidade
// opcionais). Hex cru em dados (`color: '#abc'`) NÃO casa o padrão e fica
// intacto. O papel (bg/border/text) vem do prefixo da utility; a família de
// cor vem do HSL. Dark→light é automático: cada hex tem papel consistente.
//
//   node scripts/migrate-colors.mjs            (dry-run: só relatório)
//   node scripts/migrate-colors.mjs --apply    (grava as mudanças)
// ============================================================
import { readFileSync, writeFileSync } from "node:fs";
import { globSync } from "node:fs";

const APPLY = process.argv.includes("--apply");

// ── HSL ───────────────────────────────────────────────────────
function hexToRgb(h) {
  h = h.replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  if (h.length === 8) h = h.slice(0, 6);
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0; const l = (max + min) / 2; const d = max - min;
  if (d) {
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      default: h = (r - g) / d + 4;
    }
    h *= 60;
  }
  return [h, s, l];
}

// ── Papel da utility ──────────────────────────────────────────
const BG_UTILS = new Set(["bg", "from", "to", "via"]);
const BORDER_UTILS = new Set(["border", "ring", "outline", "divide", "shadow"]);
// resto (text, fill, stroke, caret, decoration, accent) = foreground

// ── Classificador (util, hex, temVarianteDeEstado) → token ────
function tokenFor(util, hex, hasState) {
  const [h, s, l] = rgbToHsl(...hexToRgb(hex));
  const role = BG_UTILS.has(util) ? "bg" : BORDER_UTILS.has(util) ? "border" : "text";

  // Placeholder nunca deve clarear (senão some no input claro).
  if (util === "placeholder") return "inkSoft";

  // Ouro/âmbar VIVO (accent): saturado e em faixa média de luz. Exclui cremes
  // claros (#e8dcc8, s baixa) que são TEXTO primário, não cor de marca.
  const goldBright = h >= 18 && h <= 62 && s >= 0.48 && l >= 0.4 && l <= 0.72;
  const green = h >= 70 && h <= 175 && s >= 0.2;
  const red = (h >= 330 || h <= 17) && s >= 0.3;
  const arcane = h >= 185 && h < 330 && s >= 0.16; // azul/roxo

  if (role === "bg") {
    if (goldBright) return hasState ? "brandDark" : "brand"; // fill selecionado/ação
    if (green || red || arcane) return "surface2"; // achata painel colorido → card claro
    if (l < 0.1) return "canvas";
    if (l < 0.16) return "surface";
    return "surface2";
  }
  if (role === "border") {
    if (goldBright) return "brand";
    if (green && l >= 0.28) return "ok";
    if (red && l >= 0.25) return "pv";
    if (arcane && l >= 0.25) return "pmInk";
    return "line";
  }
  // text / foreground
  if (goldBright) return "brand";
  if (green && l >= 0.3) return "ok";
  if (red && l >= 0.3) return "pv";
  if (arcane && l >= 0.3) return "pmInk";
  // Só os quase-pretos (l<0.10) são texto SOBRE um fill claro (botão dourado) →
  // viram claros. Marrons escuros (#4a3a2a) são texto esmaecido → inkSoft.
  if (l < 0.1) return "surface";
  if (l < 0.62) return "inkSoft";
  return "ink";
}

// ── Varredura ─────────────────────────────────────────────────
const files = [
  ...globSync("src/components/**/*.tsx"),
  ...globSync("src/app/**/*.tsx"),
];

// util-[#hex] com variantes (hover:, sm:, group-hover:…) e /opacidade opcionais
const RE =
  /((?:[a-z][a-z-]*:)*)(bg|text|border|ring|from|to|via|fill|stroke|placeholder|divide|outline|decoration|caret|accent|shadow)-\[#([0-9a-fA-F]{3,8})\](\/\d{1,3})?/g;
const STATE = /(hover|active|focus|focus-visible|group-hover|disabled):/;

const decisions = new Map(); // "util:hex" -> {token, count}
let totalFile = {};

for (const file of files) {
  const src = readFileSync(file, "utf8");
  let count = 0;
  const out = src.replace(RE, (m, variants, util, hex, opacity = "") => {
    const hasState = STATE.test(variants || "");
    const token = tokenFor(util, "#" + hex, hasState);
    const key = `${util}-[#${hex.toLowerCase()}]${hasState ? " (hover)" : ""}`;
    const d = decisions.get(key) || { token, count: 0 };
    d.count++; decisions.set(key, d);
    count++;
    return `${variants}${util}-${token}${opacity}`;
  });
  if (count) {
    totalFile[file] = count;
    if (APPLY && out !== src) writeFileSync(file, out, "utf8");
  }
}

// ── Relatório ─────────────────────────────────────────────────
console.log(APPLY ? "APPLIED\n" : "DRY-RUN (use --apply para gravar)\n");
console.log("Mapeamento (classe original → token):");
const rows = [...decisions.entries()].sort((a, b) => b[1].count - a[1].count);
for (const [key, d] of rows) {
  console.log(`  ${String(d.count).padStart(4)}×  ${key.padEnd(34)} → ${d.token}`);
}
console.log("\nPor arquivo:");
for (const [f, c] of Object.entries(totalFile).sort((a, b) => b[1] - a[1])) {
  console.log(`  ${String(c).padStart(4)}×  ${f}`);
}
const total = Object.values(totalFile).reduce((a, b) => a + b, 0);
console.log(`\nTotal: ${total} substituições em ${Object.keys(totalFile).length} arquivos · ${decisions.size} mapeamentos distintos`);
