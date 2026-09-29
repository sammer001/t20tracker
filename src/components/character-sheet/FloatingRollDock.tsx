"use client";

// ============================================================
// DOCK FLUTUANTE DE ROLAGEM — Ficha Final (gameplay, não a criação)
// ============================================================
// FAB vermelho (primário) expande em 3 atalhos: Ataque Físico (Luta/
// Pontaria), Grimório (magias conhecidas) e Perícias (tudo o mais —
// resistências, iniciativa, perícias gerais). Cada um abre um SelectionDrawer
// já existente no design system reaproveitando o motor de rolagem do
// SkillsRollPanel (filtrado por perícia) em vez de um sistema novo.
// history/pushRoll vêm de cima — o mesmo log da aba "Perícias" da ficha.
//
// As gavetas moram em ./rolagem/: ataque (WeaponRollPicker), magia
// (SpellRollPicker), habilidades que mudam a rolagem e as peças do dock.

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Dices, Swords, WandSparkles, ListChecks, Dice6, X } from "lucide-react";
import { useState } from "react";
import { COMBAT_TOGGLE_GRANTS as COMBAT_GRANTS, SKILL_TOGGLE_GRANTS as SKILL_GRANTS, HEAL_TOGGLE_GRANTS as HEAL_GRANTS } from "../../lib/ui/activeAbilities";
import { DiceRollPanel } from "./DiceRollPanel";
import { DockButton } from "./rolagem/DockParts";
import { HealingAbilityPicker, UsurparPicker, ActiveAbilityToggles } from "./rolagem/habilidades";
import { SelectionDrawer } from "../ui/SelectionDrawer";
import { SkillsRollPanel, type RollEntry, type SituationalOption } from "./SkillsRollPanel";
import { SpellRollPicker } from "./rolagem/SpellRollPicker";
import { WeaponRollPicker, ManeuverPicker } from "./rolagem/WeaponRollPicker";
import { type DerivedCharacter } from "../../lib/engine/character";

type DrawerId = "attack" | "spell" | "skills" | "dice" | null;

const ATTACK_SKILLS = new Set(["Luta", "Pontaria"]);

