import { describe, it, expect } from "vitest";
import { canLearnSpell, shouldFallbackToFullList, type SpellAccessRule } from "./spellAccess";
import { maxCircle } from "./grants";

// Magia mínima estrutural (não precisa de SpellDef completo).
const spell = (over: Partial<{ school: string; circle: number; tradition: "arcana" | "divina" | "ambas" }> = {}) => ({
  school: "Evocação",
  circle: 1,
  tradition: "arcana" as const,
  ...over,
});

const rule = (over: Partial<SpellAccessRule> = {}): SpellAccessRule => ({
  traditions: ["arcana"],
  ...over,
});

describe("maxCircle (fronteiras da progressão — função existente)", () => {
  it("1º círculo nos níveis 1–4", () => {
    expect(maxCircle(1)).toBe(1);
    expect(maxCircle(4)).toBe(1);
  });
  it("2º no 5–8, 3º no 9, 4º no 13, 5º no 17–20", () => {
    expect(maxCircle(5)).toBe(2);
    expect(maxCircle(8)).toBe(2);
    expect(maxCircle(9)).toBe(3);
    expect(maxCircle(13)).toBe(4);
    expect(maxCircle(17)).toBe(5);
    expect(maxCircle(20)).toBe(5);
  });
});

describe("canLearnSpell — matriz tradição × escola × círculo", () => {
  it("regra arcana aceita magia arcana e recusa divina", () => {
    expect(canLearnSpell(spell({ tradition: "arcana" }), [rule()], 1)).toBe(true);
    expect(canLearnSpell(spell({ tradition: "divina" }), [rule()], 1)).toBe(false);
  });

  it('"ambas" na magia casa com qualquer tradição da regra', () => {
    expect(canLearnSpell(spell({ tradition: "ambas" }), [rule({ traditions: ["arcana"] })], 1)).toBe(true);
    expect(canLearnSpell(spell({ tradition: "ambas" }), [rule({ traditions: ["divina"] })], 1)).toBe(true);
  });

  it("regra com schools restringe à escola; sem schools libera todas", () => {
    const soEvocacao = rule({ schools: ["Evocação"] });
    expect(canLearnSpell(spell({ school: "Evocação" }), [soEvocacao], 1)).toBe(true);
    expect(canLearnSpell(spell({ school: "Ilusão" }), [soEvocacao], 1)).toBe(false);
    expect(canLearnSpell(spell({ school: "Ilusão" }), [rule()], 1)).toBe(true);
  });

  it("círculo acima do permitido pelo nível é recusado", () => {
    expect(canLearnSpell(spell({ circle: 2 }), [rule()], 1)).toBe(false);
    expect(canLearnSpell(spell({ circle: 2 }), [rule()], 5)).toBe(true);
  });

  it("UNIÃO de regras: alguma casar basta (Druida: 3 escolas, 2 tradições)", () => {
    const druida: SpellAccessRule[] = [
      { traditions: ["arcana", "divina"], schools: ["Evocação"] },
      { traditions: ["arcana", "divina"], schools: ["Ilusão"] },
      { traditions: ["arcana", "divina"], schools: ["Necromancia"] },
    ];
    expect(canLearnSpell(spell({ tradition: "divina", school: "Ilusão" }), druida, 1)).toBe(true);
    expect(canLearnSpell(spell({ tradition: "arcana", school: "Abjuração" }), druida, 1)).toBe(false);
  });

  it("sem regras: nada é aprendível (o fallback é decisão da UI)", () => {
    expect(canLearnSpell(spell(), [], 1)).toBe(false);
  });
});

describe("shouldFallbackToFullList — compat com classes não migradas", () => {
  it("conjurador (budget>0) sem regras → fallback", () => {
    expect(shouldFallbackToFullList([], true)).toBe(true);
  });
  it("com regras, ou não-conjurador → sem fallback", () => {
    expect(shouldFallbackToFullList([rule()], true)).toBe(false);
    expect(shouldFallbackToFullList([], false)).toBe(false);
  });
});

