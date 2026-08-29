import { isSpellcaster } from "../constants/spellBudget";
import { getClassProficiencyIds } from "../constants/proficiencies";
import type { AttributeKey, Character, CreatureType, SizeCategory } from "../../types/index";

export interface RaceOption {
  id: string;
  name: string;
  description: string;
  strBonus: number;
  dexBonus: number;
  conBonus: number;
  intBonus: number;
  wisBonus: number;
  chaBonus: number;
  flexibleAttrCount: number;
  restrictedAttrs: string[];
  supplementSource: string;
  creatureType?: CreatureType;
  size?: SizeCategory;
}

export interface ClassOption {
  id: string;
  name: string;
  description: string;
  hitDie: string;
  primaryAttribute: string;
  initialHp: number;
  hpPerLevel: number;
  initialMana: number;
  manaPerLevel: number;
  fixedSkills: string[];
  classSkills: string[];
  flexibleSkillChoices: number;
  initialEquipment: string[];
  supplementSource: string;
}

export function buildCharacter(name: string, race: RaceOption, cls: ClassOption): Character {
  return {
    id: crypto.randomUUID(),
    userId: "local-session",
    name: name.trim(),
    level: 1,
    race: {
      id: race.id,
      name: race.name,
      description: race.description,
      strBonus: race.strBonus,
      dexBonus: race.dexBonus,
      conBonus: race.conBonus,
      intBonus: race.intBonus,
      wisBonus: race.wisBonus,
      chaBonus: race.chaBonus,
      specialAbilities: [],
      flexibleAttrCount: race.flexibleAttrCount,
      restrictedAttrs: race.restrictedAttrs as AttributeKey[],
      supplementSource: race.supplementSource,
      creatureType: race.creatureType ?? "Humanoide",
      size: race.size ?? "Médio",
    },
    classes: [
      {
        id: crypto.randomUUID(),
        class: {
          id: cls.id,
          name: cls.name,
          description: cls.description,
          hitDie: cls.hitDie,
          primaryAttribute: cls.primaryAttribute as AttributeKey,
          proficiencies: getClassProficiencyIds(cls.name),
          levelFeatures: { 1: [] },
          initialHp: cls.initialHp,
          hpPerLevel: cls.hpPerLevel,
          initialMana: cls.initialMana,
          manaPerLevel: cls.manaPerLevel,
          fixedSkills: cls.fixedSkills,
          classSkills: cls.classSkills,
          flexibleSkillChoices: cls.flexibleSkillChoices,
          initialEquipment: cls.initialEquipment,
          supplementSource: cls.supplementSource,
          // Fonte única da verdade para a trava de magias. Derivado da
          // tabela de orçamento (classes com budget > 0 conjuram).
          isCaster: isSpellcaster(cls.name),
        },
        classLevel: 1,
      },
    ],
    baseStr: 10,
    baseDex: 10,
    baseCon: 10,
    baseInt: 10,
    baseWis: 10,
    baseCha: 10,
    currentHp: cls.initialHp,
    maxHp: cls.initialHp,
    inventory: [],
    notes: {},
    isPublic: false,
  };
}
