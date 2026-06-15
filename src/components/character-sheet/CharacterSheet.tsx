"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useCharacterStore } from "../../store/character-store";
import { useCharacterStats } from "../../hooks/useCharacterStats";
import { AttributeGenerator } from "./AttributeGenerator";
import { SkillSelection } from "./SkillSelection";
import { StartingEquipment } from "./StartingEquipment";
import { OriginSelection } from "./OriginSelection";
import { EquipmentSheet } from "./EquipmentSheet";
import { ClassAbilitiesManager } from "./ClassAbilitiesManager";
import { DevotionSelection } from "./DevotionSelection";
import { SpellbookSelection } from "./SpellbookSelection";
import { ProficiencyList } from "./ProficiencyList";
import { SaveCharacterButton } from "./SaveCharacterButton";
import { PendingChoicesDrawer } from "./PendingChoicesDrawer";
import { ATTRIBUTE_LABELS, T20_LEVEL_TABLE } from "../../types/index";
import { isSpellcaster, SPELLS, SCHOOL_COLORS, getSpellBudget, spellSummary, type SpellDef } from "../../lib/constants/spells";
import { SpellDetailPopover, SpellDetailHint } from "./SpellDetailPopover";
import { SkillsRollPanel, type RollEntry } from "./SkillsRollPanel";
import { GRANTED_POWERS } from "../../lib/data/grantedPowers";
import { getClassProficiencyIds } from "../../lib/constants/proficiencies";
import { useDerivedCharacter, type DerivedCharacter } from "../../lib/engine/character";
import { resolveScaled } from "../../lib/engine/grants";
import type { Grant, AttrKey } from "../../types/grants";
import { getDivindade } from "../../lib/data/divindades";
import { BEM_DEVOTION_ID, PANTEAO_DEVOTION_ID } from "../../types/devotion";
import type { AttributeKey, Character } from "../../types/index";

// ─── Tipos para dados vindos do banco via Prisma ──────────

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

interface CharacterSheetProps {
  races: RaceOption[];
  classes: ClassOption[];
}

// ─── Labels de atributo ────────────────────────────────────
const ATTR_KEYS = ["strBonus", "dexBonus", "conBonus", "intBonus", "wisBonus", "chaBonus"] as const;
const ATTR_DISPLAY: Record<(typeof ATTR_KEYS)[number], string> = {
  strBonus: "FOR",
  dexBonus: "DES",
  conBonus: "CON",
  intBonus: "INT",
  wisBonus: "SAB",
  chaBonus: "CAR",
};

// ─── Etapas do wizard (navegação por índice) ──────────────
// O Grimório é incluído apenas para conjuradores (trava de magias).
type WizardStepId =
  | "class-abilities"
  | "devotion"
  | "attributes"
  | "skills"
  | "origin"
  | "inventory"
  | "spellbook";

// ─── Abas da Ficha Final ──────────────────────────────────
type SheetTab = "overview" | "magic" | "skills";

// ─── Nome da devoção a partir do estado CANÔNICO (não mais character.god) ─
function devotionDisplayName(godId: string | undefined): string | null {
  if (!godId) return null;
  if (godId === BEM_DEVOTION_ID) return "O Bem";
  if (godId === PANTEAO_DEVOTION_ID) return "Panteão";
  return getDivindade(godId)?.nome ?? null;
}

