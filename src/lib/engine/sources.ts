// ============================================================
// ADAPTADORES DE FONTES → Grant[]
// ============================================================
//
// "Toda fonte emite grants." Estes adaptadores convertem as fontes
// atuais (Raça, Classe, Origem, Item, Caminho do Arcanista) no contrato
// unificado, migrando os mecanismos legados:
//   Class.proficiencies (string[])        → grants 'proficiency'
//   finalizeAbilityChoice (Grimório/Foco) → grants 'item'
//   bonusSpellsLimit do Mago              → grant 'spell' { bonusKnown }
//   sub-escolhas (classAbilitiesChoices)  → nós 'choice'

import type { Grant, AttrKey } from "../../types/grants";
import type { Race, Class, Item } from "../../types/index";
import type { OriginDef } from "../constants/origins";
import type { CreationItemDef } from "../constants/items";
import type { ArcanePath } from "../constants/classAbilities";
import { getClassAbilities, CLASS_SPELL_TRADITIONS, classSlug } from "../constants/classAbilities";
import { ALL_SCHOOLS } from "../constants/spells";

const ALL_ATTRS: AttrKey[] = ["str", "dex", "con", "int", "wis", "cha"];

// ─── Raça ─────────────────────────────────────────────────────
// Bônus fixos viram grants 'attribute'; o bônus flexível (Humano,
// Lefou, Osteon "exceto CON") vira um nó 'choice' recursivo.
export function raceGrants(race: Race): Grant[] {
  const grants: Grant[] = [];

  const fixed: Record<AttrKey, number> = {
    str: race.strBonus, dex: race.dexBonus, con: race.conBonus,
    int: race.intBonus, wis: race.wisBonus, cha: race.chaBonus,
  };
  for (const attr of ALL_ATTRS) {
    if (fixed[attr] !== 0) grants.push({ type: "attribute", attr, value: fixed[attr] });
  }

  if (race.flexibleAttrCount > 0) {
    const options: Grant[] = ALL_ATTRS
      .filter((a) => !race.restrictedAttrs.includes(a))
      .map((attr) => ({ type: "attribute", attr, value: 1 }));
    grants.push({
      type: "choice",
      choiceId: `race:${race.id}:flex`,
      pick: race.flexibleAttrCount,
      options,
    });
  }

  // Habilidades raciais como poderes concedidos (por nome, como ID).
  for (const ab of race.specialAbilities ?? []) {
    grants.push({ type: "ability", abilityId: ab.name });
  }

  return grants;
}

// ─── Classe ───────────────────────────────────────────────────
// Proficiências (antes Class.proficiencies) + habilidades de nível 1.
// A habilidade com sub-escolha (Caminho do Arcanista) é emitida como
// um nó 'choice'; resolver a opção dispara arcanePathGrants().
export function classGrants(cls: Class): Grant[] {
  const grants: Grant[] = [];

  for (const profId of cls.proficiencies) {
    grants.push({ type: "proficiency", proficiencyId: profId });
  }

  for (const ability of getClassAbilities(cls.name)) {
    if (ability.choiceType === "arcane-path") {
      grants.push({
        type: "choice",
        choiceId: ability.id, // "arcanista-caminho"
        pick: 1,
        options: (ability.choiceOptions ?? []).map((opt) => ({
          type: "ability",
          abilityId: `${ability.id}:${opt.value}`,
        })),
      });
    } else if (ability.choiceType === "spell-schools") {
      grants.push({
        type: "choice",
        choiceId: ability.id, // "bardo-escolas" / "druida-escolas"
        pick: ability.schoolPick ?? 3,
        options: ALL_SCHOOLS.map((school) => ({
          type: "spellAccess",
          traditions: ability.spellTraditions ?? ["arcana"],
          schools: [school],
        })),
      });
    } else {
      grants.push({ type: "ability", abilityId: ability.id });
    }
  }

  // Acesso direto à lista de uma tradição (Clérigo/Arcanista).
  const directTraditions = CLASS_SPELL_TRADITIONS[classSlug(cls.name)];
  if (directTraditions) {
    grants.push({ type: "spellAccess", traditions: directTraditions });
  }

  return grants;
}

// ─── Origem ───────────────────────────────────────────────────
// Os 2 benefícios viram um 'choice' (perícia → 'skill', poder → 'ability');
// os itens concedidos viram grants 'item'.
// Prefere origin.grants quando presente; fallback para benefitOptions.
export function originGrants(origin: OriginDef): Grant[] {
  const grants: Grant[] = [];

  if (origin.grants && origin.grants.length > 0) {
    // Use the declarative grants (choiceId: "${id}:beneficios" pattern)
    grants.push(...origin.grants);
  } else {
    // Fallback: build choice from benefitOptions (legacy path for origins without grants)
    grants.push({
      type: "choice",
      choiceId: `origin:${origin.id}`,
      pick: 2,
      options: origin.benefitOptions.map((b) =>
        b.type === "skill"
          ? ({ type: "skill", skill: b.name } as Grant)
          : ({ type: "ability", abilityId: b.id } as Grant)
      ),
    });
  }

  // Always emit item grants regardless of which path was taken above
  for (const itemName of origin.grantedItems) {
    grants.push({ type: "item", itemId: itemName });
  }

  return grants;
}

// ─── Item ─────────────────────────────────────────────────────
// Bônus de atributo do item equipado viram grants 'attribute'.
export function itemGrants(item: Item): Grant[] {
  const grants: Grant[] = [];
  const bonuses: [AttrKey, number][] = [
    ["str", item.strBonus], ["dex", item.dexBonus], ["con", item.conBonus],
    ["int", item.intBonus], ["wis", item.wisBonus], ["cha", item.chaBonus],
  ];
  for (const [attr, value] of bonuses) {
    if (value !== 0) grants.push({ type: "attribute", attr, value });
  }
  return grants;
}

// ─── Caminho do Arcanista (migra finalizeAbilityChoice) ───────
// Mago      → Grimório (item) + 1 magia extra de 1º círculo (spell.bonusKnown).
// Bruxo     → Foco escolhido (item).
// Feiticeiro→ apenas a linhagem (sem item).
export function arcanePathGrants(path: ArcanePath, focus?: string): Grant[] {
  if (path === "mago") {
    return [
      { type: "item", itemId: "arcana-grimorio" },
      { type: "spell", bonusKnown: 1 },
    ];
  }
  if (path === "bruxo" && focus) {
    return [{ type: "item", itemId: `arcana-foco:${focus}` }];
  }
  return [];
}

// ─── Item de Criação (companion/arma/montaria/etc.) ──────────
// Grants portados por um item da CAMADA DE CRIAÇÃO enquanto equipado/no slot.
// Reusa o mesmo contrato Grant das demais fontes.
export function creationItemGrants(def: CreationItemDef): Grant[] {
  return def.grants ?? [];
}

// ─── Helper: proficiências soltas → grants ────────────────────
export function proficiencyGrants(ids: string[]): Grant[] {
  return ids.map((proficiencyId) => ({ type: "proficiency", proficiencyId }));
}
