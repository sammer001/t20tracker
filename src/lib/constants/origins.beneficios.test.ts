// ============================================================
// TESTES — "ou um poder de categoria X à escolha" dentro do bloco de 2
// benefícios (não uma 3ª escolha separada)
// ============================================================
// T20: "Você escolhe dois benefícios da lista — duas perícias, dois
// poderes ou uma perícia e um poder." Guarda/Soldado/Capanga/Assistente de
// Laboratório/Gladiador tinham "um poder de combate/Tormenta à escolha"
// modelado como um choice `pick:1` SEPARADO do `:beneficios` `pick:2` —
// isso dava 3 escolhas no total, não 2. O fix junta a query no mesmo
// choice; estes testes travam essa contagem.

import { describe, it, expect } from "vitest";
import { ORIGINS } from "./origins";
import { CREATION_ITEMS } from "./items";
import { SKILL_BY_NAME } from "./skills";
import { originGrants } from "../engine/character";
import { resolveGrants } from "../engine/grants";
import { ALL_POWERS } from "../data/powers";
import type { PendingChoice } from "../../types/grants";

function pendingFor(originId: string): PendingChoice[] {
  const origin = ORIGINS.find((o) => o.id === originId)!;
  const r = resolveGrants(originGrants(origin), {
    level: 1,
    resolvedChoices: {},
    itemCatalog: CREATION_ITEMS,
    powerCatalog: ALL_POWERS,
    skills: SKILL_BY_NAME,
  });
  return r.pendingChoices;
}

const ORIGINS_WITH_CATEGORY_POWER: { id: string; category: string }[] = [
  { id: "assistente-de-laboratorio", category: "tormenta" },
  { id: "capanga", category: "combat" },
  { id: "gladiador", category: "combat" },
  { id: "guarda", category: "combat" },
  { id: "soldado", category: "combat" },
];

describe("poder de categoria à escolha entra no bloco de 2 benefícios, não é 3ª escolha", () => {
  for (const { id, category } of ORIGINS_WITH_CATEGORY_POWER) {
    it(`${id}: :beneficios tem pick 2 (perícias/poderes fixos + poder de ${category})`, () => {
      const pending = pendingFor(id);
      const beneficios = pending.find((p) => p.choiceId === `${id}:beneficios`);
      expect(beneficios, `${id}:beneficios não apareceu em pendingChoices`).toBeDefined();
      expect(beneficios!.pick).toBe(2);

      // Continua tendo as opções fixas (perícia/poder nomeado)...
      expect(beneficios!.options.some((o) => o.type === "skill" || o.type === "ability")).toBe(true);
      // ...E a query de poder de categoria some no MESMO pool.
      expect(beneficios!.query).toEqual({ entity: "power", category: [category] });
    });

    it(`${id}: não existe mais um choiceId :poder-* separado`, () => {
      const pending = pendingFor(id);
      const separado = pending.find((p) => p.choiceId.includes("poder-combate") || p.choiceId.includes("poder-tormenta"));
      expect(separado).toBeUndefined();
    });
  }
});

// ─── Auditoria geral: TODA origem no padrão ":beneficios" (livro básico —
// as 30 "Origens Especiais" de Heróis de Arton não usam esse padrão, dão
// treinos fixos + 1 habilidade nomeada, sem escolha de 2) ─────────────────
// Amnésico é a ÚNICA origem cuja lista de benefícios tem um único item
// possível (pick:1, sem 2ª opção pra escolher) — o próprio jogo modela a
// amnésia como "menos benefício que o normal". OriginSelection.tsx deriva
// o pick real da origem (não mais um MAX_BENEFITS fixo em 2) exatamente
// por causa disso — antes desse fix, a origem ficava travada (o botão de
// confirmar nunca habilitava, porque comparava contra um "2" hardcoded que
// essa origem nunca alcança).
const PICK_EXCEPTIONS: Record<string, number> = { amnesico: 1 };

describe("todas as origens :beneficios escolhem o número certo, sem 3ª escolha escondida", () => {
  const beneficiosOrigins = ORIGINS.filter((o) =>
    o.grants?.some((g) => g.type === "choice" && g.choiceId === `${o.id}:beneficios`)
  );

  // Sanity: se isso cair pra 0 ou um número muito menor, o filtro acima
  // (ou o próprio catálogo) mudou de formato e os testes abaixo estão
  // rodando vazios, sem avisar.
  it(`encontrou origens :beneficios pra auditar (>= 30)`, () => {
    expect(beneficiosOrigins.length).toBeGreaterThanOrEqual(30);
  });

  for (const origin of beneficiosOrigins) {
    const expectedPick = PICK_EXCEPTIONS[origin.id] ?? 2;
    it(`${origin.id}: :beneficios é pick ${expectedPick}`, () => {
      const beneficios = pendingFor(origin.id).find((p) => p.choiceId === `${origin.id}:beneficios`);
      expect(beneficios, `${origin.id}:beneficios não apareceu em pendingChoices`).toBeDefined();
      expect(beneficios!.pick).toBe(expectedPick);
    });

    it(`${origin.id}: nenhum outro choice pede poder de categoria fora do :beneficios`, () => {
      // Qualquer choice (fora do :beneficios) cuja query seja de poder
      // (combat/destiny/magic/tormenta/granted) é a mesma classe de bug que
      // guarda/soldado/gladiador tinham: um 3º pick escondido.
      const outros = pendingFor(origin.id).filter((p) => p.choiceId !== `${origin.id}:beneficios`);
      const poderEscondido = outros.filter((p) => p.query?.entity === "power");
      expect(
        poderEscondido.map((p) => p.choiceId),
        `${origin.id} tem poder de categoria fora do bloco de 2 benefícios`
      ).toEqual([]);
    });
  }
});
