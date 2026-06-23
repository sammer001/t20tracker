"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useCharacterStore } from "../../store/character-store";
import { useCharacterStats } from "../../hooks/useCharacterStats";
import { useDerivedCharacter, type DerivedCharacter } from "../../lib/engine/character";
import { resolveScaled } from "../../lib/engine/grants";
import { ATTRIBUTE_LABELS, T20_LEVEL_TABLE } from "../../types/index";
import {
  SPELLS, SCHOOL_COLORS, getSpellBudget, spellSummary,
  type SpellDef,
} from "../../lib/constants/spells";
import { SpellDetailPopover, SpellDetailHint } from "./SpellDetailPopover";
import { SkillsRollPanel, type RollEntry } from "./SkillsRollPanel";
import { GRANTED_POWERS } from "../../lib/data/grantedPowers";
import { getDivindade } from "../../lib/data/divindades";
import { BEM_DEVOTION_ID, PANTEAO_DEVOTION_ID } from "../../types/devotion";
import { SaveCharacterButton } from "./SaveCharacterButton";
import { EquipmentSheet } from "./EquipmentSheet";
import { ClassAbilitiesManager } from "./ClassAbilitiesManager";
import { ProficiencyList } from "./ProficiencyList";
import { PendingChoicesDrawer } from "./PendingChoicesDrawer";
import type { Grant, AttrKey } from "../../types/grants";
import type { AttributeKey } from "../../types/index";

// ─── Tipos e utilitários locais ───────────────────────────

type SheetTab = "overview" | "magic" | "skills";

function devotionDisplayName(godId: string | undefined): string | null {
  if (!godId) return null;
  if (godId === BEM_DEVOTION_ID) return "O Bem";
  if (godId === PANTEAO_DEVOTION_ID) return "Panteão";
  return getDivindade(godId)?.nome ?? null;
}

function formatModifier(n: number): string {
  return n >= 0 ? `+${n}` : `${n}`;
}

const ATTR_ABBR: Record<AttrKey, string> = {
  str: "FOR", dex: "DES", con: "CON", int: "INT", wis: "SAB", cha: "CAR",
};

function describeGrant(g: Grant, level: number): string {
  switch (g.type) {
    case "defense":     return `+${resolveScaled(g.value, level)} Defesa`;
    case "resistance":  return `+${resolveScaled(g.value, level)} resist. a ${g.damageType}`;
    case "attribute":   return `${formatModifier(g.value)} ${ATTR_ABBR[g.attr]}`;
    case "skill":       return `treinado em ${g.skill}`;
    case "pv":          return `+${g.value !== undefined ? resolveScaled(g.value, level) : g.base ?? 0} PV`;
    case "pm":          return `+${g.value !== undefined ? resolveScaled(g.value, level) : g.base ?? 0} PM`;
    case "proficiency": return `proficiência: ${g.proficiencyId}`;
    default:            return g.type;
  }
}

function describeGrants(grants: Grant[], level: number): string {
  return grants.map((g) => describeGrant(g, level)).join(" · ");
}

function situationalValue(grants: Grant[], level: number): number {
  let total = 0;
  for (const g of grants) {
    if (g.type === "attribute") total += g.value;
    else if (g.type === "defense" || g.type === "resistance") total += resolveScaled(g.value, level);
  }
  return total;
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

// ─── Dados de poderes concedidos ─────────────────────────

const GRANTED_POWER_BY_ID: Record<string, (typeof GRANTED_POWERS)[number]> =
  Object.fromEntries(GRANTED_POWERS.map((p) => [p.id, p]));

function powerDescription(d: string): string | null {
  const t = d.trim();
  return t.startsWith("//") || t.length === 0 ? null : t;
}

// ─── Componente principal ─────────────────────────────────

export function CharacterSheetView() {
  const character = useCharacterStore((s) => s.character);
  const devotion = useCharacterStore((s) => s.devotion);
  const knownSpells = useCharacterStore((s) => s.knownSpells);
  const stats = useCharacterStats();
  const derived = useDerivedCharacter();
  const reduceMotion = useReducedMotion();

  const [sheetTab, setSheetTab] = useState<SheetTab>("overview");
  const [rollHistory, setRollHistory] = useState<RollEntry[]>([]);

  if (!character || !stats) return null;

  const levelData = T20_LEVEL_TABLE[character.level];
  const currentClass = character.classes[0]?.class;
  const sheetIsCaster = currentClass?.isCaster ?? false;
  const deityName = devotionDisplayName(devotion?.godId);
  const levelFeatures = (levelData?.featuresUnlocked ?? []).filter(
    (f) => !/^Habilidade de Classe/i.test(f)
  );

  const situationalOptions = useMemo(
    () =>
      (derived?.situationalBonuses ?? [])
        .map((sb) => ({
          when: humanizeCondition(sb.when),
          label: describeGrants(sb.grants, character.level),
          value: situationalValue(sb.grants, character.level),
        }))
        .filter((o) => o.value !== 0),
    [derived, character.level]
  );

  const pushRoll = (entry: RollEntry) =>
    setRollHistory((history) => [entry, ...history].slice(0, 5));

  return (
    <div className="min-h-screen bg-canvas text-ink font-serif">
      <header className="border-b border-line bg-surface px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-brand tracking-wide">{character.name}</h1>
            <p className="text-sm text-inkSoft mt-0.5">
              {character.race.name} ·{" "}
              {character.classes.map((c) => `${c.class.name} ${c.classLevel}`).join(" / ")} · Nível{" "}
              {character.level}
              {deityName && <span className="text-ink"> · {deityName}</span>}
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

// ─── Barra de abas ────────────────────────────────────────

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
      onClick={() => setShowBreakdown((prev) => !prev)}
      title="Clique para ver detalhamento"
    >
      <div className="text-[10px] uppercase tracking-wider text-inkSoft font-sans mb-1">
        {label}
      </div>
      <div className="text-2xl font-bold text-ink">{value}</div>
      <div className={`text-sm font-semibold mt-0.5 ${modifier >= 0 ? "text-ok" : "text-pv"}`}>
        {modifier >= 0 ? "+" : ""}{modifier}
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
        { label: "Velocidade", value: `${stats.speed}m` },
        { label: "Ataque", value: (stats.attackBonus >= 0 ? "+" : "") + stats.attackBonus },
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

  return (
    <div className="rounded-xl border border-insetLine bg-inset p-4 shadow-inner shadow-black/40">
      <div className="flex flex-wrap items-stretch gap-4">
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
  const breakdown = derived.defenseBreakdown;
  const parts = ([
    { label: "Base",      value: breakdown.base },
    { label: "Destreza",  value: breakdown.dex },
    { label: "Armadura",  value: breakdown.armor },
    { label: "Escudo",    value: breakdown.shield },
    { label: "Tamanho",   value: breakdown.size },
    { label: "Outros",    value: breakdown.other },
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
  for (const sp of known) {
    const arr = byCircle.get(sp.circle) ?? [];
    arr.push(sp);
    byCircle.set(sp.circle, arr);
  }
  const circles = [...byCircle.keys()].sort((a, b) => a - b);

  return (
    <div className="space-y-3">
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
}: {
  spell: SpellDef;
  cd: number;
  keyAttr: AttrKey;
  overridden: boolean;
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
