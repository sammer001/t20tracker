// ============================================================
// CHECK — poder que promete número precisa entregar Grant
// ============================================================
//
// Um poder cuja descrição diz "+2 em Atletismo", "+3m no deslocamento",
// "+2 na Defesa" ou "redução de corte 2" tem de emitir o Grant correspondente,
// senão o jogador escolhe o poder e a ficha não muda — foi exatamente isso que
// aconteceu com Atlético (o +3m morria no resolvedor) e com dezenas de poderes
// de origem que tinham `grants: []`.
//
// O que este check NÃO cobre: mecânica ativa (gasta PM, exige uma ação) e
// efeito narrativo. Esses estão na allowlist abaixo, cada um por um motivo —
// o vocabulário de grants ainda não expressa "gasta 1 PM para X até o fim da
// cena". Ao fechar um desses, remova a linha da allowlist.
//
// Uso: npm run check:poderes

import { ALL_POWERS } from "../src/lib/data/powers";
import type { Grant } from "../src/types/grants";
import { DEITY_WEAPON } from "../src/types/grants";
import { ACCEPTED_POWER_GRANT_GAPS } from "./power-grant-gaps.allow";

// O que a árvore de grants ENTREGA: os tipos usados e, junto, os coringas de
// escopo de arma (DEITY_WEAPON) — as regras abaixo checam contra este mesmo
// conjunto, seja um tipo de grant, seja um coringa.
function grantTypes(grants: Grant[], acc = new Set<string>()): Set<string> {
  for (const g of grants) {
    acc.add(g.type);
    if ("weaponNames" in g && g.weaponNames?.includes(DEITY_WEAPON)) acc.add(DEITY_WEAPON);
    if (g.type === "grantBundle" || g.type === "conditional") grantTypes(g.grants, acc);
    if (g.type === "choice") grantTypes(g.options, acc);
  }
  return acc;
}

interface Rule {
  id: string;
  // Promessa numérica no texto do poder.
  promises: RegExp;
  // Grant que entrega essa promessa (qualquer um da lista serve).
  delivers: string[];
  label: string;
}

const RULES: Rule[] = [
  {
    id: "skill",
    // "+1 em Sabedoria" é ATRIBUTO, não perícia — o grant certo é `attribute`.
    // Sem a exclusão, todo poder que sobe atributo caía nesta regra.
    promises: new RegExp(
      `\\+\\d+\\s+em\\s+(?!(?:${["Força", "Destreza", "Constituição", "Inteligência", "Sabedoria", "Carisma"].join("|")})\\b)[A-ZÀ-Ú]`
    ),
    delivers: ["skillBonus", "skillAttrScaling", "attributeSwap"],
    label: "bônus em perícia sem skillBonus",
  },
  {
    id: "movement",
    promises: /deslocamento[^.]*\+\d|\+\d+[,.]?\d*\s?m[^a-zà-ú][^.]*deslocamento/i,
    delivers: ["movement"],
    label: "deslocamento sem movement",
  },
  {
    id: "defense",
    promises: /\+\d+\s+(?:na|de)\s+Defesa/,
    delivers: ["defense"],
    label: "Defesa sem defense",
  },
  {
    id: "resistance",
    promises: /redução de (?:dano |corte|impacto|perfuração|fogo|frio|ácido|eletricidade|luz|trevas|essência)/i,
    delivers: ["resistance"],
    label: "redução de dano sem resistance",
  },
  {
    id: "deity-weapon",
    // O nome da arma só existe em tempo de execução: quem promete efeito "na
    // arma preferida da divindade" tem de escopar pelo coringa DEITY_WEAPON,
    // senão o poder ou não faz nada ou vale para arma errada.
    promises: /arma (?:preferida|favorita) (?:da|de sua) divindade/i,
    delivers: [DEITY_WEAPON],
    label: "arma preferida da divindade sem escopo DEITY_WEAPON",
  },
  {
    id: "spell-learning",
    // "Aprende (e pode lançar) uma magia": sem um choice de magia, o poder é
    // escolhido e o personagem não ganha magia nenhuma — foi o caso de Orar.
    promises: /aprende\b[^.]*\bmagias?\b/i,
    delivers: ["spell", "choice"],
    label: "aprende magia sem choice/grant de magia",
  },
  {
    id: "carry",
    promises: /limite de carga aumenta|\+\d+ espaços/i,
    delivers: ["carryCapacity"],
    label: "espaços de carga sem carryCapacity",
  },
];

let failed = false;
const novos: string[] = [];

for (const power of ALL_POWERS) {
  const types = grantTypes(power.grants);
  for (const rule of RULES) {
    if (!rule.promises.test(power.description)) continue;
    if (rule.delivers.some((t) => types.has(t))) continue;
    const key = `${power.id}::${rule.id}`;
    if (ACCEPTED_POWER_GRANT_GAPS.has(key)) continue;
    novos.push(`  ${power.id} (${power.name}) — ${rule.label}\n    "${power.description.slice(0, 140)}"`);
    failed = true;
  }
}

// Allowlist podre (poder removido/renomeado, ou lacuna já fechada) também é
// erro: senão a lista cresce e ninguém a limpa.
const idsExistentes = new Set(ALL_POWERS.map((p) => p.id));
const podres = [...ACCEPTED_POWER_GRANT_GAPS].filter((key) => {
  const [id, ruleId] = key.split("::");
  const power = ALL_POWERS.find((p) => p.id === id);
  if (!idsExistentes.has(id)) return true;
  const rule = RULES.find((r) => r.id === ruleId);
  if (!rule || !power) return true;
  // Lacuna fechada: o poder já entrega o grant, ou não promete mais o número.
  const types = grantTypes(power.grants);
  return rule.delivers.some((t) => types.has(t)) || !rule.promises.test(power.description);
});

if (novos.length) {
  console.error("[poderes] poder promete número sem Grant correspondente:\n");
  console.error(novos.join("\n"));
  console.error(
    "\nOu emita o Grant, ou registre a lacuna em scripts/power-grant-gaps.allow.ts " +
      "com o motivo (mecânica ativa/narrativa)."
  );
}

if (podres.length) {
  failed = true;
  console.error(
    `\n[poderes] allowlist desatualizada — remova de scripts/power-grant-gaps.allow.ts:\n  ${podres.join("\n  ")}`
  );
}

if (failed) process.exit(1);
console.log(`[poderes] OK — ${ALL_POWERS.length} poderes conferidos, ${ACCEPTED_POWER_GRANT_GAPS.size} lacunas aceitas.`);