// ─── Toda classe conjuradora tem regra de acesso ────────────────
//
// O fallback existe como degradação graciosa, mas quando ele dispara o jogador
// vê o CATÁLOGO INTEIRO — arcanas e divinas de todas as escolas — e não tem
// como saber que aquilo não é a lista da classe dele. Foi exatamente o que
// aconteceu com Ermitão e Magimarcialista ("como o druida/bardo básico"), que
// tinham orçamento de magias e nenhuma regra cadastrada.
//
// Este teste percorre o MESMO caminho da tela (classGrants → resolveGrants →
// spellAccessRules), então uma classe conjuradora nova sem regra falha aqui em
// vez de aparecer torta na criação de personagem.
import { classGrants } from "./character";
import { resolveGrants } from "./grants";
import { ABILITY_DEFS } from "../data/abilities";
import { ALL_POWERS } from "../data/powers";
import { ALL_SCHOOLS } from "../constants/spells";
import { getClassAbilities } from "../constants/classAbilities";
import { isSpellcaster } from "../constants/spellBudget";
import { CLASS_DEFS } from "../data/classes";
import type { Class } from "../../types/index";
import type { Grant } from "../../types/grants";

const abilityDefs: Record<string, { grants?: Grant[]; type?: string }> = { ...ABILITY_DEFS };
for (const p of ALL_POWERS) abilityDefs[p.id] = { grants: p.grants, type: p.activation };

// A escolha de escolas é obrigatória ANTES do grimório (o passo trava até
// selar), então resolvê-la aqui reproduz o estado real de quem chega na tela.
function regrasDaClasse(nome: string) {
  const resolvedChoices: Record<string, Grant[]> = {};
  for (const ab of getClassAbilities(nome)) {
    if (ab.choiceType === "spell-schools") {
      resolvedChoices[ab.id] = ALL_SCHOOLS.slice(0, ab.schoolPick ?? 3).map(
        (school): Grant => ({
          type: "spellAccess",
          traditions: ab.spellTraditions ?? ["arcana"],
          schools: [school],
        })
      );
    }
  }
  const cls = { name: nome, proficiencies: [] } as unknown as Class;
  return resolveGrants(classGrants(cls, 1), {
    level: 1,
    resolvedChoices,
    abilityDefs,
    powerCatalog: ALL_POWERS,
  } as never).spellAccessRules;
}

describe("acesso a magias por classe", () => {
  const conjuradoras = Object.values(CLASS_DEFS)
    .map((d) => d.name)
    .filter((nome) => isSpellcaster(nome));

  it("o catálogo tem conjuradoras para testar", () => {
    expect(conjuradoras.length).toBeGreaterThan(0);
  });

  for (const nome of conjuradoras) {
    it(`${nome}: não cai na lista inteira`, () => {
      const regras = regrasDaClasse(nome);
      expect(shouldFallbackToFullList(regras, true)).toBe(false);
    });
  }

  it("Ermitão lança arcanas E divinas (é a regra da classe, não mistura por falta de filtro)", () => {
    const tradicoes = new Set(regrasDaClasse("Ermitão").flatMap((r) => r.traditions));
    expect([...tradicoes].sort()).toEqual(["arcana", "divina"]);
  });

  it("Magimarcialista lança só arcanas", () => {
    const tradicoes = new Set(regrasDaClasse("Magimarcialista").flatMap((r) => r.traditions));
    expect([...tradicoes]).toEqual(["arcana"]);
  });

  it("as escolas escolhidas limitam a lista (3 escolas, não todas)", () => {
    for (const nome of ["Ermitão", "Magimarcialista"]) {
      const escolas = new Set(regrasDaClasse(nome).flatMap((r) => r.schools ?? []));
      expect(escolas.size).toBe(3);
    }
  });
});
