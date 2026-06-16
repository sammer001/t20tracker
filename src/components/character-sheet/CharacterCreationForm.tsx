"use client";

import { useState } from "react";
import { useCharacterStore } from "../../store/character-store";
import { isSpellcaster } from "../../lib/constants/spells";
import { getClassProficiencyIds } from "../../lib/constants/proficiencies";
import type { AttributeKey, Character } from "../../types/index";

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

const ATTR_KEYS = ["strBonus", "dexBonus", "conBonus", "intBonus", "wisBonus", "chaBonus"] as const;
const ATTR_DISPLAY: Record<(typeof ATTR_KEYS)[number], string> = {
  strBonus: "FOR", dexBonus: "DES", conBonus: "CON",
  intBonus: "INT", wisBonus: "SAB", chaBonus: "CAR",
};

type HasBonuses = Pick<RaceOption, "strBonus" | "dexBonus" | "conBonus" | "intBonus" | "wisBonus" | "chaBonus">;

function BonusBadges({ entity }: { entity: HasBonuses }) {
  const badges = ATTR_KEYS.filter((k) => entity[k] !== 0);
  if (badges.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {badges.map((key) => (
        <span
          key={key}
          className="text-[10px] font-sans font-semibold bg-surface border border-line text-brand rounded px-2 py-0.5"
        >
          {ATTR_DISPLAY[key]} {entity[key] > 0 ? "+" : ""}{entity[key]}
        </span>
      ))}
    </div>
  );
}

function buildCharacter(name: string, race: RaceOption, cls: ClassOption): Character {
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

export function CharacterCreationForm({
  races,
  classes,
  onCreated,
}: {
  races: RaceOption[];
  classes: ClassOption[];
  onCreated: () => void;
}) {
  const setCharacter = useCharacterStore((s) => s.setCharacter);
  const [characterName, setCharacterName] = useState("");
  const [selectedRaceId, setSelectedRaceId] = useState("");
  const [selectedClassId, setSelectedClassId] = useState("");

  const selectedRace = races.find((r) => r.id === selectedRaceId) ?? null;
  const selectedClass = classes.find((c) => c.id === selectedClassId) ?? null;
  const canCreate =
    characterName.trim().length > 0 && selectedRaceId !== "" && selectedClassId !== "";

  function handleCreate() {
    if (!canCreate || !selectedRace || !selectedClass) return;
    setCharacter(buildCharacter(characterName, selectedRace, selectedClass));
    onCreated();
  }

  return (
    <div className="min-h-screen bg-canvas text-ink font-serif flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-brand tracking-wide">Tormenta20</h1>
          <p className="text-inkSoft mt-1 font-sans text-sm">Crie seu personagem</p>
        </div>

        <div className="bg-surface border border-line rounded-xl p-6 space-y-6">
          <div>
            <label className="block text-xs uppercase tracking-widest text-inkSoft font-sans font-semibold mb-2">
              Nome do Personagem
            </label>
            <input
              type="text"
              value={characterName}
              onChange={(e) => setCharacterName(e.target.value)}
              placeholder="Ex: Aldric Ironstone"
              className="w-full bg-canvas border border-line text-ink placeholder-inkSoft rounded-lg px-3 py-2.5 font-serif focus:border-brand focus:outline-none transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs uppercase tracking-widest text-inkSoft font-sans font-semibold mb-2">
              Raça
            </label>
            <select
              value={selectedRaceId}
              onChange={(e) => setSelectedRaceId(e.target.value)}
              className="w-full bg-canvas border border-line text-ink rounded-lg px-3 py-2.5 font-serif focus:border-brand focus:outline-none transition-colors cursor-pointer"
            >
              <option value="">— Selecione uma raça —</option>
              {races.map((race) => (
                <option key={race.id} value={race.id}>
                  {race.name}
                  {race.supplementSource !== "Livro Básico" ? ` (${race.supplementSource})` : ""}
                </option>
              ))}
            </select>
            {selectedRace && (
              <div className="mt-3 p-3 bg-canvas border border-line rounded-lg space-y-2">
                <p className="text-xs text-inkSoft font-sans leading-relaxed">
                  {selectedRace.description}
                </p>
                <BonusBadges entity={selectedRace} />
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs uppercase tracking-widest text-inkSoft font-sans font-semibold mb-2">
              Classe
            </label>
            <select
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              className="w-full bg-canvas border border-line text-ink rounded-lg px-3 py-2.5 font-serif focus:border-brand focus:outline-none transition-colors cursor-pointer"
            >
              <option value="">— Selecione uma classe —</option>
              {classes.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.name}
                </option>
              ))}
            </select>
            {selectedClass && (
              <div className="mt-3 p-3 bg-canvas border border-line rounded-lg space-y-1.5">
                <p className="text-xs text-inkSoft font-sans leading-relaxed">
                  {selectedClass.description}
                </p>
                <div className="flex gap-4">
                  <span className="text-[10px] font-sans text-ink">
                    PV inicial:{" "}
                    <span className="text-ok font-semibold">{selectedClass.initialHp}</span>
                  </span>
                  <span className="text-[10px] font-sans text-ink">
                    PM inicial:{" "}
                    <span className="text-pmInk font-semibold">{selectedClass.initialMana}</span>
                  </span>
                  <span className="text-[10px] font-sans text-ink">
                    Atributo:{" "}
                    <span className="text-brand font-semibold uppercase">
                      {selectedClass.primaryAttribute}
                    </span>
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* A escolha de Divindade foi movida para o passo de Devoção,
              logo após a definição da classe (obrigatória para devotos
              automáticos: clérigo/druida/paladino). */}

          <button
            onClick={handleCreate}
            disabled={!canCreate}
            className="w-full py-3 bg-brand text-surface font-bold rounded-lg font-serif tracking-wide transition-colors disabled:opacity-40 disabled:cursor-not-allowed hover:bg-brandDark active:bg-brandDark"
          >
            Criar Personagem
          </button>
        </div>

        <p className="text-center text-inkSoft text-xs font-sans mt-6">
          {races.length} raças · {classes.length} classes
        </p>
      </div>
    </div>
  );
}