export function FloatingRollDock({
  skillModifiers,
  situationalOptions,
  knownSpells,
  derived,
  sheetIsCaster,
  history,
  pushRoll,
}: {
  skillModifiers: Record<string, number>;
  situationalOptions: SituationalOption[];
  knownSpells: string[];
  derived: DerivedCharacter | null;
  sheetIsCaster: boolean;
  history: RollEntry[];
  pushRoll: (e: RollEntry) => void;
}) {
  const [open, setOpen] = useState(false);
  const [drawer, setDrawer] = useState<DrawerId>(null);
  const reduce = useReducedMotion();

  function openDrawer(id: DrawerId) {
    setDrawer(id);
    setOpen(false);
  }

  // Últimas 3 no dock — o log completo (5) continua na aba Perícias.
  const compactHistory = history.slice(0, 3);

  return (
    <>
      {/* Canto oposto ao FAB de "escolhas pendentes" (PendingChoicesDrawer,
          fixed bottom-4 right-4) — dois flutuantes independentes não devem
          disputar o mesmo canto. */}
      <div className="fixed bottom-6 left-6 z-40 flex flex-col items-start gap-3">
        <AnimatePresence>
          {open && (
            <>
              <DockButton
                label="Rolar ataque físico"
                Icon={Swords}
                bg="rgb(var(--accentBlue))"
                delay={0}
                onClick={() => openDrawer("attack")}
              />
              <DockButton
                label="Rolar magia do grimório"
                Icon={WandSparkles}
                bg="rgb(var(--pmInk))"
                delay={reduce ? 0 : 0.04}
                onClick={() => openDrawer("spell")}
              />
              <DockButton
                label="Rolar perícia"
                Icon={ListChecks}
                bg="rgb(var(--accentPurple))"
                delay={reduce ? 0 : 0.08}
                onClick={() => openDrawer("skills")}
              />
              {/* Rolagem livre: o "rola um d6 aí" do mestre não sai de nada
                  cadastrado na ficha, e sem este atalho a mesa ia pro rolador
                  do Google no meio da sessão. */}
              <DockButton
                label="Rolar dado avulso"
                Icon={Dice6}
                bg="rgb(var(--accentGold))"
                delay={reduce ? 0 : 0.12}
                onClick={() => openDrawer("dice")}
              />
            </>
          )}
        </AnimatePresence>

        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-label={open ? "Fechar menu de rolagem" : "Abrir menu de rolagem"}
          aria-expanded={open}
          className="flex h-14 w-14 items-center justify-center rounded-full bg-brand shadow-lg shadow-ink/20 transition-transform motion-safe:active:scale-90 hover:bg-brandDark"
        >
          <motion.span
            animate={{ rotate: open ? 135 : 0 }}
            transition={{ duration: reduce ? 0.1 : 0.2, ease: "easeOut" }}
            className="flex items-center justify-center"
          >
            {open ? (
              <X className="h-6 w-6 text-surface" strokeWidth={2} aria-hidden />
            ) : (
              <Dices className="h-6 w-6 text-surface" strokeWidth={1.75} aria-hidden />
            )}
          </motion.span>
        </button>
      </div>

      <SelectionDrawer open={drawer === "attack"} onClose={() => setDrawer(null)} title="Ataque Físico">
        <SkillsRollPanel
          skillModifiers={skillModifiers}
          trainedSkills={derived?.trainedSkills}
          situationalOptions={situationalOptions}
          history={compactHistory}
          pushRoll={pushRoll}
          filter={(name) => ATTACK_SKILLS.has(name)}
          restLabel="Acerto"
        >
          {/* Dentro do painel: divide o campo de resultado, e recebe o bônus
              situacional ativo para o ataque por arma bater com o genérico. */}
          {({ situational }) => (
            <>
              <ActiveAbilityToggles derived={derived} grantTypes={COMBAT_GRANTS} />
              <WeaponRollPicker
                derived={derived}
                skillModifiers={skillModifiers}
                situational={situational}
                pushRoll={pushRoll}
              />
              <ManeuverPicker
                derived={derived}
                skillModifiers={skillModifiers}
                situational={situational}
                pushRoll={pushRoll}
              />
            </>
          )}
        </SkillsRollPanel>
      </SelectionDrawer>

      <SelectionDrawer open={drawer === "spell"} onClose={() => setDrawer(null)} title="Grimório">
        {/* Habilidade de cura (Cura pelas Maos) nao e magia, mas e a mesma
            gaveta de "coisa que eu conjuro/invoco" — e o Paladino nao teria
            onde rolar de outro jeito. */}
        <ActiveAbilityToggles derived={derived} grantTypes={HEAL_GRANTS} />
        <HealingAbilityPicker derived={derived} pushRoll={pushRoll} />
        <UsurparPicker derived={derived} skillModifiers={skillModifiers} pushRoll={pushRoll} />
        <SpellRollPicker
          knownSpells={knownSpells}
          derived={derived}
          sheetIsCaster={sheetIsCaster}
          history={compactHistory}
          pushRoll={pushRoll}
        />
      </SelectionDrawer>

      <SelectionDrawer open={drawer === "dice"} onClose={() => setDrawer(null)} title="Dados">
        <DiceRollPanel pushRoll={pushRoll} />
      </SelectionDrawer>

      <SelectionDrawer open={drawer === "skills"} onClose={() => setDrawer(null)} title="Perícias">
        <SkillsRollPanel
          skillModifiers={skillModifiers}
          trainedSkills={derived?.trainedSkills}
          situationalOptions={situationalOptions}
          history={compactHistory}
          pushRoll={pushRoll}
          filter={(name) => !ATTACK_SKILLS.has(name)}
        >
          {() => <ActiveAbilityToggles derived={derived} grantTypes={SKILL_GRANTS} />}
        </SkillsRollPanel>
      </SelectionDrawer>
    </>
  );
}