// ─── Componente raiz da ficha ─────────────────────────────
export function CharacterSheet({ races, classes }: CharacterSheetProps) {
  const character = useCharacterStore((s) => s.character);
  const setCharacter = useCharacterStore((s) => s.setCharacter);
  const stats = useCharacterStats();
  // Derivação completa do motor (Defesa, perícias, resistências, situacionais,
  // spellsKnown/maxCircle…). Calculada UMA vez aqui e passada aos blocos —
  // tudo deriva a cada render, nada de stat fixo no estado.
  const derived = useDerivedCharacter();

  // ── Estado de navegação do wizard ──
  // phase: tela de criação → wizard de etapas → ficha final.
  const [phase, setPhase] = useState<"create" | "wizard" | "sheet">("create");
  const [stepIndex, setStepIndex] = useState(0);
  const [direction, setDirection] = useState<"forward" | "back">("forward");
  const [confirmBackOpen, setConfirmBackOpen] = useState(false);

  // ── Ficha final: aba ativa + histórico de rolagens (persiste entre abas) ──
  const [sheetTab, setSheetTab] = useState<SheetTab>("overview");
  const [rollHistory, setRollHistory] = useState<RollEntry[]>([]);

  // ── Fatias da store para reversão / detecção de escolhas ──
  const classAbilitiesChoices = useCharacterStore((s) => s.classAbilitiesChoices);
  const devotion = useCharacterStore((s) => s.devotion);
  const flexibleRacialBonuses = useCharacterStore((s) => s.flexibleRacialBonuses);
  const classTrainedSkills = useCharacterStore((s) => s.classTrainedSkills);
  const intTrainedSkills = useCharacterStore((s) => s.intTrainedSkills);
  const origin = useCharacterStore((s) => s.origin);
  const knownSpells = useCharacterStore((s) => s.knownSpells);

  // ── Ações de reversão (fonte única → o pipeline recomputa) ──
  const revertClassAbilities = useCharacterStore((s) => s.revertClassAbilities);
  const clearDevotion = useCharacterStore((s) => s.clearDevotion);
  const clearFlexibleBonuses = useCharacterStore((s) => s.clearFlexibleBonuses);
  const clearTrainedSkills = useCharacterStore((s) => s.clearTrainedSkills);
  const setOrigin = useCharacterStore((s) => s.setOrigin);
  const clearSpells = useCharacterStore((s) => s.clearSpells);

  // Estado do formulário de criação
  const [characterName, setCharacterName] = useState("");
  const [selectedRaceId, setSelectedRaceId] = useState("");
  const [selectedClassId, setSelectedClassId] = useState("");

  // ─── Derivados do formulário ───────────────────────────
  const selectedRace = races.find((r) => r.id === selectedRaceId) ?? null;
  const selectedClass = classes.find((c) => c.id === selectedClassId) ?? null;

  // Divindade saiu da criação (cutover): a Devoção é definida no passo próprio.
  const canCreate =
    characterName.trim().length > 0 &&
    selectedRaceId !== "" &&
    selectedClassId !== "";

  const isCaster = character?.classes[0]?.class.isCaster ?? false;

  // Ordem das etapas; Grimório só para conjuradores.
  const stepIds = useMemo<WizardStepId[]>(() => {
    const ids: WizardStepId[] = [
      "class-abilities",
      "devotion",
      "attributes",
      "skills",
      "origin",
      "inventory",
    ];
    if (isCaster) ids.push("spellbook");
    return ids;
  }, [isCaster]);

  const reduceMotion = useReducedMotion();

  // ─── Montar e salvar o personagem na store ─────────────
  function handleCreate() {
    if (!canCreate || !selectedRace || !selectedClass) return;

    const startingHp = selectedClass.initialHp;

    const newCharacter: Character = {
      id: crypto.randomUUID(),
      userId: "local-session",
      name: characterName.trim(),
      level: 1,
      race: {
        id: selectedRace.id,
        name: selectedRace.name,
        description: selectedRace.description,
        strBonus: selectedRace.strBonus,
        dexBonus: selectedRace.dexBonus,
        conBonus: selectedRace.conBonus,
        intBonus: selectedRace.intBonus,
        wisBonus: selectedRace.wisBonus,
        chaBonus: selectedRace.chaBonus,
        specialAbilities: [],
        flexibleAttrCount: selectedRace.flexibleAttrCount,
        restrictedAttrs: selectedRace.restrictedAttrs as AttributeKey[],
        supplementSource: selectedRace.supplementSource,
      },
      classes: [
        {
          id: crypto.randomUUID(),
          class: {
            id: selectedClass.id,
            name: selectedClass.name,
            description: selectedClass.description,
            hitDie: selectedClass.hitDie,
            primaryAttribute: selectedClass.primaryAttribute as AttributeKey,
            // Apenas IDs — resolvidos pelo dicionário de proficiências.
            proficiencies: getClassProficiencyIds(selectedClass.name),
            levelFeatures: { 1: [] },
            initialHp: selectedClass.initialHp,
            hpPerLevel: selectedClass.hpPerLevel,
            initialMana: selectedClass.initialMana,
            manaPerLevel: selectedClass.manaPerLevel,
            fixedSkills: selectedClass.fixedSkills,
            classSkills: selectedClass.classSkills,
            flexibleSkillChoices: selectedClass.flexibleSkillChoices,
            initialEquipment: selectedClass.initialEquipment,
            supplementSource: selectedClass.supplementSource,
            // Fonte única da verdade para a trava de magias. Derivado da
            // tabela de orçamento (classes com budget > 0 conjuram).
            isCaster: isSpellcaster(selectedClass.name),
          },
          classLevel: 1,
        },
      ],
      // god removido da criação — a Devoção vive no estado canônico `devotion`.
      baseStr: 10,
      baseDex: 10,
      baseCon: 10,
      baseInt: 10,
      baseWis: 10,
      baseCha: 10,
      currentHp: startingHp,
      maxHp: startingHp,
      inventory: [],
      notes: {},
      isPublic: false,
    };

    setCharacter(newCharacter);
    // Entra no wizard: Habilidades de Classe é a primeira etapa.
    setDirection("forward");
    setStepIndex(0);
    setPhase("wizard");
  }

  // ─── Navegação: avançar ────────────────────────────────
  function goNext() {
    if (stepIndex >= stepIds.length - 1) {
      setPhase("sheet");
      return;
    }
    setDirection("forward");
    setStepIndex((i) => i + 1);
  }

  // ─── Detecção de escolhas que a reversão descartaria ───
  function stepHasCommitment(id: WizardStepId): boolean {
    switch (id) {
      case "class-abilities":
        return Object.keys(classAbilitiesChoices).length > 0;
      case "devotion":
        return !!devotion;
      case "attributes":
        return flexibleRacialBonuses.length > 0;
      case "skills":
        return classTrainedSkills.length + intTrainedSkills.length > 0;
      case "origin":
        return !!origin;
      case "spellbook":
        return knownSpells.length > 0;
      default:
        return false; // inventário: pool livre, sem "escolha resolvida"
    }
  }

  // ─── Reversão por etapa (remove as escolhas resolvidas) ─
  function revertStep(id: WizardStepId) {
    switch (id) {
      case "class-abilities":
        revertClassAbilities(); // desfaz Grimório/Foco + bônus de magia
        break;
      case "devotion":
        clearDevotion();
        break;
      case "attributes":
        clearFlexibleBonuses();
        break;
      case "skills":
        clearTrainedSkills();
        break;
      case "origin":
        setOrigin(null); // limpa origem + benefícios + itens de origem injetados
        break;
      case "spellbook":
        clearSpells();
        break;
      default:
        break; // inventário não reverte destrutivamente
    }
  }

  // ─── Navegação: voltar (reverte a etapa de destino) ────
  function requestBack() {
    const target = stepIndex - 1;
    if (target < 0) return;
    // Confirmação leve só quando há escolhas finalizadas a descartar.
    if (stepHasCommitment(stepIds[target])) {
      setConfirmBackOpen(true);
    } else {
      performBack();
    }
  }

  function performBack() {
    const target = stepIndex - 1;
    if (target < 0) return;
    // Reverte as escolhas da etapa de destino → painéis reabrem (isFinalized
    // false) e o pipeline de derivação recomputa (atributos, PM, carga, itens).
    revertStep(stepIds[target]);
    setDirection("back");
    setStepIndex(target);
    setConfirmBackOpen(false);
  }

  function renderActiveStep() {
    switch (stepIds[stepIndex]) {
      case "class-abilities":
        return <ClassAbilitiesManager onConfirm={goNext} />;
      case "devotion":
        return <DevotionSelection onConfirm={goNext} />;
      case "attributes":
        return <AttributeGenerator onConfirm={goNext} />;
      case "skills":
        return <SkillSelection onConfirm={goNext} />;
      case "origin":
        return <OriginSelection onConfirm={goNext} />;
      case "inventory":
        return <StartingEquipment onConfirm={goNext} />;
      case "spellbook":
        return <SpellbookSelection onConfirm={goNext} />;
      default:
        return null;
    }
  }

  // ─── Wizard (etapas animadas com Voltar) ───────────────
  if (phase === "wizard" && character) {
    // Direcional: avançar entra pela direita/sai pela esquerda; voltar inverte.
    // prefers-reduced-motion → degrada para fade puro (sem deslize).
    const slide = reduceMotion ? 0 : 32;
    const variants = {
      enter: (dir: "forward" | "back") => ({
        opacity: 0,
        x: dir === "forward" ? slide : -slide,
      }),
      center: { opacity: 1, x: 0 },
      exit: (dir: "forward" | "back") => ({
        opacity: 0,
        x: dir === "forward" ? -slide : slide,
      }),
    };

    return (
      <div className="relative min-h-screen overflow-x-hidden bg-canvas">
        {/* Botão Voltar (chrome do wizard) — oculto na primeira etapa. */}
        {stepIndex > 0 && (
          <button
            onClick={requestBack}
            className="fixed top-4 left-4 z-50 flex items-center gap-1.5 rounded-lg border border-line bg-surface/90 backdrop-blur px-3 py-1.5 text-xs font-sans font-semibold text-ink shadow-lg transition-colors hover:border-brand hover:text-brand"
          >
            <span aria-hidden>←</span> Voltar
          </button>
        )}

        <AnimatePresence mode="wait" custom={direction} initial={false}>
          <motion.div
            key={stepIds[stepIndex]}
            custom={direction}
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: reduceMotion ? 0.15 : 0.3, ease: "easeOut" }}
            // Em repouso (x = 0) emite transform: none. Sem isso, um
            // translateX(0px) residual criaria containing block e quebraria o
            // posicionamento do DragOverlay (position: fixed) do dnd-kit nas
            // etapas de Inventário/Equipamentos.
            transformTemplate={(latest, generated) =>
              parseFloat(`${latest.x ?? 0}`) === 0 ? "none" : generated
            }
          >
            {renderActiveStep()}
          </motion.div>
        </AnimatePresence>

        <PendingChoicesDrawer />

        <ConfirmDialog
          open={confirmBackOpen}
          onCancel={() => setConfirmBackOpen(false)}
          onConfirm={performBack}
        />
      </div>
    );
  }

  // ─── Tela de criação (phase inicial) ──────────────────
  if (phase === "create" || !character || !stats) {
    return (
      <div className="min-h-screen bg-canvas text-ink font-serif flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-lg">
          {/* Cabeçalho */}
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-brand tracking-wide">
              Tormenta20
            </h1>
            <p className="text-inkSoft mt-1 font-sans text-sm">
              Crie seu personagem
            </p>
          </div>

          <div className="bg-surface border border-line rounded-xl p-6 space-y-6">
            {/* ── Nome ── */}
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

            {/* ── Raça ── */}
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
                    {race.supplementSource !== "Livro Básico"
                      ? ` (${race.supplementSource})`
                      : ""}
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

            {/* ── Classe ── */}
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
                      <span className="text-ok font-semibold">
                        {selectedClass.initialHp}
                      </span>
                    </span>
                    <span className="text-[10px] font-sans text-ink">
                      PM inicial:{" "}
                      <span className="text-pmInk font-semibold">
                        {selectedClass.initialMana}
                      </span>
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

            {/* ── Botão de criação ── */}
            <button
              onClick={handleCreate}
              disabled={!canCreate}
              className="w-full py-3 bg-brand text-surface font-bold rounded-lg font-serif tracking-wide transition-colors disabled:opacity-40 disabled:cursor-not-allowed hover:bg-brandDark active:bg-brandDark"
            >
              Criar Personagem
            </button>
          </div>

          {/* Contadores */}
          <p className="text-center text-inkSoft text-xs font-sans mt-6">
            {races.length} raças · {classes.length} classes
          </p>
        </div>
      </div>
    );
  }

  // ─── Ficha completa (personagem carregado na store) ───
  const levelData = T20_LEVEL_TABLE[character.level];
  const currentClass = character.classes[0]?.class;
  const sheetIsCaster = currentClass?.isCaster ?? false;
  const deityName = devotionDisplayName(devotion?.godId);
  // Marcos de progressão, sem os placeholders genéricos de habilidade.
  const levelFeatures = (levelData?.featuresUnlocked ?? []).filter(
    (f) => !/^Habilidade de Classe/i.test(f)
  );

  // Bônus situacionais → opções toggláveis na aba Perícias (rótulo + valor).
  const situationalOptions = (derived?.situationalBonuses ?? [])
    .map((sb) => ({
      when: humanizeCondition(sb.when),
      label: describeGrants(sb.grants, character.level),
      value: situationalValue(sb.grants, character.level),
    }))
    .filter((o) => o.value !== 0);
  const pushRoll = (entry: RollEntry) =>
    setRollHistory((h) => [entry, ...h].slice(0, 5));

  return (
    <div className="min-h-screen bg-canvas text-ink font-serif">
      {/* ── Header ── */}
      <header className="border-b border-line bg-surface px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-brand tracking-wide">
              {character.name}
            </h1>
            <p className="text-sm text-inkSoft mt-0.5">
              {character.race.name} ·{" "}
              {character.classes
                .map((c) => `${c.class.name} ${c.classLevel}`)
                .join(" / ")}{" "}
              · Nível {character.level}
              {deityName && (
                <span className="text-ink"> · {deityName}</span>
              )}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <SaveCharacterButton />
            <LevelBadge level={character.level} profBonus={stats.proficiencyBonus} />
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6">
        <SheetTabs active={sheetTab} onChange={setSheetTab} />

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={sheetTab}
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, x: 24 }}
            animate={reduceMotion ? { opacity: 1 } : { opacity: 1, x: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, x: -24 }}
            transition={{ duration: reduceMotion ? 0.12 : 0.25, ease: "easeOut" }}
            // Em repouso (x=0) emite transform:none — caso contrário um
            // translateX residual criaria containing block e quebraria o
            // DragOverlay (position:fixed) do dnd-kit na aba de Equipamentos.
            transformTemplate={(latest, generated) =>
              parseFloat(`${latest.x ?? 0}`) === 0 ? "none" : generated
            }
            className="mt-6"
          >
            {/* ───────────────── Visão geral ───────────────── */}
            {sheetTab === "overview" && (
              <div className="space-y-5">
                <VitalsStrip
                  currentHp={character.currentHp}
                  maxHp={stats.calculatedMaxHp}
                  maxPm={stats.maxMana}
                  derived={derived}
                />
                <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-6">
                  <aside className="space-y-4">
                    <div>
                      <SectionTitle>Atributos</SectionTitle>
                      <div className="grid grid-cols-2 gap-3">
                        {(Object.keys(ATTRIBUTE_LABELS) as AttributeKey[]).map((attr) => (
                          <AttributeCard
                            key={attr}
                            label={ATTRIBUTE_LABELS[attr]}
                            value={stats.attributes[attr]}
                            modifier={stats.modifiers[attr]}
                            raceBonus={stats.bonusBreakdown.fromRace[attr] ?? 0}
                            itemBonus={stats.bonusBreakdown.fromItems[attr] ?? 0}
                          />
                        ))}
                      </div>
                    </div>

                    <div>
                      <SectionTitle>Combate</SectionTitle>
                      <CombatStats stats={stats} />
                    </div>

                    <div>
                      <SectionTitle>Proficiências</SectionTitle>
                      <ProficiencyList proficiencyIds={currentClass?.proficiencies ?? []} />
                    </div>

                    {levelFeatures.length > 0 && (
                      <div>
                        <SectionTitle>Marcos do Nível</SectionTitle>
                        <div className="bg-surface border border-line rounded-lg p-3 space-y-1">
                          {levelFeatures.map((feat) => (
                            <p key={feat} className="text-xs text-ink flex items-start gap-2">
                              <span className="text-brand mt-0.5">⚔</span>
                              {feat}
                            </p>
                          ))}
                        </div>
                      </div>
                    )}
                  </aside>

                  <div>
                    <SectionTitle>Equipamentos</SectionTitle>
                    <EquipmentSheet />
                  </div>
                </div>
              </div>
            )}

            {/* ───────────── Magias & Poderes ──────────────── */}
            {sheetTab === "magic" && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="space-y-5">
                  <div>
                    <SectionTitle>Habilidades de Classe</SectionTitle>
                    <ClassAbilitiesManager />
                  </div>
                  <div>
                    <SectionTitle>Poderes da Devoção</SectionTitle>
                    <DevotionPowersBlock />
                  </div>
                </div>

                <div>
                  <SectionTitle>Magias</SectionTitle>
                  {sheetIsCaster && currentClass ? (
                    <SpellsBlock
                      spellIds={knownSpells}
                      derived={derived}
                      primaryClass={currentClass}
                      level={character.level}
                    />
                  ) : (
                    <p className="text-[11px] font-sans text-inkSoft px-1">
                      Esta classe não conjura magias.
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* ─────────────────── Perícias ─────────────────── */}
            {sheetTab === "skills" && (
              <SkillsRollPanel
                skillModifiers={derived?.skillModifiers ?? {}}
                situationalOptions={situationalOptions}
                history={rollHistory}
                pushRoll={pushRoll}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>
      <PendingChoicesDrawer />
    </div>
  );
}

// ─── Diálogo de confirmação de descarte (Voltar) ──────────────
// Modal discreto (não window.confirm), reaproveitando a stack de animação
// dos tooltips de linhagem: opacity + y + blur, easeOut.
function ConfirmDialog({
  open,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/60 backdrop-blur-sm px-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onCancel}
          role="dialog"
          aria-modal="true"
        >
          <motion.div
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, y: 10, scale: 0.97, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="bg-surface border border-line rounded-xl p-6 max-w-sm w-full shadow-2xl"
          >
            <h3 className="text-base font-serif font-bold text-brand mb-2">
              Voltar uma etapa?
            </h3>
            <p className="text-sm font-sans text-inkSoft leading-relaxed mb-5">
              Voltar vai desfazer as escolhas desta etapa — e os itens ou efeitos
              que elas concederam. Você poderá refazê-las.
            </p>
            <div className="flex gap-3">
              <button
                onClick={onCancel}
                className="flex-1 py-2 rounded-lg border border-line text-inkSoft font-sans text-sm transition-colors hover:border-line hover:text-ink"
              >
                Cancelar
              </button>
              <button
                onClick={onConfirm}
                className="flex-1 py-2 rounded-lg bg-surface2 border border-pv text-pv font-sans text-sm font-semibold transition-colors hover:bg-surface2"
              >
                Voltar e desfazer
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// Formata um modificador com sinal (+3 / −1). Usado em describeGrant.
function fmtMod(n: number): string {
  return n >= 0 ? `+${n}` : `${n}`;
}

// ─── Bônus situacionais (rótulos + descrição — camada à parte) ─
const ATTR_ABBR: Record<AttrKey, string> = {
  str: "FOR", dex: "DES", con: "CON", int: "INT", wis: "SAB", cha: "CAR",
};

function describeGrant(g: Grant, level: number): string {
  switch (g.type) {
    case "defense":    return `+${resolveScaled(g.value, level)} Defesa`;
    case "resistance": return `+${resolveScaled(g.value, level)} resist. a ${g.damageType}`;
    case "attribute":  return `${fmtMod(g.value)} ${ATTR_ABBR[g.attr]}`;
    case "skill":      return `treinado em ${g.skill}`;
    case "pv":         return `+${g.value !== undefined ? resolveScaled(g.value, level) : g.base ?? 0} PV`;
    case "pm":         return `+${g.value !== undefined ? resolveScaled(g.value, level) : g.base ?? 0} PM`;
    case "proficiency":return `proficiência: ${g.proficiencyId}`;
    default:           return g.type;
  }
}
function describeGrants(grants: Grant[], level: number): string {
  return grants.map((g) => describeGrant(g, level)).join(" · ");
}

// Valor numérico de um bônus situacional p/ somar a UMA rolagem de d20
// (atributo/Defesa/resistência). Grants não-numéricos (perícia treinada…) → 0.
function situationalValue(grants: Grant[], level: number): number {
  let v = 0;
  for (const g of grants) {
    if (g.type === "attribute") v += g.value;
    else if (g.type === "defense" || g.type === "resistance") v += resolveScaled(g.value, level);
  }
  return v;
}

const SITUATIONAL_LABEL: Record<string, string> = {
  subterraneo: "no subterrâneo",
  "sob-luz-do-sol": "sob luz do sol",
  "terreno-dificil": "em terreno difícil",
  flanqueando: "flanqueando",
  "alvo-indefeso": "vs. alvo indefeso",
};
const TYPE_LABEL: Record<string, string> = {
  "morto-vivo": "mortos-vivos",
  espirito: "espíritos",
  construto: "constructos",
  aberracao: "aberrações",
  demonio: "demônios",
};
function humanizeCondition(when: string): string {
  if (when.startsWith("vs-tipo:")) {
    const t = when.slice("vs-tipo:".length);
    return `vs. ${TYPE_LABEL[t] ?? t.replace(/-/g, " ")}`;
  }
  return SITUATIONAL_LABEL[when] ?? when.replace(/-/g, " ");
}

// ─── Poderes concedidos da Devoção (ficha final) ──────────────
const GRANTED_POWER_BY_ID: Record<string, (typeof GRANTED_POWERS)[number]> =
  Object.fromEntries(GRANTED_POWERS.map((p) => [p.id, p]));

// Descrição é texto licenciado (placeholder "// TODO" até o usuário preencher).
function powerDescription(d: string): string | null {
  const t = d.trim();
  return t.startsWith("//") || t.length === 0 ? null : t;
}

function DevotionPowersBlock() {
  const devotion = useCharacterStore((s) => s.devotion);
  if (!devotion) {
    return <p className="text-[11px] font-sans text-inkSoft px-1">Personagem sem devoção.</p>;
  }
  const powers = devotion.chosenPowers
    .map((id) => GRANTED_POWER_BY_ID[id])
    .filter((p): p is (typeof GRANTED_POWERS)[number] => !!p);
  return (
    <div className="space-y-2">
      {powers.length === 0 ? (
        <p className="text-[11px] font-sans text-inkSoft px-1">
          Nenhum poder concedido escolhido.
        </p>
      ) : (
        powers.map((p) => {
          const desc = powerDescription(p.description);
          return (
            <div key={p.id} className="bg-surface border border-line rounded-lg px-3 py-2">
              <p className="text-[12px] font-serif font-semibold text-ink">{p.nome}</p>
              {desc && (
                <p className="text-[10px] font-sans text-inkSoft leading-relaxed mt-0.5 whitespace-pre-line">
                  {desc}
                </p>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}

// ─── Barra de abas da ficha final (acessível, touch-friendly) ─
const SHEET_TABS: { id: SheetTab; label: string }[] = [
  { id: "overview", label: "Visão geral" },
  { id: "magic",    label: "Magias & Poderes" },
  { id: "skills",   label: "Perícias" },
];

function SheetTabs({ active, onChange }: { active: SheetTab; onChange: (t: SheetTab) => void }) {
  return (
    <div
      role="tablist"
      aria-label="Seções da ficha"
      className="flex gap-1 border-b border-line overflow-x-auto -mx-1 px-1"
    >
      {SHEET_TABS.map((t) => {
        const on = active === t.id;
        return (
          <button
            key={t.id}
            role="tab"
            aria-selected={on}
            onClick={() => onChange(t.id)}
            className={`relative shrink-0 px-4 py-2.5 text-sm font-sans font-semibold whitespace-nowrap transition-colors ${
              on ? "text-brand" : "text-inkSoft hover:text-ink"
            }`}
          >
            {t.label}
            {on && (
              <span
                aria-hidden
                className="absolute left-3 right-3 -bottom-px h-0.5 rounded-full bg-brand"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}

// ─── Componente auxiliar: badges de bônus de atributo ─────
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
          {ATTR_DISPLAY[key]} {entity[key] > 0 ? "+" : ""}
          {entity[key]}
        </span>
      ))}
    </div>
  );
}

// ─── Subcomponentes da ficha completa ─────────────────────

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-xs uppercase tracking-widest text-inkSoft font-sans font-semibold border-b border-line pb-1 mb-2">
      {children}
    </h2>
  );
}

function LevelBadge({ level, profBonus }: { level: number; profBonus: number }) {
  return (
    <div className="text-center bg-surface border border-line rounded-lg px-4 py-2">
      <div className="text-3xl font-bold text-brand">{level}</div>
      <div className="text-xs text-inkSoft">Nível</div>
      <div className="text-xs text-ink mt-1">Proficiência +{profBonus}</div>
    </div>
  );
}

function AttributeCard({
  label,
  value,
  modifier,
  raceBonus,
  itemBonus,
}: {
  label: string;
  value: number;
  modifier: number;
  raceBonus: number;
  itemBonus: number;
}) {
  const [showBreakdown, setShowBreakdown] = useState(false);

  return (
    <div
      className="bg-surface border border-line rounded-lg p-3 text-center cursor-pointer hover:border-brand/50 transition-colors relative"
      onClick={() => setShowBreakdown((p) => !p)}
      title="Clique para ver detalhamento"
    >
      <div className="text-[10px] uppercase tracking-wider text-inkSoft font-sans mb-1">
        {label}
      </div>
      <div className="text-2xl font-bold text-ink">{value}</div>
      <div
        className={`text-sm font-semibold mt-0.5 ${
          modifier >= 0 ? "text-ok" : "text-pv"
        }`}
      >
        {modifier >= 0 ? "+" : ""}
        {modifier}
      </div>
      {showBreakdown && (raceBonus !== 0 || itemBonus !== 0) && (
        <div className="absolute -bottom-20 left-0 right-0 z-10 bg-canvas border border-line rounded p-2 text-[10px] text-inkSoft font-sans">
          <div>Base: {value - raceBonus - itemBonus}</div>
          {raceBonus !== 0 && <div>Raça: +{raceBonus}</div>}
          {itemBonus !== 0 && <div>Itens: +{itemBonus}</div>}
        </div>
      )}
    </div>
  );
}

function CombatStats({ stats }: { stats: ReturnType<typeof useCharacterStats> }) {
  if (!stats) return null;
  return (
    <div className="grid grid-cols-2 gap-2">
      {[
        // Defesa → badge de aço na faixa de vitais; Iniciativa → bloco de
        // Resistências & Iniciativa (lido do motor). Aqui ficam os demais.
        { label: "Velocidade",value: `${stats.speed}m` },
        { label: "Ataque",    value: (stats.attackBonus >= 0 ? "+" : "") + stats.attackBonus },
      ].map((stat) => (
        <div
          key={stat.label}
          className="bg-surface border border-line rounded-lg p-2 text-center"
        >
          <div className="text-[10px] uppercase text-inkSoft font-sans">{stat.label}</div>
          <div className="text-lg font-bold text-brand">{stat.value}</div>
        </div>
      ))}
    </div>
  );
}

// ─── Faixa de vitais (PV + PM sobre painel escuro embutido) ───
// O glow bioluminescente só "acende" sobre fundo escuro, então a faixa vive
// num inset escuro DENTRO da ficha clara — o ciano pulsa, o carmesim ganha
// corpo, e vira o ponto focal mesmo no tema claro. Tudo deriva do estado:
// maxPm vem do seletor (maxMana); currentPm é play-state (clamp via updatePm).
function VitalsStrip({
  currentHp,
  maxHp,
  maxPm,
  derived,
}: {
  currentHp: number;
  maxHp: number;
  maxPm: number;
  derived: DerivedCharacter | null;
}) {
  const updateHp = useCharacterStore((s) => s.updateHp);
  const updatePm = useCharacterStore((s) => s.updatePm);
  const currentPmRaw = useCharacterStore((s) => s.currentPm);
  const pmBlocked = useCharacterStore((s) => !!s.devotion?.pmBlocked);

  // currentPm: null = ainda não rastreado → cheio; obrigação violada → 0.
  const currentPm = pmBlocked ? 0 : currentPmRaw ?? maxPm;
  const hpPct = maxHp > 0 ? Math.max(0, Math.min(100, (currentHp / maxHp) * 100)) : 0;
  const pmPct = maxPm > 0 ? Math.max(0, Math.min(100, (currentPm / maxPm) * 100)) : 0;
  const hpLow = hpPct <= 25;

  // Três leituras distintas sobre o mesmo painel escuro: PV carmesim,
  // PM ciano (glow), Defesa aço — o fundo escuro acende o glow do PM.
  return (
    <div className="rounded-xl border border-insetLine bg-inset p-4 shadow-inner shadow-black/40">
      <div className="flex flex-wrap items-stretch gap-4">
        {/* Barras de PV e PM */}
        <div className="flex-1 min-w-[200px]">
          {/* PV — carmesim (sangue), glow bem discreto p/ hierarquia */}
          <VitalBar
            label="Pontos de Vida"
            current={currentHp}
            max={maxHp}
            pct={hpPct}
            fillClass={`bg-gradient-to-r ${hpLow ? "from-alert2 to-pv" : "from-pv to-brand"} pv-glow`}
          />
          <div className="mt-2 flex gap-2">
            <VitalButton onClick={() => updateHp(currentHp - 1)} label="− Dano" />
            <VitalButton onClick={() => updateHp(currentHp + 1)} label="+ Cura" />
          </div>

          {/* PM — ciano bioluminescente: gradiente + glow + pulso (motion-safe) */}
          <div className="mt-4">
            <VitalBar
              label="Pontos de Mana"
              current={currentPm}
              max={maxPm}
              pct={pmPct}
              blocked={pmBlocked}
              fillClass="bg-gradient-to-r from-pmDeep to-pm mana-glow motion-safe:animate-mana-pulse"
            />
            <div className="mt-2 flex gap-2">
              <VitalButton
                onClick={() => updatePm(currentPm - 1, maxPm)}
                label="− Gastar"
                disabled={pmBlocked || maxPm === 0}
              />
              <VitalButton
                onClick={() => updatePm(currentPm + 1, maxPm)}
                label="+ Recuperar"
                disabled={pmBlocked || maxPm === 0}
              />
            </div>
            {pmBlocked && (
              <p className="mt-1.5 text-[10px] font-sans text-pm/70 leading-tight">
                PM bloqueado — obrigação da divindade violada. Recupera no próximo dia.
              </p>
            )}
          </div>
        </div>

        {/* Defesa — badge de aço (neutro), com composição no hover */}
        <DefenseInset derived={derived} />
      </div>
    </div>
  );
}

// Badge de Defesa em tom AÇO sobre o painel escuro — leitura neutra, distinta
// do carmesim (PV) e do ciano (PM). Lê o motor (defenseBreakdown).
function DefenseInset({ derived }: { derived: DerivedCharacter | null }) {
  const [hover, setHover] = useState(false);
  if (!derived) return null;

  const value = derived.defense;
  const b = derived.defenseBreakdown;
  const parts = ([
    { label: "Base", value: b.base },
    { label: "Destreza", value: b.dex },
    { label: "Armadura", value: b.armor },
    { label: "Escudo", value: b.shield },
    { label: "Tamanho", value: b.size },
    { label: "Outros", value: b.other },
  ] as const).filter((p) => p.value !== 0 || p.label === "Base");

  return (
    <div
      className="relative flex flex-col items-center justify-center rounded-lg border border-insetLine bg-white/5 px-4 py-3 min-w-[104px] cursor-help"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <div className="text-[10px] uppercase tracking-widest text-insetSoft font-sans flex items-center gap-1">
        <span aria-hidden>🛡</span> Defesa
      </div>
      {/* Aço = insetInk (neutro claro), não carmesim/ciano. */}
      <div className="text-4xl font-bold font-serif text-insetInk leading-none mt-1 tabular-nums">
        {value}
      </div>
      {derived.armorPenalty > 0 && (
        <p className="text-[9px] font-sans text-alert1 text-center mt-1 leading-tight">
          armadura −{derived.armorPenalty}
          {!derived.armorProficient && (
            <span className="block text-alert2">não-proficiente: também ataque/Reflexos</span>
          )}
        </p>
      )}

      <AnimatePresence>
        {hover && (
          <motion.div
            initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: 8, filter: "blur(4px)" }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="absolute z-50 top-full left-1/2 -translate-x-1/2 mt-2 w-48 pointer-events-none
                       rounded-lg border border-line bg-surface shadow-xl shadow-ink/10 p-3"
          >
            <span
              aria-hidden
              className="absolute bottom-full left-1/2 -translate-x-1/2 border-[5px] border-transparent border-b-surface"
            />
            <p className="text-[10px] uppercase tracking-widest text-inkSoft font-sans mb-1.5">
              Composição
            </p>
            <div className="space-y-0.5">
              {parts.map((p) => (
                <div key={p.label} className="flex items-center justify-between text-[11px] font-sans">
                  <span className="text-inkSoft">{p.label}</span>
                  <span className={p.value >= 0 ? "text-ink" : "text-pv"}>
                    {p.value >= 0 ? "+" : ""}{p.value}
                  </span>
                </div>
              ))}
              <div className="flex items-center justify-between text-[11px] font-sans border-t border-line pt-1 mt-1">
                <span className="text-ink font-semibold">Total</span>
                <span className="text-ink font-bold">{value}</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function VitalBar({
  label,
  current,
  max,
  pct,
  fillClass,
  blocked,
}: {
  label: string;
  current: number;
  max: number;
  pct: number;
  fillClass: string;
  blocked?: boolean;
}) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-[10px] uppercase tracking-widest text-insetSoft font-sans">
          {label}
          {blocked && <span className="ml-1">🔒</span>}
        </span>
        <span className="text-sm font-serif text-insetInk tabular-nums">
          {current} <span className="text-insetSoft">/ {max}</span>
        </span>
      </div>
      {/* Trilho SEM overflow-hidden: o glow (box-shadow) precisa transbordar.
          O fill é uma pílula arredondada sobre o trilho. */}
      <div className="relative h-2.5 rounded-full bg-insetLine/70">
        <motion.div
          className={`absolute left-0 top-0 h-full rounded-full ${fillClass}`}
          initial={false}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.4, ease: "easeOut" }}
        />
      </div>
    </div>
  );
}

function VitalButton({
  onClick,
  label,
  disabled,
}: {
  onClick: () => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="flex-1 rounded-md border border-insetLine bg-white/5 py-1 text-[11px] font-sans text-insetSoft transition-colors hover:bg-white/10 hover:text-insetInk disabled:opacity-40 disabled:cursor-not-allowed"
    >
      {label}
    </button>
  );
}

// ─── Bloco de Magias (ficha final) ────────────────────────────
// Cabeçalho (conhecidas/capacidade · círculo máx · chave/CD) + lista agrupada
// por círculo com as cores de escola. Lê spellsKnown/maxCircle/CD do motor e o
// catálogo SPELLS (populado pelo usuário) — não embute dados de magia.
function SpellsBlock({
  spellIds,
  derived,
  primaryClass,
  level,
}: {
  spellIds: string[];
  derived: DerivedCharacter | null;
  primaryClass: { name: string; primaryAttribute: AttrKey };
  level: number;
}) {
  const known = spellIds
    .map((id) => SPELLS.find((s) => s.id === id))
    .filter((s): s is SpellDef => !!s);

  // Capacidade: spellsKnown do motor (se a classe tem progressão) ou o
  // orçamento inicial da classe como fallback. "atual" = nº de conhecidas.
  const capacity = derived?.spellsKnown ?? getSpellBudget(primaryClass.name);
  const maxCircleVal = derived?.maxCircle ?? 1;
  const isDivine = !!derived?.hasDivineSpellcasting;
  // Magia divina força chave = Sabedoria; senão a chave da classe.
  const keyAttr: AttrKey = isDivine ? "wis" : primaryClass.primaryAttribute;
  const cd = derived ? derived.cd(keyAttr) : 10 + Math.floor(level / 2);

  // Agrupa por círculo (0 = truques, depois 1..5 ascendente).
  const byCircle = new Map<number, SpellDef[]>();
  for (const sp of known) {
    const arr = byCircle.get(sp.circle) ?? [];
    arr.push(sp);
    byCircle.set(sp.circle, arr);
  }
  const circles = [...byCircle.keys()].sort((a, b) => a - b);

  return (
    <div className="space-y-3">
      {/* Cabeçalho do bloco */}
      <div className="bg-surface border border-line rounded-lg p-3 flex flex-wrap gap-x-6 gap-y-2">
        <HeaderStat label="Conhecidas" value={`${known.length} / ${capacity}`} />
        <HeaderStat label="Círculo máx." value={`${maxCircleVal}º`} />
        <HeaderStat label={isDivine ? "Chave · divina" : "Chave"} value={ATTR_ABBR[keyAttr]} />
        <HeaderStat label="CD" value={`${cd}`} />
      </div>

      {/* Aviso de que o detalhe completo existe (texto adapta ao dispositivo). */}
      {known.length > 0 && <SpellDetailHint className="px-1" />}

      {known.length === 0 ? (
        <p className="text-[11px] font-sans text-inkSoft px-1">Nenhuma magia conhecida ainda.</p>
      ) : (
        circles.map((c) => (
          <div key={c}>
            <h4 className="text-[10px] uppercase tracking-widest text-inkSoft font-sans mb-1.5">
              {c === 0 ? "Truques" : `${c}º Círculo`}
            </h4>
            <div className="grid grid-cols-1 gap-2">
              {byCircle.get(c)!.map((sp) => (
                <SpellCard key={sp.id} spell={sp} />
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  );
}

function HeaderStat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[9px] uppercase tracking-widest text-inkSoft font-sans">{label}</div>
      <div className="text-base font-bold font-serif text-ink tabular-nums">{value}</div>
    </div>
  );
}

function SpellCard({ spell }: { spell: SpellDef }) {
  const colors = SCHOOL_COLORS[spell.school];
  // Mesmo popover do passo de seleção (DRY): resumida sempre no card, detalhe
  // completo (mecânica + aprimoramentos) sob demanda por hover/ⓘ/teclado.
  // pr-9 reserva o canto superior direito para o gatilho ⓘ.
  return (
    <SpellDetailPopover spell={spell} triggerClassName="top-2 right-2">
      <div className={`rounded-lg border px-3 py-2.5 pr-9 transition-colors ${colors.card}`}>
        <div className="flex items-center gap-2 mb-1 flex-wrap">
          <p className="text-sm font-serif font-semibold text-ink leading-tight">{spell.name}</p>
          <span
            className={`text-[8px] font-sans font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-full border shrink-0 ${colors.badge}`}
          >
            {spell.school}
          </span>
        </div>
        <p className="text-[10px] font-sans text-inkSoft leading-snug line-clamp-2">
          {spellSummary(spell)}
        </p>
        <div className="mt-1.5 flex items-center gap-3 text-[10px] font-sans text-inkSoft">
          <span>{spell.cost} PM</span>
          <span>{spell.circle === 0 ? "truque" : `${spell.circle}º círc.`}</span>
        </div>
      </div>
    </SpellDetailPopover>
  );
}
