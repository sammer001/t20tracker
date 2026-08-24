// ============================================================
// TESTES — "ou um poder de categoria X à escolha" dentro do bloco de 2
// benefícios (não uma 3ª escolha separada, e não a lista inteira espalhada)
// ============================================================
// T20: "Você escolhe dois benefícios da lista — duas perícias, dois
// poderes ou uma perícia e um poder." Guarda/Soldado/Capanga/Assistente de
// Laboratório/Gladiador têm "um poder de combate/Tormenta à escolha" — isso
// é UMA das opções do mesmo bloco de 2, não um pick separado (3 escolhas no
// total seria errado). E não deve virar a lista INTEIRA de poderes daquela
// categoria espalhada na tela de origem (poluição visual/scroll infinito) —
// fica como um único card "Um poder de X à escolha"; a lista real de poderes
// só aparece depois, como pendingChoice próprio, quando esse card é
// escolhido (mesmo mecanismo recursivo que já resolve itemChoice de arma/
// armadura de origem — ver case "choice" em engine/grants.ts).

import { describe, it, expect } from "vitest";
import { ORIGINS } from "./origins";
import { CREATION_ITEMS } from "./items";
import { SKILL_BY_NAME } from "./skills";
import { originGrants } from "../engine/character";
import { resolveGrants } from "../engine/grants";
import { ALL_POWERS } from "../data/powers";
import type { Grant, PendingChoice } from "../../types/grants";

function pendingFor(originId: string, resolvedChoices: Record<string, Grant[]> = {}): PendingChoice[] {
  const origin = ORIGINS.find((o) => o.id === originId)!;
  const r = resolveGrants(originGrants(origin), {
    level: 1,
    resolvedChoices,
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

describe("poder de categoria à escolha: card único no bloco de 2, não 3ª escolha nem lista espalhada", () => {
  for (const { id, category } of ORIGINS_WITH_CATEGORY_POWER) {
    const poderChoiceId = `${id}:poder-${category === "tormenta" ? "tormenta" : "combate"}`;

    it(`${id}: :beneficios continua pick 2, e o poder de ${category} é UM card (não a lista inteira)`, () => {
      const beneficios = pendingFor(id).find((p) => p.choiceId === `${id}:beneficios`);
      expect(beneficios, `${id}:beneficios não apareceu em pendingChoices`).toBeDefined();
      expect(beneficios!.pick).toBe(2);

      // Continua tendo as opções fixas (perícia/poder nomeado)...
      expect(beneficios!.options.some((o) => o.type === "skill" || o.type === "ability")).toBe(true);
      // ...e o poder de categoria é UMA opção aninhada (não resolvido/
      // espalhado nesta tela) — achar o card e conferir que é só isso, um
      // choice com query, não dezenas de poderes concretos.
      const nested = beneficios!.options.find(
        (o): o is Extract<Grant, { type: "choice" }> => o.type === "choice" && o.choiceId === poderChoiceId
      );
      expect(nested, `${id}:beneficios não tem o card aninhado ${poderChoiceId}`).toBeDefined();
      expect(nested!.pick).toBe(1);
      expect(nested!.query).toEqual({ entity: "power", category: [category] });
      expect(typeof nested!.label).toBe("string");
    });

    it(`${id}: escolher o card aninhado libera o pendingChoice real (com os poderes concretos) depois`, () => {
      // Simula o jogador escolhendo o card "poder de X" como 1 dos 2
      // benefícios — resolvedChoices["<id>:beneficios"] passa a conter o
      // grant do choice aninhado (é isso que toggleOriginBenefit grava).
      const beneficios = pendingFor(id).find((p) => p.choiceId === `${id}:beneficios`)!;
      const nested = beneficios.options.find(
        (o): o is Extract<Grant, { type: "choice" }> => o.type === "choice" && o.choiceId === poderChoiceId
      )!;

      const pendingDepois = pendingFor(id, { [`${id}:beneficios`]: [nested] });
      const poderPendente = pendingDepois.find((p) => p.choiceId === poderChoiceId);
      expect(poderPendente, `${poderChoiceId} não virou pendingChoice depois de escolhido`).toBeDefined();
      expect(poderPendente!.pick).toBe(1);
      // Agora sim a lista concreta de poderes aparece — só depois de
      // escolher o card, nunca antes.
      expect(poderPendente!.options.length).toBeGreaterThan(0);
    });

    it(`${id}: sem nada escolhido ainda, o poder concreto NÃO aparece na tela de origem`, () => {
      const pending = pendingFor(id);
      const separado = pending.find((p) => p.choiceId === poderChoiceId);
      expect(separado, `${poderChoiceId} apareceu cedo demais — deveria ser card único até ser escolhido`).toBeUndefined();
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

    it(`${origin.id}: nenhum outro choice de nível superior pede poder de categoria fora do :beneficios`, () => {
      // Qualquer choice TOP-LEVEL (não aninhado dentro de :beneficios) cuja
      // query seja de poder é a mesma classe de bug que guarda/soldado/
      // gladiador tinham antes: um 3º pick escondido no nível errado.
      const outros = (origin.grants ?? []).filter(
        (g): g is Extract<Grant, { type: "choice" }> =>
          g.type === "choice" && g.choiceId !== `${origin.id}:beneficios`
      );
      const poderEscondido = outros.filter((g) => g.query?.entity === "power");
      expect(
        poderEscondido.map((g) => g.choiceId),
        `${origin.id} tem poder de categoria fora do bloco de 2 benefícios`
      ).toEqual([]);
    });
  }
});
