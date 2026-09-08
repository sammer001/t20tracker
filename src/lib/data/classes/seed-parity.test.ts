// ============================================================
// PARIDADE — ClassDef × seed do Prisma (os dois catálogos de classe)
// ============================================================
// O projeto tem DOIS catálogos de classe, e cada um alimenta uma coisa:
//
//   • prisma/seed.ts  → a tabela `classes` no banco. É o que o WIZARD lê
//     (nº de perícias a escolher, PV/PM iniciais, equipamento).
//   • CLASS_DEFS      → PV por nível no motor, progressão de magias, e os
//     cards da página /regras/classes que o jogador consulta.
//
// Nada ligava os dois. O Bardo tinha 4 PM/nível no seed e 3 no ClassDef,
// proficiência marcial no seed e simples no ClassDef, e uma lista de perícias
// que inventava duas e omitia sete — a ficha saía certa e a página de regras
// mentia. O Arcanista tinha Vontade fora das treinadas e 4 escolhas em vez de 2.
//
// Este teste é o cabo que faltava. Ele não sabe as regras do livro; sabe que
// os dois catálogos têm que contar a MESMA história — e conferir um contra o
// outro é barato, enquanto conferir cada um contra o livro é trabalho manual.

import { describe, it, expect } from "vitest";
import { CLASSES } from "../../../../prisma/seed";
import { CLASS_DEFS } from "./index";
import type { ClassDef } from "./types";

type SeedClass = (typeof CLASSES)[number];

const seedPorNome = new Map<string, SeedClass>(CLASSES.map((c) => [c.name, c]));
const ordenado = (xs: readonly string[]) => [...xs].sort();

/**
 * Perícias que o ClassDef trata como ESCOLHA no 1º nível ("Luta ou Pontaria",
 * do Bucaneiro e do Caçador). O seed resolve essa escolha na mão, fixando uma
 * delas; o ClassDef modela a escolha de verdade. Diferença legítima — o teste
 * aceita a opção do seed se ela está entre as opções da escolha.
 */
function opcoesDeEscolha(def: ClassDef): Set<string> {
  const out = new Set<string>();
  for (const grants of Object.values(def.grantsByLevel ?? {})) {
    for (const g of grants) {
      if (g.type === "skillChoice") for (const o of g.options ?? []) out.add(o);
    }
  }
  return out;
}

/**
 * Classes cuja divergência ainda não foi conferida contra o livro. Sem MD na
 * mão, corrigir seria inventar regra — que é o defeito que este teste existe
 * para pegar. Entram aqui com o que diverge; sair daqui é a definição de
 * "conferi esta classe".
 */
// Vazio: as 14 classes do Livro Básico e as 15 de Heróis de Arton foram todas
// conferidas contra o MD do capítulo. Classe nova entra aqui SÓ se vier com o
// motivo escrito de por que ainda não foi lida.
const NAO_CONFERIDAS = new Set<string>([]);

