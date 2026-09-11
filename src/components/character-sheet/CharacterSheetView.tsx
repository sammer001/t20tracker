"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Sword, Shield, Lock } from "lucide-react";
import { useCharacterStore } from "../../store/character-store";
import { type DerivedCharacter } from "../../lib/engine/character";
import { useDerivedCharacter } from "../../hooks/useDerivedCharacter";
import { pickByLevel, scaledDisplayValue, trainingBonus } from "../../lib/engine/grants";
import { ATTRIBUTE_LABELS, T20_LEVEL_TABLE } from "../../types/index";
import {
  SPELLS, SCHOOL_COLORS, getSpellBudget, spellSummary,
  type SpellDef,
} from "../../lib/constants/spells";
import { SpellDetailPopover, SpellDetailHint } from "./SpellDetailPopover";
import { SkillsRollPanel, type RollEntry } from "./SkillsRollPanel";
import { FloatingRollDock } from "./FloatingRollDock";
import { GRANTED_POWERS } from "../../lib/data/grantedPowers";
import { ORIGIN_BY_ID } from "../../lib/constants/origins";
import { getRaceGrants } from "../../lib/constants/raceGrants";
import { getAbilityDef } from "../../lib/data/abilities";
import { originBenefits } from "../../lib/ui/originSummary";
import { getDivindade } from "../../lib/data/divindades";
import { BEM_DEVOTION_ID, PANTEAO_DEVOTION_ID } from "../../types/devotion";
import { SaveCharacterButton } from "./SaveCharacterButton";
import { EditTrainedSkillsButton } from "./EditTrainedSkillsPanel";
import { EditAttributesButton } from "./EditAttributesPanel";
import { EquipmentSheet } from "./EquipmentSheet";
import { ClassAbilitiesManager } from "./ClassAbilitiesManager";
import { ProficiencyList } from "./ProficiencyList";
import { PendingChoicesDrawer } from "./PendingChoicesDrawer";
import { ExtrasBlock } from "./ExtrasPanel";
import { SheetModeProvider, useSheetReadOnly } from "./sheetMode";
import type { Grant, AttrKey } from "../../types/grants";
import { ALL_SKILLS } from "../../types/grants";
import type { AttributeKey, Attributes } from "../../types/index";

// ─── Tipos e utilitários locais ───────────────────────────

type SheetTab = "overview" | "skills" | "grimoire" | "powers" | "inventory";

function devotionDisplayName(godId: string | undefined): string | null {
  if (!godId) return null;
  if (godId === BEM_DEVOTION_ID) return "O Bem";
  if (godId === PANTEAO_DEVOTION_ID) return "Panteão";
  return getDivindade(godId)?.nome ?? null;
}

function formatModifier(n: number): string {
  return n >= 0 ? `+${n}` : `${n}`;
}

// A SiteNav do layout é `sticky top-0 z-50`. Uma segunda faixa sticky em
// top-0 pararia ATRÁS dela (fundo translúcido, z menor), então medimos a
// altura real da nav em vez de chutar um valor — ela muda entre desktop,
// celular e com o menu mobile aberto.
function useStickyTopOffset(): number {
  const [top, setTop] = useState(0);
  useEffect(() => {
    const nav = document.querySelector("nav");
    if (!nav) return;
    const medir = () => setTop(nav.getBoundingClientRect().height);
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(nav);
    return () => ro.disconnect();
  }, []);
  return top;
}

const ATTR_ABBR: Record<AttrKey, string> = {
  str: "FOR", dex: "DES", con: "CON", int: "INT", wis: "SAB", cha: "CAR",
};

// Bônus de ataque/dano: fonte fixa (flat) ou modificador de atributo (attr).
function bonusSourceLabel(source: { flat: number } | { attr: AttrKey }, mods: Attributes): string {
  const n = "flat" in source ? source.flat : mods[source.attr];
  return formatModifier(n);
}

function describeGrant(
  g: Grant, level: number, mods: Attributes, categoryCounts: Record<string, number>
): string {
  switch (g.type) {
    case "defense":     return `+${scaledDisplayValue(g.value, level, categoryCounts, mods)} Defesa`;
    case "resistance":  return g.damageType === "geral"
      ? `RD ${scaledDisplayValue(g.value, level, categoryCounts, mods)}`
      : `+${scaledDisplayValue(g.value, level, categoryCounts, mods)} resist. a ${g.damageType}`;
    case "attribute":   return `${formatModifier(g.value)} ${ATTR_ABBR[g.attr]}`;
    case "skill":       return `treinado em ${g.skill}`;
    case "pv":          return `+${g.value !== undefined ? scaledDisplayValue(g.value, level, categoryCounts, mods) : g.base ?? 0} PV`;
    case "pm":          return `+${g.value !== undefined ? scaledDisplayValue(g.value, level, categoryCounts, mods) : g.base ?? 0} PM`;
    case "proficiency": return `proficiência: ${g.proficiencyId}`;
    case "attackBonus": return `${bonusSourceLabel(g.source, mods)} ataque`;
    case "damageBonus": return `${bonusSourceLabel(g.source, mods)} dano`;
    case "skillBonus":  return g.skill === ALL_SKILLS
      ? `+${scaledDisplayValue(g.value, level, categoryCounts, mods)} em ${g.onlyUntrained ? "perícias não treinadas" : "testes de perícia"}`
      : `+${scaledDisplayValue(g.value, level, categoryCounts, mods)} ${g.skill}`;
    case "maneuverBonus": return `+${g.value} para ${g.maneuver}`;
    case "damageDice": {
      const faixa = pickByLevel(g.byLevel, level);
      return faixa ? `+${faixa.dice} dano` : "";
    }
    case "critModifier": return g.rangeBonus
      ? `+${g.rangeBonus} margem de ameaça`
      : `+${g.multiplierBonus ?? 0} no multiplicador de crítico`;
    default:            return g.type;
  }
}

function describeGrants(
  grants: Grant[], level: number, mods: Attributes, categoryCounts: Record<string, number>
): string {
  return grants.map((g) => describeGrant(g, level, mods, categoryCounts)).join(" · ");
}

