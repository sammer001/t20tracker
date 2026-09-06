// ============================================================
// REGRESSÃO — poder que PROMETE magia tem que CONCEDER magia
// ============================================================
// Nasceu do bug do Raio Arcano: o poder existia no catálogo, era escolhível,
// entrava em `resolved.abilities` — e não fazia nada, porque `grants` estava
// vazio. Da ficha do jogador, "escolhi o poder e a magia não apareceu".
//
// Descrição e grants são escritos em lugares diferentes por pessoas diferentes
// em momentos diferentes; nada além deste teste liga os dois. A varredura que
// achou o bug era um script solto — aqui ela vira trava permanente.

import { describe, it, expect } from "vitest";
import { ALL_POWERS } from "./index";
import { SPELLS_BY_ID } from "../../constants/spellIndex";
import type { Grant } from "../../../types/grants";

/** Qualquer caminho que acabe concedendo/dando acesso a magia. */
function concedeMagia(gs: Grant[] | undefined): boolean {
  for (const g of gs ?? []) {
    if (g.type === "spell" || g.type === "spellAccess") return true;
    const any = g as unknown as Record<string, unknown>;
    if ((any.query as Record<string, unknown>)?.entity === "spell") return true;
    if (Array.isArray(any.grants) && concedeMagia(any.grants as Grant[])) return true;
    if (Array.isArray(any.options) && concedeMagia(any.options as Grant[])) return true;
  }
  return false;
}

/**
 * "aprende e pode lançar X" / "aprende a magia X" / "recebe a magia X" — a
 * forma como o livro diz "este poder te dá ESTA magia". Deliberadamente
 * estreito: "pode lançar magias como rituais" não promete magia nenhuma.
 */
const PROMETE = /\b(?:aprende(?:\s+e\s+pode\s+lançar|\s+a\s+magia|\s+e\s+pode\s+lançá-la)|recebe\s+a\s+magia)\b/i;

/**
 * Exceções conhecidas — cada uma com o motivo de ainda não estar ligada.
 * Tirar daqui é a definição de "arrumei": o teste passa a cobrar o grant.
 */
const PENDENTES: Record<string, string> = {
  "bucaneiro-pernas-do-mar-aprimoradas":
    "magia 'Passo das Águas' não existe no catálogo (constants/spells.ts) — precisa ser cadastrada antes de ligar o grant",
  "barbaro-totem-espiritual":
    "a magia depende do animal totêmico escolhido; precisa de um choice como o de barbaro-espiritualista",
  "inventor-conhecimento-de-formulas":
    "fórmulas de inventor não são magias do catálogo — subsistema próprio, não modelado",
};

describe("poder que promete magia concede magia", () => {
  const prometem = ALL_POWERS.filter((p) => PROMETE.test(p.description));

  it("a varredura acha poderes (o regex não apodreceu)", () => {
    expect(prometem.length).toBeGreaterThan(5);
  });

  for (const p of prometem) {
    const motivo = PENDENTES[p.id];
    it(`${p.id} — ${motivo ? "pendente conhecido" : "concede a magia"}`, () => {
      if (motivo) {
        // Pendente: falha se alguém ligar o grant e esquecer de tirar da lista.
        expect(concedeMagia(p.grants), `${p.id} já concede magia — tire de PENDENTES`).toBe(false);
        return;
      }
      expect(
        concedeMagia(p.grants),
        `"${p.name}" (${p.id}) diz que ensina uma magia, mas não tem grant de magia.\n` +
          `  desc: ${p.description}\n` +
          `  Ligue o grant { type: "spell", spellId: "..." } ou registre em PENDENTES com o motivo.`
      ).toBe(true);
    });
  }
});

describe("integridade referencial do catálogo de poderes", () => {
  it("todo spellId citado em grant existe no catálogo de magias", () => {
    const quebrados: string[] = [];
    const visita = (gs: Grant[] | undefined, pid: string) => {
      for (const g of gs ?? []) {
        const any = g as unknown as Record<string, unknown>;
        if (g.type === "spell" && typeof any.spellId === "string" && !SPELLS_BY_ID[any.spellId]) {
          quebrados.push(`${pid} → ${any.spellId}`);
        }
        if (Array.isArray(any.grants)) visita(any.grants as Grant[], pid);
        if (Array.isArray(any.options)) visita(any.options as Grant[], pid);
      }
    };
    for (const p of ALL_POWERS) visita(p.grants, p.id);
    expect(quebrados, `magias inexistentes referenciadas: ${quebrados.join(", ")}`).toEqual([]);
  });

  it("todo spellKnown de pré-requisito existe (senão o poder trava pra sempre)", () => {
    const quebrados: string[] = [];
    for (const p of ALL_POWERS) {
      for (const pre of p.prerequisites ?? []) {
        if (pre.type === "spellKnown" && !SPELLS_BY_ID[pre.spellId]) {
          quebrados.push(`${p.id} → ${pre.spellId}`);
        }
      }
    }
    expect(quebrados, `pré-requisitos impossíveis: ${quebrados.join(", ")}`).toEqual([]);
  });
});