describe("ClassDef e seed do Prisma contam a mesma história", () => {
  for (const slug of Object.keys(CLASS_DEFS)) {
    const def = CLASS_DEFS[slug];
    const seed = seedPorNome.get(def.name);

    // Variantes de Heróis de Arton podem não estar no seed; o que existe nos
    // dois é que precisa bater.
    if (!seed) continue;

    // eslint-disable-next-line vitest/valid-describe-callback
    describe.skipIf(NAO_CONFERIDAS.has(def.name))(def.name, () => {
      it("PV inicial e por nível", () => {
        expect(def.pvBase, "pvBase × initialHp").toBe(seed.initialHp);
        expect(def.pvPerLevel, "pvPerLevel × hpPerLevel").toBe(seed.hpPerLevel);
      });

      it("PM por nível", () => {
        expect(def.pmPerLevel, "pmPerLevel × manaPerLevel").toBe(seed.manaPerLevel);
      });

      it("perícias treinadas automaticamente", () => {
        const escolha = opcoesDeEscolha(def);
        const cobertas = seed.fixedSkills.filter(
          (s) => def.fixedSkills.includes(s) || escolha.has(s)
        );
        expect(ordenado(cobertas), "fixedSkills × seed.fixedSkills").toEqual(
          ordenado(seed.fixedSkills)
        );
        // E nada a mais: perícia fixa que o seed não tem é bônus inventado.
        for (const s of def.fixedSkills) {
          expect(seed.fixedSkills, `${s} é fixa no ClassDef mas não no seed`).toContain(s);
        }
      });

      it("quantas perícias a classe escolhe", () => {
        expect(def.trainedSkillsCount, "trainedSkillsCount × flexibleSkillChoices").toBe(
          seed.flexibleSkillChoices
        );
      });

      it("lista de perícias da classe", () => {
        // A opção da escolha de 1º nível pode aparecer só num dos lados.
        const escolha = opcoesDeEscolha(def);
        const limpa = (xs: readonly string[]) =>
          ordenado(xs.filter((s) => !escolha.has(s)));
        expect(limpa(def.skillList), "skillList × classSkills").toEqual(
          limpa(seed.classSkills)
        );
      });

      it("proficiência marcial bate", () => {
        // O seed guarda nomes ("Simples", "Marciais"); o ClassDef guarda ids.
        // Só a marcial é comparável sem inventar um mapa — e era exatamente
        // ela que estava errada no Bardo.
        // Cast: o seed é um literal, então `weapons` de uma classe sem armas
        // marciais é inferido como never[] e o includes não compila.
        const armas: readonly string[] = seed.proficiencies.weapons;
        const seedMarcial = armas.includes("Marciais");
        const defMarcial = def.proficiencyIds.includes("martial-weapons");
        expect(defMarcial, "martial-weapons × proficiencies.weapons").toBe(seedMarcial);
      });
    });
  }
});

// ── PM com atributo por nível ────────────────────────────────────
// O seed não modela isso (só guarda `manaPerLevel`), então a checagem é contra
// o livro, não contra o seed. No Básico são exatamente estas três classes.
describe("quem soma atributo ao PM a cada nível", () => {
  const ESPERADO: Record<string, "chave" | "cha"> = {
    arcanista: "chave", // 6 PM + atributo-chave (muda com o Caminho)
    bardo: "cha",       // 4 PM + Carisma
    bucaneiro: "cha",   // 3 PM + Carisma
  };

  for (const [slug, attr] of Object.entries(ESPERADO)) {
    it(`${slug} soma ${attr}`, () => {
      expect(CLASS_DEFS[slug].pmAttributePerLevel).toBe(attr);
    });
  }

  // Variantes e classes de Heróis de Arton, todas conferidas contra o MD.
  const VARIANTES_CONFERIDAS: Record<string, "int" | "cha" | null> = {
    alquimista: null,  // "como o inventor" — PM seco
    atleta: null,      // "como o lutador" — PM seco
    burgues: null,     // "como o nobre" — PM seco
    treinador: null,   // 4 PM por nível, sem atributo
    ventanista: null,  // "como o ladino"; o Carisma do Charme entra por grant
    duelista: "cha",        // "como o bucaneiro": 3 PM + Carisma por nível
    magimarcialista: "cha", // "como o bardo": 4 PM + Carisma por nível
    "machado de pedra": null, // "como o bárbaro" — PM seco
    necromante: "int", // "como o arcanista", mas o Caminho fixa Inteligência
    ermitao: null,     // "como o druida" — PM seco
    santo: null,       // 4 PM por nível, sem atributo
    usurpador: null,   // o Carisma entra UMA vez, por grant (ver a classe)
    inovador: null,    // "como o guerreiro"
  };

  for (const [slug, attr] of Object.entries(VARIANTES_CONFERIDAS)) {
    it(`${slug} (variante) → ${attr ?? "nada"}`, () => {
      expect(CLASS_DEFS[slug].pmAttributePerLevel).toBe(attr);
    });
  }

  it("nenhuma outra classe do Básico soma atributo ao PM", () => {
    const sobrando = Object.values(CLASS_DEFS)
      .filter(
        (d) =>
          d.supplementSource === "Livro Básico" &&
          d.pmAttributePerLevel &&
          !(d.id in ESPERADO)
      )
      .map((d) => d.name);
    expect(sobrando).toEqual([]);
  });
});
