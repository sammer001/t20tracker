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
import type { Class, Item } from "../../types/index";
import type { OriginDef } from "../constants/origins";
import type { CreationItemDef } from "../constants/items";
import type { ArcanePath } from "../constants/classAbilities";
import { getClassAbilities, CLASS_SPELL_TRADITIONS, classSlug } from "../constants/classAbilities";
import { ALL_SCHOOLS } from "../constants/spells";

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
// os itens concedidos viram grants 'item'. origin.grants é a fonte única.
export function originGrants(origin: OriginDef): Grant[] {
  // origin.grants é a fonte única; itens concedidos sempre emitidos.
  const grants: Grant[] = [...(origin.grants ?? [])];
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
