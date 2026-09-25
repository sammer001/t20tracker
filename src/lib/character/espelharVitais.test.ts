import { describe, it, expect, vi } from "vitest";

// espelharVitais importa o client do Prisma no topo; o plano é puro e não o usa.
vi.mock("@/lib/prisma", () => ({ prisma: {} }));

import { planejarReconciliacao } from "./espelharVitais";
import type { Character } from "@/types/index";

const ficha = (v: Partial<Character>) =>
  ({ id: "c1", maxHp: 20, maxPm: 6, currentHp: 20, currentPm: null, ...v }) as Character;

describe("planejarReconciliacao", () => {
  it("espelho igual ao motor: nada a gravar, atual preservado", () => {
    const plano = planejarReconciliacao(ficha({ currentHp: 7, currentPm: 2 }), { maxHp: 20, maxPm: 6 });
    expect(plano.gravar).toBeNull();
    expect(plano.aplicados).toEqual({ maxHp: 20, maxPm: 6, currentHp: 7, currentPm: 2 });
  });

  it("teto caiu: reclampa PV e PM atuais", () => {
    const plano = planejarReconciliacao(ficha({ currentHp: 20, currentPm: 6 }), { maxHp: 16, maxPm: 4 });
    expect(plano.aplicados).toEqual({ maxHp: 16, maxPm: 4, currentHp: 16, currentPm: 4 });
  });

  it("PM nulo (nunca gastou) continua nulo — não vira zero", () => {
    const plano = planejarReconciliacao(ficha({ currentPm: null }), { maxHp: 20, maxPm: 9 });
    expect(plano.aplicados.currentPm).toBeNull();
  });

  it("PV negativo respeita o limiar de morte, não zera", () => {
    const plano = planejarReconciliacao(ficha({ currentHp: -5 }), { maxHp: 24, maxPm: 6 });
    expect(plano.aplicados.currentHp).toBe(-5);
  });

  it("a condição do compare-and-set são os valores LIDOS, não os novos", () => {
    // É o que impede o update perdido: se o mestre mudou o PV entre a leitura
    // e a escrita, a linha não casa mais com `lidos` e nada é regravado.
    const plano = planejarReconciliacao(ficha({ maxHp: 20, currentHp: 12, currentPm: 3 }), { maxHp: 25, maxPm: 6 });
    expect(plano.gravar).toEqual({
      lidos: { maxHp: 20, maxPm: 6, currentHp: 12, currentPm: 3 },
      novos: { maxHp: 25, maxPm: 6, currentHp: 12, currentPm: 3 },
    });
  });

  it("maxPm ausente na ficha conta como o default da coluna (0)", () => {
    const plano = planejarReconciliacao(ficha({ maxPm: undefined }), { maxHp: 20, maxPm: 0 });
    expect(plano.gravar).toBeNull();
  });
});