// Soma um valor representativo do bônus situacional (para descartar linhas
// vazias). Cobre os grants que a ficha sabe descrever numericamente.
function situationalValue(
  grants: Grant[], level: number, mods: Attributes, categoryCounts: Record<string, number>
): number {
  let total = 0;
  for (const g of grants) {
    if (g.type === "attribute") total += g.value;
    else if (g.type === "defense" || g.type === "resistance")
      total += scaledDisplayValue(g.value, level, categoryCounts, mods);
    else if (g.type === "attackBonus" || g.type === "damageBonus")
      total += "flat" in g.source ? g.source.flat : mods[g.source.attr];
    // Sem estes dois, um situacional composto SÓ de bônus de perícia/manobra
    // (o subterrâneo do Anão, o "vs. armadilhas" do Ladino) somava 0 e era
    // descartado pelo filtro da ficha — o jogador nunca via a linha.
    else if (g.type === "skillBonus") total += scaledDisplayValue(g.value, level, categoryCounts, mods);
    else if (g.type === "maneuverBonus") total += g.value;
    else if (g.type === "critModifier") total += (g.rangeBonus ?? 0) + (g.multiplierBonus ?? 0);
  }
  return total;
}

const SITUATIONAL_LABEL: Record<string, string> = {
  subterraneo: "no subterrâneo",
  "sob-luz-do-sol": "sob luz do sol",
  "terreno-dificil": "em terreno difícil",
  flanqueando: "flanqueando",
  "alvo-indefeso": "vs. alvo indefeso",
  "alvo-vulneravel": "vs. alvo caído/desprevenido/flanqueado/indefeso",
  "proprio-vulneravel": "quando caído/desprevenido/flanqueado",
  "vs-magia": "vs. magia",
  "vs-encantamento": "vs. encantamentos",
  "vs-efeitos-mentais": "vs. efeitos mentais",
  "vs-armadilhas": "vs. armadilhas",
  "vs-agarrar-e-movimento": "vs. agarrar e efeitos de movimento",
  "teste-estendido": "em testes estendidos",
  "pilotando-veiculo": "pilotando um veículo",
  "escapando-ou-fugindo": "para escapar ou fugir",
  "alvo-muito-menor": "vs. alvo duas categorias menor",
  "alvo-leigo-em-magia": "vs. quem não é treinado em Conhecimento/Misticismo",
  "alvo-devoto-da-mesma-divindade": "com devotos da sua divindade",
  "sem-aliados-por-perto": "sem aliados em alcance curto",
  "com-torcida": "com a torcida a seu favor",
  "apos-mover-6m": "depois de se mover 6m+",
  "cercado-por-inimigos": "cercado por 2+ inimigos",
  ferido: "com metade ou menos dos PV",
  "alvo-muito-maior": "vs. alvo Grande ou maior",
  "empunhando-duas-maos": "com arma de duas mãos",
  "alvo-ferido-por-voce": "vs. alvo que você feriu",
  fintando: "ao fintar",
  "alvo-sangrando": "vs. alvo sangrando",
  "empunhando-arma-mundana": "com arma mundana",
  "empunhando-duas-armas": "empunhando duas armas",
  "primeira-rodada": "na 1ª rodada do combate",
  "entrando-em-lugar-proibido": "para entrar em lugar proibido",
  "alvo-ferido": "vs. alvo com metade ou menos dos PV",
  saltando: "para saltar",
  "em-cidade": "em uma cidade",
  "ocultando-itens": "para ocultar itens no corpo",
  "aliado-com-o-mesmo-poder": "com um aliado que tenha o mesmo poder",
  "alvo-da-tormenta": "com criaturas da Tormenta e devotos de Aharadak",
  "lutando-em-desvantagem": "lutando em desvantagem",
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

// ─── Dados de poderes concedidos ─────────────────────────

const GRANTED_POWER_BY_ID: Record<string, (typeof GRANTED_POWERS)[number]> =
  Object.fromEntries(GRANTED_POWERS.map((p) => [p.id, p]));

function powerDescription(d: string): string | null {
  const t = d.trim();
  return t.startsWith("//") || t.length === 0 ? null : t;
}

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
  const character = useCharacterStore((s) => s.character);
  const devotion = useCharacterStore((s) => s.devotion);
  const knownSpells = useCharacterStore((s) => s.knownSpells);
  const updateLevel = useCharacterStore((s) => s.updateLevel);
  const syncMaxPv = useCharacterStore((s) => s.syncMaxPv);
  const syncMaxPm = useCharacterStore((s) => s.syncMaxPm);
  const derived = useDerivedCharacter();
  const reduceMotion = useReducedMotion();

  // O PV máximo é do MOTOR; `character.maxHp` é só o espelho persistido dele
  // (listagem de personagens, save, clamp de dano/cura). Sem este espelho, a
  // barra mostrava o valor certo (derived.maxPv) enquanto o clamp usava um
  // maxHp defasado — curar parava antes do topo. A dep é o NÚMERO, então o
  // efeito não re-dispara a cada nova referência de `character`.
  const engineMaxPv = derived?.maxPv ?? 0;
  useEffect(() => {
    if (!readOnly && engineMaxPv > 0) syncMaxPv(engineMaxPv);
  }, [engineMaxPv, readOnly, syncMaxPv]);

  // Mesmo contrato pro PM: a coluna max_pm é espelho do motor, e é dela que a
  // sala tira o teto da barra sem rodar o motor de cada jogador.
  const engineMaxPm = derived?.maxPm ?? 0;
  useEffect(() => {
    if (!readOnly && engineMaxPm >= 0) syncMaxPm(engineMaxPm);
  }, [engineMaxPm, readOnly, syncMaxPm]);

  const [sheetTab, setSheetTab] = useState<SheetTab>("overview");
  const stickyTop = useStickyTopOffset();
  const [rollHistory, setRollHistory] = useState<RollEntry[]>([]);

  // Hooks nunca depois de um early return (Rules of Hooks) — character/derived
  // podem estar null por um render (ficha hidratada do banco monta antes do
  // useEffect de hydrateFromDb rodar), então o guard fica DENTRO do useMemo,
  // não antes dele.
  const situationalOptions = useMemo(() => {
    if (!character || !derived) return [];
    return (derived.situationalBonuses ?? [])
      .map((sb) => ({
        when: humanizeCondition(sb.when),
        label: describeGrants(sb.grants, character.level, derived.modifiers, derived.categoryCounts),
        value: situationalValue(sb.grants, character.level, derived.modifiers, derived.categoryCounts),
      }))
      // Uma linha situacional pode ser puramente de DADOS ("+1d10 dano" do
      // Matador de Monstros): valor 0 e mesmo assim informação útil. Filtrar
      // por valor a escondia por completo.
      .filter((o) => o.value !== 0 || o.label !== "");
  }, [character, derived]);

  if (!character || !derived) return null;

  // O teto que a barra mostra vem do MOTOR, que conta os grants (o poder que
  // soma Sabedoria no total de PM, os dons de devoção). `stats.maxMana` é o
  // caminho legado — classe + atributo-chave e nada mais —, e vinha exibindo
  // um número MENOR que o da própria ficha. Ele só resta como fallback do
  // primeiro render, antes de `derived` existir; sai de vez junto com o motor
  // legado (ver docs/auditoria-tecnica.md, fase 2).
  // O teste é por null, e não `||`: 0 é um teto de PM legítimo.
  const maxPmParaBarra = derived.maxPm;

  const levelData = T20_LEVEL_TABLE[character.level];
  const currentClass = character.classes[0]?.class;
  const sheetIsCaster = currentClass?.isCaster ?? false;
  // Magias vindas de grant (Orar, Truque Mágico, dons de devoção). Ficavam
  // coletadas no motor e não eram exibidas em lugar nenhum.
  const grantedSpells = derived?.resolved.grantedSpells ?? [];
  // Tudo que o personagem pode lançar — o dock rola as duas origens juntas.
  const spellsParaRolar = [
    ...new Set([...(sheetIsCaster ? knownSpells : []), ...grantedSpells]),
  ];
  const deityName = devotionDisplayName(devotion?.godId);
  const levelFeatures = (levelData?.featuresUnlocked ?? []).filter(
    (f) => !/^Habilidade de Classe/i.test(f)
  );

  const pushRoll = (entry: RollEntry) =>
    setRollHistory((history) => [entry, ...history].slice(0, 5));

  return (
    <div className="min-h-screen bg-canvas text-ink font-serif">
      <div className="h-1 bg-gradient-to-r from-brandDark via-brand to-brandDark" aria-hidden />
      <header className="border-b border-line bg-surface px-6 py-5">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-3xl md:text-4xl font-bold text-brand tracking-wide truncate">
              {character.name}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <HeaderBadge>{character.race.name}</HeaderBadge>
              {character.classes.map((c) => (
                <HeaderBadge key={c.id}>
                  {c.class.name} {c.classLevel}
                </HeaderBadge>
              ))}
              {deityName && <HeaderBadge tone="deity">{deityName}</HeaderBadge>}
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-4">
            {/* Escolhas pendentes moram AQUI, não num segundo flutuante: o
                dock de rolagem já ocupa um canto, e dois botões flutuantes
                disputando as bordas era a maior fonte de poluição da tela. */}
            {!readOnly && <PendingChoicesDrawer variant="header" />}
            {!readOnly && <SaveCharacterButton />}
            <LevelBadge
              level={character.level}
              onLevelDown={!readOnly && character.level > 1 ? () => updateLevel(character.level - 1) : undefined}
              onLevelUp={!readOnly && character.level < 20 ? () => updateLevel(character.level + 1) : undefined}
            />
          </div>
        </div>
      </header>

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
            maxPm={maxPmParaBarra}
            derived={derived}
          />
          <div className="mt-2.5">
            <SheetTabs active={sheetTab} onChange={setSheetTab} />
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
            {sheetTab === "overview" && (
              <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-x-6 gap-y-5">
                <div className="lg:col-span-2">
                  {/* Título e "Editar atributos" na MESMA linha: o bloco de
                      atributos passou a ocupar a largura toda, e o botão
                      alinhado à direita sozinho ficava a mais de mil pixels
                      do rótulo a que pertence. */}
                  <div className="flex items-center justify-between gap-3 border-b border-line pb-1 mb-2">
                    <h2 className="text-xs uppercase tracking-widest text-inkSoft font-sans font-semibold">
                      Atributos
                    </h2>
                    {!readOnly && <EditAttributesButton />}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                    {(Object.keys(ATTRIBUTE_LABELS) as AttributeKey[]).map((attr) => (
                      <AttributeCard
                        key={attr}
                        label={ATTRIBUTE_LABELS[attr]}
                        base={derived.baseAttributes[attr]}
                        final={derived.finalAttributes[attr]}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <SectionTitle>Combate</SectionTitle>
                  <CombatStats derived={derived} />
                </div>

                <div>
                  <SectionTitle>Proficiências</SectionTitle>
                  <ProficiencyList proficiencyIds={currentClass?.proficiencies ?? []} />
                </div>

                {levelFeatures.length > 0 && (
                  <div className="lg:col-span-2">
                    <SectionTitle>Marcos do Nível</SectionTitle>
                    <div className="bg-surface border border-line rounded-lg p-3 space-y-1">
                      {levelFeatures.map((feat) => (
                        <p key={feat} className="text-xs text-ink flex items-start gap-2">
                          <Sword className="mt-0.5 h-3 w-3 shrink-0 text-brand" strokeWidth={1.5} aria-hidden />
                          {feat}
                        </p>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {sheetTab === "skills" && (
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

            {sheetTab === "grimoire" && (
              <div>
                <SectionTitle>Magias</SectionTitle>
                {/* Uma classe que não conjura (Paladino) ainda pode ter magia
                    vinda de poder ou de devoção — nesse caso o bloco aparece
                    do mesmo jeito, só sem orçamento de classe. */}
                {(sheetIsCaster || grantedSpells.length > 0) && currentClass ? (
                  <SpellsBlock
                    spellIds={sheetIsCaster ? knownSpells : []}
                    grantedSpellIds={grantedSpells}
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
            )}

            {sheetTab === "powers" && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="space-y-5">
                  <div>
                    <SectionTitle>Traços Raciais</SectionTitle>
                    <RaceTraitsBlock />
                  </div>
                  <div>
                    <SectionTitle>Origem</SectionTitle>
                    <OriginBlock />
                  </div>
                  <div>
                    <SectionTitle>Extras do Mestre</SectionTitle>
                    <ExtrasBlock />
                  </div>
                </div>
                <div className="space-y-5">
                  <div>
                    <SectionTitle>Habilidades de Classe</SectionTitle>
                    <ClassAbilitiesManager />
                  </div>
                  <div>
                    <SectionTitle>Poderes da Devoção</SectionTitle>
                    <DevotionPowersBlock />
                    <div className="mt-3">
                      <ObligationBlock />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {sheetTab === "inventory" && (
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

// ─── Origem e o que ela concedeu (ficha final) ────────────
// A origem já vive no motor como grants (itens fixos + um choice de 2
// benefícios, + choices próprios de algumas origens). Aqui só EXIBIMOS o
// que foi resolvido — nada é recalculado nem re-escolhido.

// ─── Traços raciais (ficha final) ──────────────────────────
// Mesmo dado/resolução da tela de criação (RaceSelection): RACE_GRANTS →
// grants `{type:"ability"}` → descrição de cada ABILITY_DEF. Raça ainda não
// cadastrada em RACE_GRANTS → lista vazia (bloco só mostra o aviso).

function RaceTraitsBlock() {
  const character = useCharacterStore((s) => s.character);
  if (!character) return null;

  const traits = (getRaceGrants(character.race.name) ?? [])
    .filter((g): g is Extract<Grant, { type: "ability" }> => g.type === "ability")
    .map((g) => {
      const def = getAbilityDef(g.abilityId);
      const desc = def?.description?.trim();
      const usable = desc && !desc.startsWith("//") && !desc.startsWith("TODO") ? desc : undefined;
      return { id: g.abilityId, name: def?.name ?? g.abilityId, description: usable };
    });

  if (traits.length === 0) {
    return (
      <p className="text-[11px] font-sans text-inkSoft px-1">
        Nenhum traço racial cadastrado pra {character.race.name}.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {traits.map((t) => (
        <div key={t.id} className="bg-surface border border-line rounded-lg px-3 py-2">
          <p className="text-[12px] font-serif font-semibold text-ink">{t.name}</p>
          {t.description && (
            <p className="text-[10px] font-sans text-inkSoft leading-relaxed mt-0.5">{t.description}</p>
          )}
        </div>
      ))}
    </div>
  );
}

function OriginBlock() {
  const originId = useCharacterStore((s) => s.origin);
  const resolvedChoices = useCharacterStore((s) => s.resolvedChoices);

  const origin = originId ? ORIGIN_BY_ID[originId] : null;
  const chosen = originBenefits(originId, resolvedChoices);

  if (!origin) {
    return <p className="text-[11px] font-sans text-inkSoft px-1">Personagem sem origem.</p>;
  }

  return (
    <div className="space-y-2">
      {/* Identidade: nome + itens fixos numa linha só. Sem card e sem eyebrow
          — o SectionTitle "Origem" já emoldura o bloco. */}
      <p className="text-[12px] font-serif font-semibold text-ink px-1">
        {origin.name}
        {origin.grantedItems.length > 0 && (
          <span className="font-sans font-normal text-inkSoft">
            {" · "}
            {origin.grantedItems.join(", ")}
          </span>
        )}
      </p>

      {chosen.length === 0 ? (
        <p className="text-[11px] font-sans text-inkSoft px-1">
          Nenhum benefício escolhido ainda.
        </p>
      ) : (
        // Mesmo vocabulário do bloco vizinho (Poderes da Devoção): card +
        // nome em serif + descrição apagada. Nada além disso.
        chosen.map((c, i) => (
          <div key={`${c.title}-${i}`} className="bg-surface border border-line rounded-lg px-3 py-2">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-[12px] font-serif font-semibold text-ink">
                {/* A sub-escolha completa o nome ("Herança: Adaga") — é um fato
                    só, não um filho; inline mata um nível de aninhamento. */}
                {c.title}
                {c.subChoices && c.subChoices.length > 0 && (
                  <span className="text-inkSoft">
                    : {c.subChoices.map((s) => s.title).join(", ")}
                  </span>
                )}
              </p>
              <span className="text-[9px] font-sans text-inkSoft shrink-0">{c.tag}</span>
            </div>
            {c.desc && (
              <p className="text-[10px] font-sans text-inkSoft leading-relaxed mt-0.5 whitespace-pre-line">
                {c.desc}
              </p>
            )}
          </div>
        ))
      )}
    </div>
  );
}

// ─── Poderes concedidos da Devoção (ficha final) ──────────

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

// ─── Obrigação da Devoção (violação/recuperação) ──────────
// Motor já tinha violateObligation/recoverObligation (zeram/liberam PM via
// devotion.pmBlocked) sem nenhum gatilho de UI — campo morto. Este bloco
// mostra o texto da Obrigação e os dois botões que faltavam.
function ObligationBlock() {
  const devotion = useCharacterStore((s) => s.devotion);
  const violateObligation = useCharacterStore((s) => s.violateObligation);
  const recoverObligation = useCharacterStore((s) => s.recoverObligation);
  const readOnly = useSheetReadOnly();

  if (!devotion) return null;
  const god = getDivindade(devotion.godId);
  if (!god?.obrigacoes) return null;

  const blocked = !!devotion.pmBlocked;

  return (
    <div className="bg-surface border border-line rounded-lg px-3 py-2.5 space-y-2">
      <p className="text-[10px] uppercase tracking-widest text-inkSoft font-sans font-semibold">
        Obrigação
      </p>
      <p className="text-[11px] font-sans text-ink leading-relaxed whitespace-pre-line">
        {god.obrigacoes}
      </p>
      <div className="flex items-center gap-2 pt-0.5">
        {blocked ? (
          <>
            <span className="text-[10px] font-sans font-semibold text-pv">
              PM bloqueado até o próximo dia
            </span>
            <button
              type="button"
              onClick={recoverObligation}
              disabled={readOnly}
              className="ml-auto disabled:opacity-40 disabled:cursor-not-allowed text-[10px] font-sans font-semibold uppercase tracking-wide px-2.5 py-1 rounded-full border border-line text-inkSoft hover:border-brand hover:text-brand transition-colors"
            >
              Recuperar (novo dia)
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={violateObligation}
            disabled={readOnly}
            className="disabled:opacity-40 disabled:cursor-not-allowed text-[10px] font-sans font-semibold uppercase tracking-wide px-2.5 py-1 rounded-full border border-pv/40 text-pv hover:bg-pv/10 transition-colors"
          >
            Violei a Obrigação
          </button>
        )}
      </div>
    </div>
  );
}

// ─── Barra de abas ────────────────────────────────────────

// Uma aba por SUBSTANTIVO do jogo. Antes eram três, e duas viravam gaveta de
// bagunça: "Visão geral" juntava vitais + atributos + combate + proficiências
// + marcos + o equipamento inteiro, e "Magias & Poderes" misturava o que o
// personagem É (raça, classe, origem, devoção) com o que ele CONJURA.
const SHEET_TABS: { id: SheetTab; label: string }[] = [
  { id: "overview",  label: "Visão geral" },
  { id: "skills",    label: "Perícias" },
  { id: "grimoire",  label: "Grimório" },
  { id: "powers",    label: "Poderes" },
  { id: "inventory", label: "Inventário" },
];

function SheetTabs({ active, onChange }: { active: SheetTab; onChange: (t: SheetTab) => void }) {
  return (
    <div
      role="tablist"
      aria-label="Seções da ficha"
      className="flex gap-1 border-b border-line overflow-x-auto -mx-1 px-1"
    >
      {SHEET_TABS.map((t) => {
        const isActive = active === t.id;
        return (
          <button
            key={t.id}
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(t.id)}
            className={`relative shrink-0 px-4 py-2.5 text-sm font-sans font-semibold whitespace-nowrap transition-colors ${
              isActive ? "text-brand" : "text-inkSoft hover:text-ink"
            }`}
          >
            {t.label}
            {isActive && (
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

// ─── Utilitários de layout ────────────────────────────────

function HeaderBadge({
  children,
  tone = "default",
}: {
  children: React.ReactNode;
  tone?: "default" | "deity";
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-sans font-semibold ${
        tone === "deity"
          ? "border-accentGold/50 bg-accentGold/10 text-ink"
          : "border-line bg-canvas text-inkSoft"
      }`}
    >
      {children}
    </span>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-xs uppercase tracking-widest text-inkSoft font-sans font-semibold border-b border-line pb-1 mb-2">
      {children}
    </h2>
  );
}

// O badge mostrava "Proficiência +X", da progressão 2/2/2/2/3/3/3/3/4/4… do
// D&D 5e. T20 não tem bônus de proficiência — mas TEM um bônus que progride
// por nível, e é este: o BÔNUS DE TREINAMENTO de perícia.
//
//   Bônus de Perícia = metade do nível + atributo-chave + treinamento
//   Treinamento: +2 (níveis 1–6) · +4 (7–14) · +6 (15+)
//
// Fonte: livro base, Capítulo 2 — Perícias, "Bônus de Perícia". O valor sai de
// `trainingBonus`, a mesma função que o motor usa para calcular as perícias da
// ficha: um número só, não uma segunda contagem para exibição.
function LevelBadge({
  level,
  onLevelDown,
  onLevelUp,
}: {
  level: number;
  onLevelDown?: () => void;
  onLevelUp?: () => void;
}) {
  return (
    <div className="flex items-center gap-2 bg-surface border border-line rounded-lg px-3 py-2">
      <button
        type="button"
        onClick={onLevelDown}
        disabled={!onLevelDown}
        aria-label="Descer de nível"
        className="w-6 h-6 flex items-center justify-center rounded border border-line text-inkSoft hover:text-ink disabled:opacity-30 disabled:cursor-not-allowed"
      >
        −
      </button>
      <div className="text-center px-1">
        <div className="text-3xl font-bold text-brand leading-none">{level}</div>
        <div className="text-xs text-inkSoft">Nível</div>
        <div
          className="text-xs text-ink mt-1"
          title="Bônus somado aos testes das perícias em que você é treinado (+2 nos níveis 1–6, +4 do 7º ao 14º, +6 do 15º em diante)."
        >
          Treinamento +{trainingBonus(level, true)}
        </div>
      </div>
      <button
        type="button"
        onClick={onLevelUp}
        disabled={!onLevelUp}
        aria-label="Subir de nível"
        className="w-6 h-6 flex items-center justify-center rounded border border-line text-inkSoft hover:text-ink disabled:opacity-30 disabled:cursor-not-allowed"
      >
        +
      </button>
    </div>
  );
}

// Em T20 o atributo É o modificador (escala 0, não a pontuação 10-base do
// D&D) — mesma convenção já usada no wizard (CharacterStatsDisplay). `base`
// é o modificador antes de bônus de raça/itens/grants; `final` já os inclui.
function AttributeCard({
  label,
  base,
  final,
}: {
  label: string;
  base: number;
  final: number;
}) {
  const [showBreakdown, setShowBreakdown] = useState(false);
  const bonus = final - base;
  const hasBreakdown = bonus !== 0;

  return (
    <div
      className="relative bg-surface border border-line rounded-lg p-3 text-center cursor-pointer hover:border-brand/50 transition-colors"
      onClick={() => hasBreakdown && setShowBreakdown((prev) => !prev)}
      title={hasBreakdown ? "Clique para ver detalhamento" : undefined}
    >
      <div className="text-[10px] uppercase tracking-wider text-inkSoft font-sans mb-1">
        {label}
      </div>
      <div className={`text-2xl font-bold ${final >= 0 ? "text-ink" : "text-pv"}`}>
        {formatModifier(final)}
      </div>

      {/* Anchored a card-height below (top-full), not a magic offset — never
          overlaps the next grid row, same pattern as DefenseInset's tooltip. */}
      <AnimatePresence>
        {showBreakdown && hasBreakdown && (
          <motion.div
            initial={{ opacity: 0, y: 6, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: 6, filter: "blur(4px)" }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="absolute z-50 top-full left-1/2 -translate-x-1/2 mt-2 w-36 pointer-events-none
                       rounded-lg border border-line bg-surface shadow-xl shadow-ink/10 p-2.5"
          >
            <span
              aria-hidden
              className="absolute bottom-full left-1/2 -translate-x-1/2 border-[5px] border-transparent border-b-surface"
            />
            <div className="space-y-0.5 text-[10px] font-sans">
              <div className="flex items-center justify-between gap-3">
                <span className="text-inkSoft">Base</span>
                <span className="text-ink font-semibold tabular-nums">{formatModifier(base)}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-inkSoft">Bônus</span>
                <span className="text-ok font-semibold tabular-nums">{formatModifier(bonus)}</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Formata metros sem casa decimal inútil (9m, 7,5m — vírgula, como o livro).
function fmtMeters(value: number): string {
  return `${value.toFixed(1).replace(/\.0$/, "").replace(".", ",")}m`;
}

const MOVEMENT_LABEL: Record<string, string> = {
  fly: "voo",
  swim: "natação",
  climb: "escalada",
};

function CombatStats({ derived }: { derived: DerivedCharacter | null }) {
  // O deslocamento vem do motor de grants (raça + poderes + origem − armadura
  // pesada/sobrecarga). `stats.speed` é o legado fixo em 9m — só sobra como
  // fallback enquanto o derivado não existe.
  // `stats.speed` era o legado fixo em 9m. O motor entrega o real (raça +
  // poderes + origem − armadura pesada/sobrecarga), e o padrão de 9m do livro
  // já vive nele como base por tamanho.
  const walk = derived?.displacement.walk ?? 9;
  const luta = derived?.skillModifiers["Luta"] ?? 0;
  const pontaria = derived?.skillModifiers["Pontaria"] ?? 0;
  const d = derived?.displacement;
  const parts: string[] = [];
  if (d) {
    if (d.bonus > 0) parts.push(`base ${fmtMeters(d.base)} +${fmtMeters(d.bonus)} de poderes`);
    if (d.penalty > 0) parts.push(`−${fmtMeters(d.penalty)} por armadura/carga`);
    for (const other of d.others) {
      parts.push(`${MOVEMENT_LABEL[other.mode] ?? other.mode} ${fmtMeters(other.value)}`);
    }
  }
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-3 gap-2">
        {[
          { label: "Deslocamento", value: fmtMeters(walk) },
          // Em T20 não existe "bônus de ataque": ataca-se com um TESTE de
          // perícia — Luta (corpo a corpo) ou Pontaria (à distância). O card
          // aqui mostrava `stats.attackBonus`, do motor legado, que é
          // `bônus de proficiência + atributo principal` — conceito de D&D 5e
          // que o livro de T20 não tem em lugar nenhum. Agora mostra os dois
          // modificadores que a pessoa de fato rola.
          { label: "Luta", value: formatModifier(luta) },
          { label: "Pontaria", value: formatModifier(pontaria) },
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
      {parts.length > 0 && (
        <p className="text-[10px] font-sans text-inkSoft px-1">{parts.join(" · ")}</p>
      )}
    </div>
  );
}

// ─── Faixa de vitais (PV + PM sobre painel escuro embutido) ───
// O glow bioluminescente só "acende" sobre fundo escuro, então a faixa vive
// num inset escuro DENTRO da ficha clara — o ciano pulsa, o carmesim ganha
// corpo, e vira o ponto focal mesmo no tema claro. Tudo deriva do estado:
// maxPm vem do seletor (maxMana); currentPm é play-state (clamp via updatePm).
//
// Layout EM LINHA (rótulo · barra · valor · ±) em vez do empilhado antigo.
// A faixa agora é sticky: cada linha precisa caber em ~28px, senão o topo
// grudado comeria um quinto da tela do celular.
function VitalsBar({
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
  const readOnly = useSheetReadOnly();

  // currentPm: null = ainda não rastreado → cheio; obrigação violada → 0.
  const currentPm = pmBlocked ? 0 : currentPmRaw ?? maxPm;
  const hpPct = maxHp > 0 ? Math.max(0, Math.min(100, (currentHp / maxHp) * 100)) : 0;
  const pmPct = maxPm > 0 ? Math.max(0, Math.min(100, (currentPm / maxPm) * 100)) : 0;
  const hpLow = hpPct <= 25;

  return (
    <div className="rounded-xl border border-insetLine bg-inset px-3 py-2.5 shadow-inner shadow-black/40">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1 space-y-2">
          {/* PV — carmesim (sangue), glow bem discreto p/ hierarquia */}
          <VitalRow
            label="Pontos de Vida"
            short="PV"
            current={currentHp}
            max={maxHp}
            pct={hpPct}
            fillClass={`bg-gradient-to-r ${hpLow ? "from-alert2 to-pv" : "from-pv to-brand"} pv-glow`}
            minusLabel="Dano"
            plusLabel="Cura"
            // maxHp aqui É o do motor (derived.maxPv) — o clamp da store usa
            // exatamente o teto que a barra mostra.
            onMinus={() => updateHp(currentHp - 1, maxHp)}
            onPlus={() => updateHp(currentHp + 1, maxHp)}
            disabled={readOnly}
          />

          {/* PM — ciano bioluminescente: gradiente + glow + pulso (motion-safe) */}
          <VitalRow
            label="Pontos de Mana"
            short="PM"
            current={currentPm}
            max={maxPm}
            pct={pmPct}
            blocked={pmBlocked}
            fillClass="bg-gradient-to-r from-pmDeep to-pm mana-glow motion-safe:animate-mana-pulse"
            minusLabel="Gastar"
            plusLabel="Recuperar"
            onMinus={() => updatePm(currentPm - 1, maxPm)}
            onPlus={() => updatePm(currentPm + 1, maxPm)}
            disabled={readOnly || pmBlocked || maxPm === 0}
          />
        </div>

        {/* Defesa — badge de aço (neutro), com composição no hover */}
        <DefenseInset derived={derived} />
      </div>

      {pmBlocked && (
        <p className="mt-1.5 text-[10px] font-sans text-pm/70 leading-tight">
          PM bloqueado — obrigação da divindade violada. Recupera no próximo dia.
        </p>
      )}
    </div>
  );
}

// Uma linha de vital: rótulo · barra · valor · − / +. O rótulo encurta para
// "PV"/"PM" no celular e os botões perdem o texto, mantendo o aria-label —
// é o que faz a linha caber em 28px numa tela de 390px.
function VitalRow({
  label,
  short,
  current,
  max,
  pct,
  fillClass,
  blocked,
  minusLabel,
  plusLabel,
  onMinus,
  onPlus,
  disabled,
}: {
  label: string;
  short: string;
  current: number;
  max: number;
  pct: number;
  fillClass: string;
  blocked?: boolean;
  minusLabel: string;
  plusLabel: string;
  onMinus: () => void;
  onPlus: () => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-center gap-2 sm:gap-3">
      <span className="shrink-0 whitespace-nowrap text-[10px] uppercase tracking-widest text-insetSoft font-sans sm:w-[124px]">
        <span className="sm:hidden">{short}</span>
        <span className="hidden sm:inline">{label}</span>
        {blocked && <Lock className="ml-1 inline h-2.5 w-2.5" strokeWidth={2} aria-hidden />}
      </span>

      {/* Trilho SEM overflow-hidden: o glow (box-shadow) precisa transbordar.
          O fill é uma pílula arredondada sobre o trilho. */}
      <div className="relative h-2.5 min-w-0 flex-1 rounded-full bg-insetLine/70">
        <motion.div
          className={`absolute left-0 top-0 h-full rounded-full ${fillClass}`}
          initial={false}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.4, ease: "easeOut" }}
        />
      </div>

      <span className="shrink-0 text-sm font-serif text-insetInk tabular-nums">
        {current} <span className="text-insetSoft">/ {max}</span>
      </span>

      <div className="flex shrink-0 gap-1.5">
        <VitalButton onClick={onMinus} label={minusLabel} sign="−" disabled={disabled} />
        <VitalButton onClick={onPlus} label={plusLabel} sign="+" disabled={disabled} />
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
  const breakdown = derived.defenseBreakdown;
  // "Outros" era um número só: o jogador via "+5" e não sabia de onde. Agora
  // cada efeito entra com o nome da sua fonte — o poder, a raça, o item —,
  // porque todo modificador passou a carregar `source`. Os fixos (base, DES,
  // armadura) continuam vindo do defenseBreakdown; eles não são grants.
  const parts = [
    // Estes não são grants: saem da armadura equipada, do atributo, do tamanho.
    { label: "Base",     value: breakdown.base },
    { label: "Destreza", value: breakdown.dex },
    { label: "Armadura", value: breakdown.armor },
    { label: "Escudo",   value: breakdown.shield },
    { label: "Tamanho",  value: breakdown.size },
    ...derived.defenseParts.map((p) => ({
      // Mesmo tipo de bônus não acumula, então dizer QUAL tipo é explica ao
      // jogador por que o outro bônus de esquiva dele não está na lista.
      label: p.bonusType ? `${p.label} (${p.bonusType})` : p.label,
      value: p.value,
    })),
  ].filter((p) => p.value !== 0 || p.label === "Base");

  return (
    // Encolheu junto com a faixa: a Defesa acompanha a ALTURA das duas linhas
    // de vital em vez de ditar a altura do bloco, como fazia o badge de 36px.
    <div
      className="relative flex shrink-0 flex-col items-center justify-center self-stretch rounded-lg border border-insetLine bg-white/5 px-2.5 sm:px-3.5 py-1.5 cursor-help"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <div className="text-[9px] uppercase tracking-widest text-insetSoft font-sans flex items-center gap-1 leading-none">
        <Shield className="h-3 w-3" strokeWidth={1.5} aria-hidden />
        <span className="hidden sm:inline">Defesa</span>
        <span className="sm:hidden">Def</span>
      </div>
      {/* Aço = insetInk (neutro claro), não carmesim/ciano. */}
      <div className="text-2xl sm:text-3xl font-bold font-serif text-insetInk leading-none mt-0.5 tabular-nums">
        {value}
      </div>
      {derived.armorPenalty > 0 && (
        <p className="text-[9px] font-sans text-alert1 text-center mt-0.5 leading-tight">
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
            className="absolute z-50 top-full right-0 mt-2 w-56 pointer-events-none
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
              {parts.map((p, i) => (
                <div key={`${p.label}-${i}`} className="flex items-start justify-between text-[11px] font-sans gap-1">
                  {/* Nome de poder é longo e o tooltip não recebe ponteiro
                      (pointer-events-none), então `title` não apareceria:
                      melhor quebrar a linha do que truncar sem recurso. */}
                  <span className="text-inkSoft pr-2 leading-tight">{p.label}</span>
                  <span className={`shrink-0 ${p.value >= 0 ? "text-ink" : "text-pv"}`}>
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

function VitalButton({
  onClick,
  label,
  sign,
  disabled,
}: {
  onClick: () => void;
  /** "Dano", "Cura"… — vira aria-label e some visualmente no celular. */
  label: string;
  sign: "−" | "+";
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={`${sign === "−" ? "Diminuir" : "Aumentar"}: ${label}`}
      className="inline-flex h-7 min-w-[28px] items-center justify-center gap-1 rounded-md border border-insetLine bg-white/5 px-1.5 sm:px-2 text-[11px] font-sans text-insetSoft transition-colors hover:bg-white/10 hover:text-insetInk disabled:opacity-40 disabled:cursor-not-allowed"
    >
      <span aria-hidden>{sign}</span>
      <span aria-hidden className="hidden sm:inline">{label}</span>
    </button>
  );
}

// ─── Bloco de Magias (ficha final) ────────────────────────────
// Cabeçalho (conhecidas/capacidade · círculo máx · chave/CD) + lista agrupada
// por círculo com as cores de escola. Lê spellsKnown/maxCircle/CD do motor e o
// catálogo SPELLS (populado pelo usuário) — não embute dados de magia.
function SpellsBlock({
  spellIds,
  grantedSpellIds = [],
  derived,
  primaryClass,
  level,
}: {
  spellIds: string[];
  // Magias vindas de GRANT (Orar do paladino, Truque Mágico do ladino, dons de
  // devoção): não saem do orçamento da classe e antes não apareciam em lugar
  // nenhum — o poder era escolhido e a magia sumia.
  grantedSpellIds?: string[];
  derived: DerivedCharacter | null;
  primaryClass: { name: string; primaryAttribute: AttrKey };
  level: number;
}) {
  const byId = (id: string) => SPELLS.find((s) => s.id === id);
  const known = spellIds.map(byId).filter((s): s is SpellDef => !!s);
  const grantedSet = new Set(grantedSpellIds.filter((id) => !spellIds.includes(id)));
  const granted = [...grantedSet].map(byId).filter((s): s is SpellDef => !!s);
  const todas = [...known, ...granted];

  // Capacidade: spellsKnown do motor (se a classe tem progressão) ou o
  // orçamento inicial da classe como fallback. "atual" = nº de conhecidas.
  const capacity = derived?.spellsKnown ?? getSpellBudget(primaryClass.name);
  const maxCircleVal = derived?.maxCircle ?? 1;
  const isDivine = !!derived?.hasDivineSpellcasting;
  const tradicao: "arcana" | "divina" = isDivine ? "divina" : "arcana";
  // Chave vem do engine (override de fonte/magia já aplicado); fallback antes da derivação.
  const keyAttr: AttrKey = derived
    ? derived.castingKeyAttr[tradicao]
    : (isDivine ? "wis" : primaryClass.primaryAttribute);
  const cd = derived ? derived.castingCd[tradicao] : 10 + Math.floor(level / 2);

  // CD por magia: override por-magia (spellCastingAttr, ex.: Luz@Cha do Suraggel,
  // magia da Tatuagem Mística@Cha) vence; senão a chave da tradição da própria
  // magia ("ambas" usa a tradição do conjurador).
  const spellKeyAttr = (sp: SpellDef): AttrKey => {
    const override = derived?.spellCastingAttr[sp.id];
    if (override) return override;
    const trad = sp.tradition === "ambas" ? tradicao : sp.tradition;
    return derived ? derived.castingKeyAttr[trad] : keyAttr;
  };
  const spellCd = (sp: SpellDef): number =>
    derived ? derived.cd(spellKeyAttr(sp)) : 10 + Math.floor(level / 2);

  // Agrupa por círculo (0 = truques, depois 1..5 ascendente).
  const byCircle = new Map<number, SpellDef[]>();
  for (const sp of todas) {
    const arr = byCircle.get(sp.circle) ?? [];
    arr.push(sp);
    byCircle.set(sp.circle, arr);
  }
  const circles = [...byCircle.keys()].sort((a, b) => a - b);

  return (
    <div className="space-y-3">
      <div className="bg-surface border border-line rounded-lg p-3 flex flex-wrap gap-x-6 gap-y-2">
        <HeaderStat label="Conhecidas" value={`${known.length} / ${capacity}`} />
        {granted.length > 0 && <HeaderStat label="Concedidas" value={`${granted.length}`} />}
        <HeaderStat label="Círculo máx." value={`${maxCircleVal}º`} />
        <HeaderStat label={isDivine ? "Chave · divina" : "Chave"} value={ATTR_ABBR[keyAttr]} />
        <HeaderStat label="CD" value={`${cd}`} />
      </div>

      {/* Aviso de que o detalhe completo existe (texto adapta ao dispositivo). */}
      {todas.length > 0 && <SpellDetailHint className="px-1" />}

      {todas.length === 0 ? (
        <p className="text-[11px] font-sans text-inkSoft px-1">Nenhuma magia conhecida ainda.</p>
      ) : (
        circles.map((circle) => (
          <div key={circle}>
            <h4 className="text-[10px] uppercase tracking-widest text-inkSoft font-sans mb-1.5">
              {circle === 0 ? "Truques" : `${circle}º Círculo`}
            </h4>
            <div className="grid grid-cols-1 gap-2">
              {byCircle.get(circle)!.map((sp) => (
                <SpellCard
                  key={sp.id}
                  spell={sp}
                  cd={spellCd(sp)}
                  keyAttr={spellKeyAttr(sp)}
                  overridden={!!derived?.spellCastingAttr[sp.id]}
                  granted={grantedSet.has(sp.id)}
                />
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

function SpellCard({
  spell,
  cd,
  keyAttr,
  overridden,
  granted = false,
}: {
  spell: SpellDef;
  cd: number;
  keyAttr: AttrKey;
  overridden: boolean;
  granted?: boolean;
}) {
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
          {granted && (
            <span className="text-[8px] font-sans uppercase tracking-wider px-1.5 py-0.5 rounded-full border border-line text-inkSoft shrink-0">
              concedida
            </span>
          )}
        </div>
        <p className="text-[10px] font-sans text-inkSoft leading-snug line-clamp-2">
          {spellSummary(spell)}
        </p>
        <div className="mt-1.5 flex items-center gap-3 text-[10px] font-sans text-inkSoft">
          <span>{spell.cost} PM</span>
          <span>{spell.circle === 0 ? "truque" : `${spell.circle}º círc.`}</span>
          {/* CD por magia; mostra a chave quando ela difere da tradição (override). */}
          <span className="tabular-nums">
            CD {cd}{overridden ? ` · ${ATTR_ABBR[keyAttr]}` : ""}
          </span>
        </div>
      </div>
    </SpellDetailPopover>
  );
}
