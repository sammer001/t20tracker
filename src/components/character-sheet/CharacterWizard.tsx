"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useCharacterStore } from "../../store/character-store";
import { ClassAbilitiesManager } from "./ClassAbilitiesManager";
import { DevotionSelection } from "./DevotionSelection";
import { AttributeGenerator } from "./AttributeGenerator";
import { SkillSelection } from "./SkillSelection";
import { OriginSelection } from "./OriginSelection";
import { StartingEquipment } from "./StartingEquipment";
import { SpellbookSelection } from "./SpellbookSelection";

type WizardStepId =
  | "class-abilities"
  | "devotion"
  | "attributes"
  | "skills"
  | "origin"
  | "inventory"
  | "spellbook";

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

export function CharacterWizard({ onComplete }: { onComplete: () => void }) {
  const isCaster = useCharacterStore((s) => !!s.character?.classes[0]?.class.isCaster);
  const classAbilitiesChoices = useCharacterStore((s) => s.classAbilitiesChoices);
  const devotion = useCharacterStore((s) => s.devotion);
  const flexibleRacialBonuses = useCharacterStore((s) => s.flexibleRacialBonuses);
  const classTrainedSkills = useCharacterStore((s) => s.classTrainedSkills);
  const intTrainedSkills = useCharacterStore((s) => s.intTrainedSkills);
  const origin = useCharacterStore((s) => s.origin);
  const knownSpells = useCharacterStore((s) => s.knownSpells);
  const revertClassAbilities = useCharacterStore((s) => s.revertClassAbilities);
  const clearDevotion = useCharacterStore((s) => s.clearDevotion);
  const clearFlexibleBonuses = useCharacterStore((s) => s.clearFlexibleBonuses);
  const clearTrainedSkills = useCharacterStore((s) => s.clearTrainedSkills);
  const setOrigin = useCharacterStore((s) => s.setOrigin);
  const clearSpells = useCharacterStore((s) => s.clearSpells);

  const [stepIndex, setStepIndex] = useState(0);
  const [direction, setDirection] = useState<"forward" | "back">("forward");
  const [confirmBackOpen, setConfirmBackOpen] = useState(false);
  const reduceMotion = useReducedMotion();

  // Grimório só aparece para conjuradores.
  const stepIds = useMemo<WizardStepId[]>(() => {
    const ids: WizardStepId[] = [
      "class-abilities", "devotion", "attributes", "skills", "origin", "inventory",
    ];
    if (isCaster) ids.push("spellbook");
    return ids;
  }, [isCaster]);

  function goNext() {
    if (stepIndex >= stepIds.length - 1) {
      onComplete();
      return;
    }
    setDirection("forward");
    setStepIndex((i) => i + 1);
  }

  function stepHasCommitment(id: WizardStepId): boolean {
    switch (id) {
      case "class-abilities": return Object.keys(classAbilitiesChoices).length > 0;
      case "devotion":        return !!devotion;
      case "attributes":      return flexibleRacialBonuses.length > 0;
      case "skills":          return classTrainedSkills.length + intTrainedSkills.length > 0;
      case "origin":          return !!origin;
      case "spellbook":       return knownSpells.length > 0;
      default:                return false; // inventário: pool livre, sem "escolha resolvida"
    }
  }

  function revertStep(id: WizardStepId) {
    switch (id) {
      case "class-abilities": revertClassAbilities(); break;
      case "devotion":        clearDevotion(); break;
      case "attributes":      clearFlexibleBonuses(); break;
      case "skills":          clearTrainedSkills(); break;
      case "origin":          setOrigin(null); break; // limpa origem + benefícios + itens de origem injetados
      case "spellbook":       clearSpells(); break;
    }
  }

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
      case "class-abilities": return <ClassAbilitiesManager onConfirm={goNext} />;
      case "devotion":        return <DevotionSelection onConfirm={goNext} />;
      case "attributes":      return <AttributeGenerator onConfirm={goNext} />;
      case "skills":          return <SkillSelection onConfirm={goNext} />;
      case "origin":          return <OriginSelection onConfirm={goNext} />;
      case "inventory":       return <StartingEquipment onConfirm={goNext} />;
      case "spellbook":       return <SpellbookSelection onConfirm={goNext} />;
      default:                return null;
    }
  }

  // Direcional: avançar entra pela direita/sai pela esquerda; voltar inverte.
  // prefers-reduced-motion → degrada para fade puro (sem deslize).
  const slide = reduceMotion ? 0 : 32;
  const variants = {
    enter: (dir: "forward" | "back") => ({ opacity: 0, x: dir === "forward" ? slide : -slide }),
    center: { opacity: 1, x: 0 },
    exit: (dir: "forward" | "back") => ({ opacity: 0, x: dir === "forward" ? -slide : slide }),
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

      <ConfirmDialog
        open={confirmBackOpen}
        onCancel={() => setConfirmBackOpen(false)}
        onConfirm={performBack}
      />
    </div>
  );
}
