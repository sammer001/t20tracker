// ============================================================
// CI: pendências de conteúdo (ver docs/content-gaps.md)
// ============================================================
// 1) Nenhuma entrada com pendência MECÂNICA pode estar marcada `complete`.
// 2) Nenhum `TODO` novo (fora da allowlist abaixo) pode aparecer em src/lib.
// Rodar: npx tsx scripts/check-content-completeness.ts

import { readFileSync, readdirSync, statSync } from "fs";
import { join } from "path";

// Entradas com pendência MECÂNICA conhecida (afetam cálculo) — se alguém
// marcar `completeness: "complete"` nelas sem de fato corrigir o valor, o
// script falha. Chave = "arquivo::id-ou-nome" (o mesmo id/name usado no dado).
const KNOWN_MECHANICAL_GAPS = new Set([
  "src/lib/constants/companions.ts::Cavalo",
  "src/lib/constants/companions.ts::Pônei",
  "src/lib/constants/companions.ts::Pônei de Guerra",
  "src/lib/constants/companions.ts::Trobo",
  "src/lib/constants/companions.ts::Cavalo de Guerra",
  "src/lib/constants/companions.ts::Carroça",
  "src/lib/constants/companions.ts::Bote",
  "src/lib/constants/companions.ts::Cão de Guarda",
]);

// TODOs de comentário (`//`) que ficam de propósito — já rastreados em outro
// doc (docs/poderes-gaps-engine.md, docs/itens-gaps-engine.md) ou são notas
// de schema (sobre o campo, não sobre uma entrada de dado). Formato:
// "arquivo::trecho-literal-da-linha".
const ALLOWLISTED_TODOS = new Set([
  "src/lib/constants/spells.ts::descricao: string; // TODO: conteúdo do livro",
  'src/lib/constants/spells.ts::description?: string;       // legado/fallback — TODO: migrar p/ resumida+completa',
  "src/lib/data/abilities.ts::// Conteúdo de livro fica como TODO — esta entrega é só schema/motor.",
  'src/lib/data/abilities.ts::description: string;         // TODO: conteúdo do livro',
  "src/lib/data/abilities.ts::// Anão). A penalidade de armadura -2 em si não tem grant: fica como TODO.",
  "src/lib/data/abilities.ts::// doença/fadiga/sangramento e a regra de não-cura NÃO têm grant — TODO.",
  'src/lib/data/abilities.ts::// ponytail: cura PV ao sofrer dano do elemento escolhido — sem grant tipo, TODO',
  'src/lib/data/abilities.ts::// ponytail: opção "habilidade de outra raça" não modelável estaticamente — TODO',
  "src/lib/data/abilities.ts::// doença/fadiga/sangramento, cura-causa-dano e trevas-cura: sem grant — TODO.",
  '// TODO: { type:"spell", spellId:"comando" },',
  '// TODO: { type:"spell", spellId:"despedacar" },',
  "src/lib/data/abilities.ts::// ponytail: tamanho Minúsculo sem grant size; imunidade a queda sem damageType; voo 12m c/ custo 1 PM/rodada fora do escopo — TODO",
  "src/lib/data/grantedPowers.ts::// TODO em powers/magic.ts:foco-em-magia). Converter só a parte \"pode",
  "src/lib/data/powers/magic.ts::// escolha acima registra o alvo, mas o –1 PM por-spell ainda não é aplicado. TODO.",
  "src/lib/data/powers/combat.ts::// até o engine ganhar o vocabulário (ver comentários `// ponytail: ... — TODO`).",
  "src/lib/data/powers/combat.ts::// só cobre excesso de carga, não armadura; grant type novo (ignoreArmorPenalty) — TODO.",
  // Itens abstratos de origem: escopo da Tarefa 3 desta sessão (docs/content-gaps.md).
  "src/lib/constants/origins.ts::// TODO: \"Uma arma simples corpo a corpo\" é abstrato — depende de catálogo de armas. — precisa de flag 'corpo a corpo'/melee no modelo de item (hoje só simples/marcial).",
  "src/lib/constants/origins.ts::// TODO: \"Uma arma simples aprimorada\" é abstrato — depende de catálogo de armas. — precisa de qualidade 'aprimorada' no modelo de item.",
  "src/lib/constants/origins.ts::// TODO: \"ferramenta de trabalho aprimorada\" é abstrato — precisa de qualidade 'aprimorada' no modelo de item.",
  "src/lib/constants/origins.ts::// TODO: \"Uma arma exótica\" ainda é uma string abstrata — vira um grant de",
  "src/lib/constants/origins.ts::// TODO: a arma (marcial/exótica) é abstrata — depende de catálogo de armas. — parte marcial é expressável; 'exótica' precisa de categoria/tag nova.",
  "src/lib/constants/origins.ts::// TODO: \"ferramenta pesada\" é abstrato (mesmas estatísticas de maça/lança à escolha) — depende de catálogo de armas.",
  // Fixture de teste, não conteúdo do jogo.
  'src/lib/ui/pickerOptions.test.ts::powers: [{ id: "sortudo", name: "Sortudo", description: "// TODO: preencher", category: "destiny", prerequisites: [], grants: [] }],',
]);

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) walk(full, out);
    else if (entry.endsWith(".ts") || entry.endsWith(".tsx")) out.push(full);
  }
  return out;
}

function toPosix(p: string): string {
  return p.replace(/\\/g, "/");
}

let failed = false;

// ── Check 2: TODO novo fora da allowlist ──────────────────────────────
const files = walk(join(process.cwd(), "src", "lib"));
for (const file of files) {
  const rel = toPosix(file).split("src/lib").pop();
  const relPath = "src/lib" + rel;
  const lines = readFileSync(file, "utf8").split("\n");
  for (const line of lines) {
    // Só comentários `//` contam como pendência rastreável — ignora "TODO"
    // como valor de string (ex.: sentinela de placeholder em catalogCards.ts).
    const commentIdx = line.indexOf("//");
    // Um marcador de pendência é `TODO:` ou `TODO(...)`. A palavra solta não
    // basta: este projeto é comentado em português, onde "TODO componente" e
    // "TODOS os" são texto corrente — e eram acusados como pendência nova,
    // deixando o check vermelho por prosa.
    if (commentIdx === -1 || !/\bTODO\s*[:(]/.test(line.slice(commentIdx))) continue;
    const key1 = `${relPath}::${line.trim()}`;
    const key2 = line.trim();
    if (ALLOWLISTED_TODOS.has(key1) || ALLOWLISTED_TODOS.has(key2)) continue;
    console.error(`[content-completeness] TODO novo fora da allowlist em ${relPath}:\n  ${line.trim()}`);
    failed = true;
  }
}

// ── Check 1: pendência mecânica marcada como "complete" ───────────────
for (const gap of KNOWN_MECHANICAL_GAPS) {
  const [relPath, name] = gap.split("::");
  const content = readFileSync(join(process.cwd(), relPath), "utf8");
  const idx = content.indexOf(`"${name}"`);
  if (idx === -1) continue; // entrada renomeada/removida — não é o escopo deste check
  const snippet = content.slice(idx, content.indexOf("},", idx));
  if (/completeness:\s*"complete"/.test(snippet)) {
    console.error(`[content-completeness] ${relPath}::${name} tem pendência mecânica conhecida mas está marcada "complete"`);
    failed = true;
  }
}

if (failed) {
  console.error("\nVer docs/content-gaps.md.");
  process.exit(1);
} else {
  console.log("[content-completeness] OK");
}
