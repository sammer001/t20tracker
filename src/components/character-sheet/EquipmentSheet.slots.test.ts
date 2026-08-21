// ============================================================
// TESTES — escolha de slot no toque (paper-doll)
// ============================================================
// O bug: no mobile o drag é pouco confiável, e o toque só equipava em slot
// VAZIO. Com a mão ocupada, tocar noutra arma não fazia nada — não dava para
// trocar Machado de Guerra por Clava. Estes testes fixam o comportamento de
// troca, sem regredir as travas (duas mãos, item não equipável).

import { describe, it, expect } from "vitest";
import { slotForClick } from "./EquipmentSheet";
import { CREATION_ITEMS } from "../../lib/constants/items";
import type { CreationItem, EquipSlot } from "../../lib/constants/items";

const item = (nome: string): CreationItem => {
  const def = CREATION_ITEMS[nome];
  if (!def) throw new Error(`item ausente no catálogo: ${nome}`);
  return { ...def, instanceId: `${nome}-1` };
};

type Equipado = Partial<Record<EquipSlot, CreationItem>>;

describe("slotForClick", () => {
  it("usa o slot natural quando está livre", () => {
    expect(slotForClick(item("Clava"), {}, false)).toBe("mainHand");
  });

  it("TROCA a arma da mão principal quando o slot já está ocupado", () => {
    const equipado: Equipado = { mainHand: item("Machado de Guerra") };
    expect(slotForClick(item("Clava"), equipado, false)).toBe("mainHand");
  });

  it("prefere o anel livre antes de trocar o ocupado", () => {
    const anel = item("Anel de Sinete");
    expect(slotForClick(anel, { anel1: anel }, false)).toBe("anel2");
  });

  it("com os dois anéis ocupados, troca o primeiro", () => {
    const anel = item("Anel de Sinete");
    expect(slotForClick(anel, { anel1: anel, anel2: anel }, false)).toBe("anel1");
  });

  it("arma leve cai na mão secundária quando a principal está cheia", () => {
    const equipado: Equipado = { mainHand: item("Machado de Guerra") };
    // Adaga é leve → preferredSlots = [mainHand, offHand]; offHand está livre.
    expect(slotForClick(item("Adaga"), equipado, false)).toBe("offHand");
  });

  it("não oferece a mão secundária com a principal empunhada a 2 mãos", () => {
    const equipado: Equipado = { mainHand: item("Montante") };
    // Escudo só cabe na offHand, que está bloqueada → nenhum slot.
    expect(slotForClick(item("Escudo Leve"), equipado, true)).toBeNull();
  });

  it("a arma de duas mãos ainda pode ser trocada com a offHand bloqueada", () => {
    const equipado: Equipado = { mainHand: item("Montante") };
    expect(slotForClick(item("Machado de Guerra"), equipado, true)).toBe("mainHand");
  });

  it("item de mochila pura não vai para slot nenhum", () => {
    expect(slotForClick(item("Corda"), {}, false)).toBeNull();
  });
});
