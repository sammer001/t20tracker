"use client";

// ============================================================
// Playground do wizard de criação (apenas DEV)
// ============================================================
// A criação de personagem era o único fluxo grande SEM playground: as telas
// vivem atrás de /personagens/criar, que busca raças e classes no Postgres via
// Prisma. Sem banco de pé, nenhum desses passos abria — e foi exatamente por
// isso que a migração do AttributeGenerator e do SkillSelection para o motor
// (ver docs/auditoria-tecnica.md, fase 2) ficou sem verificação visual.
//
// Aqui as opções são montadas a partir dos catálogos EM CÓDIGO — CLASS_DEFS de
// lib/data/classes e RACE_GRANTS/sizeOfRace de lib/constants —, que são as
// mesmas fontes que o motor lê. Não substitui testar contra o banco: o que
// vem do Postgres pode divergir do catálogo, e é justamente esse casamento por
// slug que a auditoria aponta como frágil (A.7). Serve para o que falta hoje:
// abrir o wizard, clicar por ele e ver os números.
//
// Rota: /dev/criar — fechada em produção pelo layout de /dev.

import { CharacterSheet } from "@/components/character-sheet/CharacterSheet";
import type { RaceOption, ClassOption } from "@/lib/character/buildCharacter";
import { CLASS_DEFS } from "@/lib/data/classes";
import { RACE_GRANTS } from "@/lib/constants/raceGrants";
import { sizeOfRace } from "@/lib/constants/sizes";
import type { Grant } from "@/types/grants";

// Bônus fixos de atributo da raça, lidos dos próprios grants — sem uma segunda
// tabela de bônus raciais que pudesse divergir do que o motor aplica.
function bonusDaRaca(grants: Grant[]): Record<string, number> {
  const out: Record<string, number> = { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 };
  for (const g of grants) {
    if (g.type === "attribute" && typeof g.value === "number") {
      out[g.attr] = (out[g.attr] ?? 0) + g.value;
    }
  }
  return out;
}

// "Escolha N atributos livres" vira um grant de choice com opções de atributo;
// é assim que Humano e Lefou são modelados.
function escolhasLivres(grants: Grant[]): { count: number; restritos: string[] } {
  for (const g of grants) {
    if (g.type !== "choice") continue;
    const attrs = g.options.filter((o) => o.type === "attribute");
    if (attrs.length > 0) {
      const oferecidos = new Set(attrs.map((o) => (o as { attr: string }).attr));
      const todos = ["str", "dex", "con", "int", "wis", "cha"];
      return { count: g.pick, restritos: todos.filter((a) => !oferecidos.has(a)) };
    }
  }
  return { count: 0, restritos: [] };
}

// Os slugs de RACE_GRANTS são normalizados (sem acento), e capitalizar de
// volta dá "Anao"/"Satiro". O tamanho resolve certo de qualquer jeito, porque
// sizeOfRace normaliza de novo — isto é só para o rótulo ficar legível para
// quem clica.
const ACENTOS: Record<string, string> = {
  anao: "Anão", satiro: "Sátiro", silfide: "Sílfide", "meio-elfo": "Meio-Elfo",
  "sereia/tritao": "Sereia/Tritão", hynne: "Hynne", lefou: "Lefou",
};

const RACAS: RaceOption[] = Object.entries(RACE_GRANTS)
  .map(([slug, grants]) => {
    const nome =
      ACENTOS[slug] ?? slug.replace(/(^|[\s-])\p{Ll}/gu, (c) => c.toUpperCase());
    const b = bonusDaRaca(grants);
    const livres = escolhasLivres(grants);
    return {
      id: slug,
      name: nome,
      description: `Raça de demonstração montada a partir de RACE_GRANTS["${slug}"].`,
      strBonus: b.str, dexBonus: b.dex, conBonus: b.con,
      intBonus: b.int, wisBonus: b.wis, chaBonus: b.cha,
      flexibleAttrCount: livres.count,
      restrictedAttrs: livres.restritos,
      supplementSource: "Livro Básico",
      size: sizeOfRace(nome),
    } as RaceOption;
  })
  .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));

const CLASSES: ClassOption[] = Object.values(CLASS_DEFS)
  .map((c) => ({
    id: c.id,
    name: c.name,
    description: c.description,
    // hitDie não existe em T20 (é resíduo do schema); o motor usa pvBase e
    // pvPerLevel, que vêm abaixo.
    hitDie: "—",
    primaryAttribute: c.pmAttribute ?? "int",
    initialHp: c.pvBase,
    hpPerLevel: c.pvPerLevel,
    initialMana: 0,
    manaPerLevel: c.pmPerLevel,
    fixedSkills: c.fixedSkills ?? [],
    classSkills: c.skillList ?? [],
    flexibleSkillChoices: c.trainedSkillsCount ?? 2,
    initialEquipment: [],
    supplementSource: "Livro Básico",
  }))
  .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));

export default function CriarPlaygroundPage() {
  return (
    <>
      {/* `fixed` + z alto: o wizard tem barra lateral própria, e um banner
          em fluxo normal passava por baixo dela, cobrindo o título dos passos. */}
      <div className="fixed bottom-0 inset-x-0 z-[60] bg-brand/10 border-t border-brand/30 px-4 py-1.5 text-center text-[11px] font-sans text-ink backdrop-blur">
        <strong>Playground de criação (DEV).</strong> Raças e classes vêm dos
        catálogos em código, não do banco — {RACAS.length} raças, {CLASSES.length} classes.
        Nada aqui é salvo.
      </div>
      <CharacterSheet races={RACAS} classes={CLASSES} />
    </>
  );
}
