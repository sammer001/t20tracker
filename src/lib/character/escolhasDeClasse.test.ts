import { describe, it, expect, beforeEach } from "vitest";
import { escolhaCompleta, escolhasQueFaltam, grantsDasEscolas } from "./escolhasDeClasse";
import { getClassAbilities } from "../constants/classAbilities";
import { useCharacterStore } from "../../store/character-store";

const habilidade = (classe: string, id: string) => {
  const a = getClassAbilities(classe).find((x) => x.id === id);
  if (!a) throw new Error(`habilidade ${id} não existe em ${classe}`);
  return a;
};

const caminho = habilidade("Arcanista", "arcanista-caminho");
const escolasBardo = habilidade("Bardo", "bardo-escolas");
const especialista = habilidade("Ladino", "ladino-especialista");

describe("escolhaCompleta", () => {
  it("caminho do Arcanista: Mago basta; Bruxo pede foco; Feiticeiro pede linhagem", () => {
    expect(escolhaCompleta(caminho, undefined)).toBe(false);
    expect(escolhaCompleta(caminho, { path: "mago" })).toBe(true);
    expect(escolhaCompleta(caminho, { path: "bruxo" })).toBe(false);
    expect(escolhaCompleta(caminho, { path: "bruxo", focus: "Varinha" })).toBe(true);
    expect(escolhaCompleta(caminho, { path: "feiticeiro" })).toBe(false);
    expect(escolhaCompleta(caminho, { path: "feiticeiro", lineage: "Dracônica" })).toBe(true);
  });

  it("escolas: exatamente o número pedido", () => {
    expect(escolhaCompleta(escolasBardo, ["Ilusão", "Encantamento"])).toBe(false);
    expect(escolhaCompleta(escolasBardo, ["Ilusão", "Encantamento", "Evocação"])).toBe(true);
  });

  it("perícias do Especialista: exatamente duas", () => {
    expect(escolhaCompleta(especialista, ["Furtividade"])).toBe(false);
    expect(escolhaCompleta(especialista, ["Furtividade", "Ladinagem"])).toBe(true);
  });
});

describe("escolhasQueFaltam", () => {
  it("escolha completa não trava, mesmo sem ser selada no card", () => {
    expect(escolhasQueFaltam("Arcanista", {})).toBe(1);
    expect(escolhasQueFaltam("Arcanista", { "arcanista-caminho": { data: { path: "mago" }, isFinalized: false } })).toBe(0);
    expect(escolhasQueFaltam("Arcanista", { "arcanista-caminho": { data: { path: "bruxo" }, isFinalized: false } })).toBe(1);
  });

  it("o Especialista do Ladino não trava o passo de Classe (as perícias vêm depois)", () => {
    expect(escolhasQueFaltam("Ladino", {})).toBe(0);
  });
});

// ─── Selar pelo "Confirmar Classe" = selar pelo card ─────────────
// O botão do card saiu do assistente; o estado final tem que ser o mesmo
// que o caminho antigo produzia.
describe("selarEscolhasCompletas", () => {
  const S = () => useCharacterStore.getState();
  const fotografia = () => ({
    escolhas: S().classAbilitiesChoices,
    bonus: S().bonusSpellsLimit,
    resolvidas: S().resolvedChoices,
    itens: S().creationInventory.map((i) => i.name).sort(),
  });

  beforeEach(() => S().clearCharacter());

  it("Mago: mesmo estado de finalizeAbilityChoice", () => {
    S().setClassAbilityChoice("arcanista-caminho", { path: "mago" });
    S().finalizeAbilityChoice("arcanista-caminho");
    const antigo = fotografia();
    // O caminho antigo tem efeito (grimório, magia extra): a comparação abaixo
    // não pode passar só porque os dois lados ficaram vazios.
    expect(antigo.itens.length + antigo.bonus).toBeGreaterThan(0);

    S().clearCharacter();
    S().setClassAbilityChoice("arcanista-caminho", { path: "mago" });
    S().selarEscolhasCompletas("Arcanista");

    expect(fotografia()).toEqual(antigo);
    expect(S().classAbilitiesChoices["arcanista-caminho"].isFinalized).toBe(true);
  });

  it("Bardo: mesmo estado de finalize + resolveChoice com as escolas", () => {
    const escolas = ["Ilusão", "Encantamento", "Evocação"];
    S().setClassAbilityChoice("bardo-escolas", escolas);
    S().finalizeAbilityChoice("bardo-escolas");
    S().resolveChoice("bardo-escolas", grantsDasEscolas(escolasBardo, escolas));
    const antigo = fotografia();
    expect(antigo.resolvidas["bardo-escolas"]).toHaveLength(3);

    S().clearCharacter();
    S().setClassAbilityChoice("bardo-escolas", escolas);
    S().selarEscolhasCompletas("Bardo");

    expect(fotografia()).toEqual(antigo);
  });

  it("escolha incompleta fica como está", () => {
    S().setClassAbilityChoice("arcanista-caminho", { path: "bruxo" });
    S().selarEscolhasCompletas("Arcanista");
    expect(S().classAbilitiesChoices["arcanista-caminho"].isFinalized).toBe(false);
    expect(S().creationInventory).toHaveLength(0);
  });

  it("é idempotente", () => {
    S().setClassAbilityChoice("arcanista-caminho", { path: "mago" });
    S().selarEscolhasCompletas("Arcanista");
    const uma = fotografia();
    S().selarEscolhasCompletas("Arcanista");
    expect(fotografia()).toEqual(uma);
  });
});
