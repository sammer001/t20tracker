"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useState } from "react";
import { EditTrainedSkillsButton } from "./EditTrainedSkillsPanel";
import { EquipmentSheet } from "./EquipmentSheet";
import { FloatingRollDock } from "./FloatingRollDock";
import { SkillsRollPanel } from "./SkillsRollPanel";
import { SheetModeProvider } from "./sheetMode";
import { useSheetViewModel } from "./useSheetViewModel";
import { GrimoireTab, SpellsAside } from "./sheet/GrimoireTab";
import { OverviewTab } from "./sheet/OverviewTab";
import { PowersTab } from "./sheet/PowersTab";
import { SheetHeader } from "./sheet/SheetHeader";
import { SectionTitle } from "./sheet/SheetPrimitives";
import { type SheetTab, SheetTabs, useIsDesktop, useStickyTopOffset } from "./sheet/SheetTabs";
import { VitalsBar } from "./sheet/VitalsBar";

// A ficha é montada por partes, uma por arquivo em ./sheet/: cabeçalho, faixa
// de vitais, abas e o conteúdo de cada aba. Aqui fica só a COMPOSIÇÃO — qual
// aba está ativa, a faixa grudada no topo, a transição entre abas e o dock de
// rolagem. O que mostrar vem de useSheetViewModel.

// ─── Componente principal ─────────────────────────────────

// O modo (consulta × edição) vale para a ÁRVORE inteira: dano/cura, equipar,
// rolar dado e sub-escolhas vivem em componentes distantes daqui. O provider
// fica neste invólucro e o corpo continua sendo um componente normal.
export function CharacterSheetView({ readOnly = false }: { readOnly?: boolean }) {
  return (
    <SheetModeProvider readOnly={readOnly}>
      <SheetBody readOnly={readOnly} />
    </SheetModeProvider>
  );
}

function SheetBody({ readOnly }: { readOnly: boolean }) {
  // O que MOSTRAR vem do view-model (lê a store, roda os efeitos de espelho,
  // monta as estruturas derivadas). O que fica aqui é COMO DISPOR.
  const {
    character,
    derived,
    updateLevel,
    situationalOptions,
    spellsParaRolar,
    knownSpells,
    grantedSpells,
    sheetIsCaster,
    currentClass,
    deityName,
    rollHistory,
    pushRoll,
  } = useSheetViewModel(readOnly);

  // Presentação pura, e por isso não saiu: aba ativa, deslocamento do topo
  // grudado e preferência de movimento reduzido não são dados da ficha.
  const [sheetTab, setSheetTab] = useState<SheetTab>("overview");
  const stickyTop = useStickyTopOffset();
  const reduceMotion = useReducedMotion();
  const isDesktop = useIsDesktop();

  if (!character || !derived) return null;

  // No PC o inventário mora na Visão geral (ver useIsDesktop); quem estava na
  // aba Inventário e alargou a janela cai na Visão geral em vez de numa aba
  // que sumiu da barra.
  const tab: SheetTab = isDesktop && sheetTab === "inventory" ? "overview" : sheetTab;
  const spellIdsDaFicha = sheetIsCaster ? knownSpells : [];
  const comColunaDeMagias =
    isDesktop && (spellIdsDaFicha.length > 0 || grantedSpells.length > 0);

  return (
    <div className="min-h-screen bg-canvas text-ink font-serif">
      <div className="h-1 bg-gradient-to-r from-brandDark via-brand to-brandDark" aria-hidden />
      <SheetHeader
        character={character}
        deityName={deityName}
        readOnly={readOnly}
        onLevelChange={updateLevel}
      />

      {/* Faixa de vitais + abas GRUDADAS no topo.
          PV/PM/Defesa são o que se consulta o tempo todo em jogo, e viviam
          dentro da aba "Visão geral": sumiam ao rolar a página e nem existiam
          nas outras abas. `top` desconta a altura da SiteNav, que também é
          sticky — sem isso a faixa pararia ATRÁS da barra translúcida. */}
      <div
        style={{ top: stickyTop }}
        className="sticky z-30 border-b border-line bg-canvas/95 backdrop-blur"
      >
        <div className="max-w-7xl mx-auto px-4 pt-3">
          <VitalsBar
            currentHp={character.currentHp}
            maxHp={derived.maxPv}
            maxPm={derived.maxPm}
            derived={derived}
          />
          <div className="mt-2.5">
            <SheetTabs
              active={tab}
              onChange={setSheetTab}
              hidden={isDesktop ? ["inventory"] : []}
            />
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 pb-8">
        {/* mode="wait" REMOVIDO de propósito: com prefers-reduced-motion, o
            AnimatePresence "wait" só monta a nova aba após o onAnimationComplete
            da SAÍDA da aba anterior — e sob reduced-motion esse evento não dispara
            de forma confiável, travando a ficha na primeira aba (mesmo bug já
            corrigido no CharacterWizard). Sem "wait", a aba nova monta na hora. */}
        <AnimatePresence initial={false}>
          <motion.div
            key={tab}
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
            {tab === "overview" && (
              <div
                className={
                  comColunaDeMagias
                    ? "grid grid-cols-[minmax(0,1fr)_17rem] xl:grid-cols-[minmax(0,1fr)_20rem] gap-8"
                    : undefined
                }
              >
                <div className="space-y-8 min-w-0">
                  <OverviewTab
                    derived={derived}
                    readOnly={readOnly}
                    proficiencyIds={currentClass?.proficiencies ?? []}
                  />
                  {isDesktop && (
                    <div>
                      <SectionTitle>Equipamentos</SectionTitle>
                      <EquipmentSheet />
                    </div>
                  )}
                </div>
                {comColunaDeMagias && (
                  <aside>
                    <SpellsAside
                      spellIds={spellIdsDaFicha}
                      grantedSpellIds={grantedSpells}
                      derived={derived}
                      onOpenGrimoire={() => setSheetTab("grimoire")}
                    />
                  </aside>
                )}
              </div>
            )}

            {tab === "skills" && (
              <div className="space-y-3">
                {!readOnly && (
                  <div className="flex justify-end">
                    <EditTrainedSkillsButton />
                  </div>
                )}
                <SkillsRollPanel
                  skillModifiers={derived?.skillModifiers ?? {}}
                  trainedSkills={derived?.trainedSkills}
                  situationalOptions={situationalOptions}
                  history={rollHistory}
                  pushRoll={pushRoll}
                />
              </div>
            )}

            {tab === "grimoire" && (
              <GrimoireTab
                derived={derived}
                currentClass={currentClass}
                sheetIsCaster={sheetIsCaster}
                knownSpells={knownSpells}
                grantedSpells={grantedSpells}
                level={character.level}
              />
            )}

            {tab === "powers" && (
              <PowersTab />
            )}

            {tab === "inventory" && (
              <div>
                <SectionTitle>Equipamentos</SectionTitle>
                <EquipmentSheet />
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Mestre consultando ficha alheia: sem dock de rolagem — ele não joga
          pelo jogador (ver sheetMode.tsx). As escolhas pendentes saíram para
          o cabeçalho. */}
      {!readOnly && (
        <FloatingRollDock
          skillModifiers={derived?.skillModifiers ?? {}}
          situationalOptions={situationalOptions}
          knownSpells={spellsParaRolar}
          derived={derived}
          sheetIsCaster={sheetIsCaster}
          history={rollHistory}
          pushRoll={pushRoll}
        />
      )}
    </div>
  );
}
