"use client";

import { useMemo, useState, type CSSProperties } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useCharacterStore } from "../../store/character-store";
import { DevotionSelection } from "./DevotionSelection";
import { AttributeGenerator } from "./AttributeGenerator";
import { SkillSelection } from "./SkillSelection";
import { OriginSelection } from "./OriginSelection";
import { StartingEquipment } from "./StartingEquipment";
import { SpellbookSelection } from "./SpellbookSelection";
import { IdentityStep } from "./IdentityStep";
import { RaceSelection } from "./RaceSelection";
import { ClassSelection } from "./ClassSelection";
import { CreationRail, type RailEntry } from "./CreationRail";
import { computeStepStatus, stepsToRevert, type CreationStepId } from "../../lib/character/creationFlow";
import type { RaceOption, ClassOption } from "../../lib/character/buildCharacter";
import { useStickyTopOffset } from "./sheet/SheetTabs";
import { botaoPerigo, botaoSecundario } from "../ui/estilos";

const STEP_LABELS: Record<CreationStepId, string> = {
  identity: "Nome", race: "Raça", class: "Classe",
  devotion: "Devoção", attributes: "Atributos",
  skills: "Perícias", origin: "Origem", inventory: "Inventário", spellbook: "Grimório",
};

function ConfirmDialog({ open, onCancel, onConfirm }: { open: boolean; onCancel: () => void; onConfirm: () => void; }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/60 backdrop-blur-sm px-4"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }} onClick={onCancel} role="dialog" aria-modal="true"
        >
          <motion.div
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, y: 10, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="w-full max-w-sm rounded-2xl border border-line bg-surface p-6 shadow-2xl"
          >
            <h3 className="mb-2 font-serif text-xl font-bold text-ink">Voltar para esta etapa?</h3>
            <p className="mb-6 font-sans text-sm leading-relaxed text-inkSoft">
              Revisitar vai desfazer as escolhas das etapas seguintes — e os efeitos que elas concederam. Você poderá refazê-las.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button onClick={onCancel} className={botaoSecundario}>Cancelar</button>
              <button onClick={onConfirm} className={botaoPerigo}>Voltar e desfazer</button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function CharacterWizard({
  races,
  classes,
  onComplete,
}: {
  races: RaceOption[];
  classes: ClassOption[];
  onComplete: () => void;
}) {
  const isCaster = useCharacterStore((s) => !!s.character?.classes[0]?.class.isCaster);
  const draftName = useCharacterStore((s) => s.draftName);
  const draftRaceId = useCharacterStore((s) => s.draftRaceId);
  const draftClassId = useCharacterStore((s) => s.draftClassId);
  const devotion = useCharacterStore((s) => s.devotion);
  const flexibleRacialBonuses = useCharacterStore((s) => s.flexibleRacialBonuses);
  const classTrainedSkills = useCharacterStore((s) => s.classTrainedSkills);
  const intTrainedSkills = useCharacterStore((s) => s.intTrainedSkills);
  const origin = useCharacterStore((s) => s.origin);
  const knownSpells = useCharacterStore((s) => s.knownSpells);
  const clearDevotion = useCharacterStore((s) => s.clearDevotion);
  const clearFlexibleBonuses = useCharacterStore((s) => s.clearFlexibleBonuses);
  const clearTrainedSkills = useCharacterStore((s) => s.clearTrainedSkills);
  const setOrigin = useCharacterStore((s) => s.setOrigin);
  const clearSpells = useCharacterStore((s) => s.clearSpells);
  const resetToDraft = useCharacterStore((s) => s.resetToDraft);

  const [stepIndex, setStepIndex] = useState(0);
  const [maxReached, setMaxReached] = useState(0);
  const [direction, setDirection] = useState<"forward" | "back">("forward");
  const [pendingJump, setPendingJump] = useState<number | null>(null);
  const reduceMotion = useReducedMotion();
  // Altura do menu do site: os passos grudam o rodapé, o detalhe da opção e
  // os contadores abaixo dela (ver passo/PassoDoWizard).
  const topoFixo = useStickyTopOffset();

  const stepIds = useMemo<CreationStepId[]>(() => {
    const ids: CreationStepId[] = [
      "identity", "race", "class", "devotion", "attributes", "skills", "origin", "inventory",
    ];
    if (isCaster) ids.push("spellbook");
    return ids;
  }, [isCaster]);

  function stepHasCommitment(id: CreationStepId): boolean {
    switch (id) {
      case "identity":        return draftName.trim().length > 0;
      case "race":            return !!draftRaceId;
      case "class":           return !!draftClassId;
      case "devotion":        return !!devotion;
      case "attributes":      return flexibleRacialBonuses.length > 0;
      case "skills":          return classTrainedSkills.length + intTrainedSkills.length > 0;
      case "origin":          return !!origin;
      case "spellbook":       return knownSpells.length > 0;
      default:                return false;
    }
  }

  function revertStep(id: CreationStepId) {
    switch (id) {
      case "race":
      case "class":           resetToDraft(); break;
      case "devotion":        clearDevotion(); break;
      case "attributes":      clearFlexibleBonuses(); break;
      case "skills":          clearTrainedSkills(); break;
      case "origin":          setOrigin(null); break;
      case "spellbook":       clearSpells(); break;
    }
  }

  function goNext() {
    if (stepIndex >= stepIds.length - 1) { onComplete(); return; }
    setDirection("forward");
    const next = stepIndex + 1;
    setStepIndex(next);
    setMaxReached((m) => Math.max(m, next));
  }

  function performJump(target: number) {
    for (const id of stepsToRevert(stepIds, stepIndex, target, stepHasCommitment)) revertStep(id);
    setDirection("back");
    setStepIndex(target);
    setMaxReached(target);
    setPendingJump(null);
  }

  function requestJump(target: number) {
    if (target >= stepIndex) return;
    if (stepsToRevert(stepIds, stepIndex, target, stepHasCommitment).length > 0) setPendingJump(target);
    else performJump(target);
  }

  const railEntries: RailEntry[] = computeStepStatus(stepIds, stepIndex, maxReached).map((s) => ({
    id: s.id, label: STEP_LABELS[s.id], status: s.status,
  }));

  // Etapa anterior no trilho — a mesma reversão usada pelo clique no CreationRail.
  // undefined na primeira etapa (nada pra voltar).
  const onBack = stepIndex > 0 ? () => requestJump(stepIndex - 1) : undefined;

  function renderActiveStep() {
    switch (stepIds[stepIndex]) {
      case "identity":        return <IdentityStep onConfirm={goNext} />;
      case "race":            return <RaceSelection races={races} onConfirm={goNext} onBack={onBack} />;
      case "class":           return <ClassSelection races={races} classes={classes} onConfirm={goNext} onBack={onBack} />;
      case "devotion":        return <DevotionSelection onConfirm={goNext} onBack={onBack} />;
      case "attributes":      return <AttributeGenerator onConfirm={goNext} onBack={onBack} />;
      case "skills":          return <SkillSelection onConfirm={goNext} onBack={onBack} />;
      case "origin":          return <OriginSelection onConfirm={goNext} onBack={onBack} />;
      case "inventory":       return <StartingEquipment onConfirm={goNext} onBack={onBack} />;
      case "spellbook":       return <SpellbookSelection onConfirm={goNext} onBack={onBack} />;
      default:                return null;
    }
  }

  // Só usado no ramo com framer-motion abaixo (reduceMotion pula pra um <div> puro).
  const slide = 32;
  const variants = {
    enter: (dir: "forward" | "back") => ({ opacity: 0, x: dir === "forward" ? slide : -slide }),
    center: { opacity: 1, x: 0 },
    exit: (dir: "forward" | "back") => ({ opacity: 0, x: dir === "forward" ? -slide : slide }),
  };

  return (
    // overflow-x-CLIP, não hidden: `hidden` faz deste div um contêiner de
    // rolagem, e aí nenhum `sticky` dos passos gruda na janela.
    <div
      className="relative min-h-screen overflow-x-clip bg-canvas"
      style={{ "--topo-fixo": `${topoFixo || 64}px` } as CSSProperties}
    >
      <CreationRail entries={railEntries} onJump={(_id, i) => requestJump(i)} />
      <div className="md:pl-[220px]">
        {reduceMotion ? (
          // prefers-reduced-motion: pula o AnimatePresence inteiramente. Com
          // mode="wait", a troca de passo só comita no DOM depois que a
          // animação de SAÍDA do passo anterior dispara onAnimationComplete —
          // e com reduced-motion isso nunca acontece de forma confiável,
          // travando o assistente no passo atual (bug real, achado ao testar
          // a criação de personagem no navegador). Sem framer aqui, a troca
          // de passo é instantânea, que é o comportamento correto para quem
          // pediu menos movimento.
          <div key={stepIds[stepIndex]}>{renderActiveStep()}</div>
        ) : (
          <AnimatePresence mode="wait" custom={direction} initial={false}>
            <motion.div
              key={stepIds[stepIndex]}
              custom={direction}
              variants={variants}
              initial="enter" animate="center" exit="exit"
              transition={{ duration: 0.3, ease: "easeOut" }}
            >
              {renderActiveStep()}
            </motion.div>
          </AnimatePresence>
        )}
      </div>

      <ConfirmDialog
        open={pendingJump !== null}
        onCancel={() => setPendingJump(null)}
        onConfirm={() => pendingJump !== null && performJump(pendingJump)}
      />
    </div>
  );
}
