// ============================================================
// TESTES — Inventário derivado (itens vêm de grants, não de injeção)
// ============================================================

import { describe, it, expect } from "vitest";
import { resolveGrantItemDef, grantedCreationItems, effectiveInventory, splitGrantedItems } from "./inventory";
import { CREATION_ITEMS } from "../constants/items";
import type { ResolvedGrants } from "./grants";
import type { CreationItem } from "../constants/items";

const resolvedWith = (items: { itemId: string; qty: number }[]) =>
  ({ items } as unknown as ResolvedGrants);

describe("resolveGrantItemDef", () => {
  it("resolve um item presente no catálogo de criação", () => {
    const knownId = Object.keys(CREATION_ITEMS)[0];
    expect(resolveGrantItemDef(knownId)).toBe(CREATION_ITEMS[knownId]);
  });
  it("resolve o Grimório concedido (fora do catálogo base)", () => {
    const def = resolveGrantItemDef("arcana-grimorio");
    expect(def?.name).toBe("Grimório");
    expect(def?.equipSlot).toBe("offHand");
  });
  it("resolve foco do Bruxo via prefixo arcana-foco:", () => {
    const def = resolveGrantItemDef("arcana-foco:Cajado");
    expect(def?.name).toBe("Foco: Cajado");
    expect(def?.traits).toContain("foco");
  });
  it("retorna null para id desconhecido / moeda (ex.: '15 TO')", () => {
    expect(resolveGrantItemDef("15 TO")).toBeNull();
    expect(resolveGrantItemDef("id-que-nao-existe")).toBeNull();
  });
});

describe("grantedCreationItems", () => {
  it("expande qty em múltiplas instâncias e marca granted:true", () => {
    const out = grantedCreationItems(resolvedWith([{ itemId: "arcana-grimorio", qty: 2 }]));
    expect(out).toHaveLength(2);
    expect(out.every((i) => i.granted === true)).toBe(true);
    // instanceId estável por itemId + índice
    expect(out[0].instanceId).toBe("granted-arcana-grimorio-0");
    expect(out[1].instanceId).toBe("granted-arcana-grimorio-1");
  });
  it("ignora itemId que não resolve (moeda)", () => {
    expect(grantedCreationItems(resolvedWith([{ itemId: "15 TO", qty: 1 }]))).toHaveLength(0);
  });
  it("trata qty 0 como ao menos 1 instância", () => {
    expect(grantedCreationItems(resolvedWith([{ itemId: "arcana-grimorio", qty: 0 }]))).toHaveLength(1);
  });
});

describe("effectiveInventory", () => {
  it("concatena itens concedidos + pool do jogador", () => {
    const pool = [{ name: "Espada", instanceId: "user-1" } as unknown as CreationItem];
    const out = effectiveInventory(resolvedWith([{ itemId: "arcana-grimorio", qty: 1 }]), pool);
    expect(out).toHaveLength(2);
    expect(out.some((i) => i.instanceId === "user-1")).toBe(true);
  });
  it("deduplica defensivamente por instanceId (pool não deve conter granted-*)", () => {
    const dup = [{ name: "Grimório falso", instanceId: "granted-arcana-grimorio-0" } as unknown as CreationItem];
    const out = effectiveInventory(resolvedWith([{ itemId: "arcana-grimorio", qty: 1 }]), dup);
    expect(out).toHaveLength(1); // a duplicata do pool é descartada
    expect(out[0].granted).toBe(true);
  });
});

describe("splitGrantedItems", () => {
  it("roteia companion/mount/vehicle para slots e o resto para o pool", () => {
    const resolved = { items: [
      { itemId: "Cão de Caça", qty: 1 },
      { itemId: "arcana-grimorio", qty: 1 },
    ] } as unknown as import("./grants").ResolvedGrants;
    const { pool, slots } = splitGrantedItems(resolved);
    expect(slots.companion?.name).toBe("Cão de Caça");
    expect(pool.some((i) => i.name === "Grimório")).toBe(true);
    expect(pool.some((i) => i.category === "companion")).toBe(false);
  });
});
