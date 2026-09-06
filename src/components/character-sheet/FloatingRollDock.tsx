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

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Dices, Swords, WandSparkles, ListChecks, X } from "lucide-react";
import { SelectionDrawer } from "../ui/SelectionDrawer";
import { SkillsRollPanel, rollId, type RollEntry, type SituationalOption } from "./SkillsRollPanel";
import { SPELLS, SCHOOL_COLORS, type SpellDef } from "../../lib/constants/spells";
import type { DerivedCharacter } from "../../lib/engine/character";
import type { AttrKey } from "../../types/grants";
import { rollFormula, critDice } from "../../lib/dice";
import { effectiveWeaponRange } from "../../lib/engine/itemChoice";
import {
  attackModifiers,
  critProfile,
  damageDiceFor,
  damageModifiers,
  damageStepsFor,
  maneuverModifier,
  naturalWeaponItems,
  sumDamageModifiers,
  unarmedWeapon,
  type Maneuver,
} from "../../lib/engine/weaponBonuses";
import { stepDamage } from "../../lib/engine/damageSteps";
import { healModifiers, sumHealModifiers } from "../../lib/engine/healing";
import { useCharacterStore } from "../../store/character-store";
import {
  activeTogglesFor,
  COMBAT_TOGGLE_GRANTS as COMBAT_GRANTS,
  SKILL_TOGGLE_GRANTS as SKILL_GRANTS,
  HEAL_TOGGLE_GRANTS as HEAL_GRANTS,
} from "../../lib/ui/activeAbilities";
import { itemDisplayName } from "../../lib/constants/items";
import type { CreationItem } from "../../lib/constants/items";

type DrawerId = "attack" | "spell" | "skills" | null;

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
        <RaioArcanoPicker derived={derived} pushRoll={pushRoll} />
        <UsurparPicker derived={derived} skillModifiers={skillModifiers} pushRoll={pushRoll} />
        <SpellRollPicker
          knownSpells={knownSpells}
          derived={derived}
          sheetIsCaster={sheetIsCaster}
          history={compactHistory}
          pushRoll={pushRoll}
        />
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

function DockButton({
  label,
  Icon,
  bg,
  delay,
  onClick,
}: {
  label: string;
  Icon: typeof Swords;
  bg: string;
  delay: number;
  onClick: () => void;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.5, y: 8 }}
      animate={reduce ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
      exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.5, y: 8 }}
      transition={{ duration: reduce ? 0.1 : 0.22, ease: "easeOut", delay }}
      style={{ backgroundColor: bg }}
      className="flex h-12 w-12 items-center justify-center rounded-full shadow-lg shadow-ink/15 transition-transform motion-safe:active:scale-90"
    >
      <Icon className="h-5 w-5 text-surface" strokeWidth={1.75} aria-hidden />
    </motion.button>
  );
}

// ─── Habilidades de cura roláveis ────────────────────────────────────────
// Cura pelas Mãos e afins: um dado próprio, que ninguém tinha onde rolar.
// Os bônus de cura (Cura Gentil, Aura Restauradora) entram aqui igual entram
// nas magias — é o mesmo resolvedor.
function HealingAbilityPicker({
  derived,
  pushRoll,
}: {
  derived: DerivedCharacter | null;
  pushRoll: (e: RollEntry) => void;
}) {
  const curas = derived?.resolved.healingAbilities ?? [];
  if (curas.length === 0) return null;

  function roll(cura: { name: string; dice: string; pmCost?: number }) {
    const { rolls, flat, total } = rollFormula(cura.dice);
    const mods = healModifiers(
      cura.dice,
      derived?.modifiers ?? {},
      derived?.resolved.healBonuses ?? [],
      derived?.resolved.healPerDie ?? 0,
      true
    );
    pushRoll({
      kind: "dano",
      id: rollId(cura.name),
      label: cura.name,
      dice: cura.dice,
      rolls,
      flat,
      mods,
      total: total + sumHealModifiers(mods),
      detail: "cura",
    });
  }

  return (
    <div className="mb-4">
      <h3 className="text-[10px] uppercase tracking-widest text-inkSoft font-sans font-semibold mb-2">
        Cura
      </h3>
      <div className="space-y-1.5">
        {curas.map((cura) => (
          <div
            key={cura.name}
            className="flex items-center justify-between gap-2 rounded-lg border border-line bg-surface px-3 py-1.5"
          >
            <div className="min-w-0">
              <span className="text-[12px] font-sans text-ink truncate">{cura.name}</span>
              {cura.pmCost ? (
                <span className="text-[9px] font-sans text-inkSoft ml-1.5">{cura.pmCost} PM</span>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => roll(cura)}
              aria-label={`Rolar ${cura.name}`}
              title={`Rolar ${cura.dice} de cura`}
              className="inline-flex h-11 shrink-0 items-center justify-center rounded-md border border-ok/40 bg-ok/5 px-2.5 font-sans text-[11px] font-semibold text-ok transition-colors hover:bg-ok hover:text-surface motion-safe:active:scale-95"
            >
              {cura.dice}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Raio Arcano (poder de Arcanista) — ataque à distância, não é magia ──
// O poder (class.ts, "arcanista-raio-arcano") nunca teve `grants`: seu dano
// escala com o círculo máximo do conjurador, e não existe grant genérico pra
// isso. Como não é uma magia aprendida (não passa pelo SpellbookSelection),
// não tinha onde rolar — o jogador escolhia o poder e nada aparecia em lugar
// nenhum da ficha. Mesmo padrão do Usurpar: rolagem de mesa, gated no id do
// poder em vez de num grant.
//
// Dois upgrades de classe mudam a conta direto (também "ponytail" em
// class.ts, mesmo motivo): Raio Poderoso troca o dado por d8, e Arcano de
// Batalha soma o atributo-chave no dano. Os outros dois upgrades (Raio
// Elemental — tipo de dano à escolha por 1 PM; Raio Dividido — ação completa
// em vários alvos) mudam economia de ação/alvo, não a rolagem — ficam só na
// descrição por ora.
function RaioArcanoPicker({
  derived,
  pushRoll,
}: {
  derived: DerivedCharacter | null;
  pushRoll: (e: RollEntry) => void;
}) {
  const abilities = derived?.resolved.abilities;
  const temPoder = abilities?.has("arcanista-raio-arcano") ?? false;
  if (!temPoder) return null;

  const circulos = Math.max(1, derived?.maxCircle ?? 1);
  const ladoDoDado = abilities?.has("arcanista-raio-poderoso") ? 8 : 6;
  const bonusDeAtributo = abilities?.has("arcanista-arcano-de-batalha")
    ? (derived?.modifiers[derived.castingKeyAttr.arcana] ?? 0)
    : 0;
  const dice = `${circulos}d${ladoDoDado}${
    bonusDeAtributo !== 0 ? (bonusDeAtributo > 0 ? `+${bonusDeAtributo}` : `${bonusDeAtributo}`) : ""
  }`;
  const cd = derived?.castingCd.arcana ?? 10;

  function roll() {
    const { rolls, flat, total } = rollFormula(dice);
    pushRoll({
      kind: "dano",
      id: rollId("Raio Arcano"),
      label: "Raio Arcano",
      dice,
      rolls,
      flat,
      total,
      detail: "essência",
    });
  }

  return (
    <div className="mb-4">
      <h3 className="text-[10px] uppercase tracking-widest text-inkSoft font-sans font-semibold mb-2">
        Raio Arcano
      </h3>
      <p className="mb-2 text-[9px] font-sans text-inkSoft italic">
        Ação padrão, alcance curto, sem custo de PM. Reflexos (CD {cd}) reduz à metade.
      </p>
      <div className="flex items-center justify-between gap-2 rounded-lg border border-line bg-surface px-3 py-1.5">
        <span className="text-[12px] font-sans text-ink">Raio Arcano · {circulos}º círculo</span>
        <button
          type="button"
          onClick={roll}
          aria-label="Rolar Raio Arcano"
          title={`Rolar ${dice} de dano de essência`}
          className="inline-flex h-11 shrink-0 items-center justify-center rounded-md border border-brand/40 bg-brand/5 px-2.5 font-sans text-[11px] font-semibold text-brand transition-colors hover:bg-brand hover:text-surface motion-safe:active:scale-95"
        >
          {dice}
        </button>
      </div>
    </div>
  );
}

// ─── Usurpar (Usurpador) — magia divina lançada na hora, sem aprender ────
// O Usurpador nunca tem uma lista de "magias conhecidas": ele navega a
// lista divina inteira até o círculo que acessa e arrisca um teste de
// Enganação (CD 15 + custo em PM da magia) a cada lançamento. Por isso não
// passa pelo SpellbookSelection do wizard (aquilo modela magia APRENDIDA) —
// é uma rolagem de mesa, igual à Cura pelas Mãos acima.
function UsurparPicker({
  derived,
  skillModifiers,
  pushRoll,
}: {
  derived: DerivedCharacter | null;
  skillModifiers: Record<string, number>;
  pushRoll: (e: RollEntry) => void;
}) {
  const podeUsurpar = derived?.resolved.abilities.has("usurpador-usurpar") ?? false;
  if (!podeUsurpar) return null;

  const maxCircle = derived?.maxCircle ?? 0;
  const enganacao = skillModifiers["Enganação"] ?? 0;
  const spells = SPELLS.filter(
    (s) => s.circle >= 1 && s.circle <= maxCircle && (s.tradition === "divina" || s.tradition === "ambas")
  ).sort((a, b) => a.circle - b.circle || a.name.localeCompare(b.name, "pt-BR"));

  function roll(sp: SpellDef) {
    const cd = 15 + sp.cost;
    const d20 = 1 + Math.floor(Math.random() * 20);
    const total = d20 + enganacao;
    const nat = d20 === 20 ? "crit" : d20 === 1 ? "fail" : null;
    pushRoll({
      kind: "d20",
      id: rollId(sp.name),
      label: `Usurpar: ${sp.name} (CD ${cd})`,
      d20,
      modifier: enganacao,
      situational: 0,
      total,
      nat,
    });
  }

  return (
    <div className="mb-4">
      <h3 className="text-[10px] uppercase tracking-widest text-inkSoft font-sans font-semibold mb-2">
        Usurpar — magia divina ({maxCircle}º círculo máx.)
      </h3>
      <p className="mb-2 text-[9px] font-sans text-inkSoft italic">
        Teste de Enganação (CD 15 + custo em PM). Falhou: PM gastos, magia perdida. Não pode
        escolher 10; sofre penalidade de armadura e –5 extra perto de símbolo sagrado visível
        (não calculado aqui).
      </p>
      {spells.length === 0 ? (
        <p className="text-[11px] font-sans text-inkSoft px-1">Nenhuma magia divina de 1º círculo ou acima acessível ainda.</p>
      ) : (
        <div className="space-y-1.5 max-h-64 overflow-y-auto">
          {spells.map((sp) => (
            <div
              key={sp.id}
              className="flex items-center justify-between gap-2 rounded-lg border border-line bg-surface px-3 py-1.5"
            >
              <div className="min-w-0">
                <span className="text-[12px] font-sans text-ink truncate">{sp.name}</span>
                <span className="text-[9px] font-sans text-inkSoft ml-1.5">
                  {sp.circle}º · {sp.cost} PM
                </span>
              </div>
              <button
                type="button"
                onClick={() => roll(sp)}
                aria-label={`Usurpar ${sp.name}`}
                title={`Rolar 1d20 ${fmtMod(enganacao)} Enganação contra CD ${15 + sp.cost}`}
                className="inline-flex h-11 shrink-0 items-center justify-center rounded-md border border-brand/40 bg-brand/5 px-2.5 font-sans text-[11px] font-semibold text-brand transition-colors hover:bg-brand hover:text-surface motion-safe:active:scale-95"
              >
                CD {15 + sp.cost}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Habilidades ativas de combate ───────────────────────────────────────
// Golpe Divino e afins são gastos de PM que valem por UM ataque. O motor já
// sabia represá-las (`activeToggles` em ResolveContext: habilidade "active" só
// expande grants se estiver ligada) mas nada preenchia essa lista — os grants
// nunca chegavam a lugar nenhum. Ligar aqui refaz a derivação, então os
// números nos botões de arma já mudam antes de rolar.
//
// Só entram habilidades cujos grants tocam ataque/dano/crítico: uma ativa de
// cura ou deslocamento não tem o que fazer num drawer de ataque.
// As famílias de grant por painel vivem em lib/ui/activeAbilities.ts — ver a
// nota lá sobre por que o teste e a UI precisam ler o mesmo conjunto.

function ActiveAbilityToggles({
  derived,
  grantTypes,
}: {
  derived: DerivedCharacter | null;
  grantTypes: Set<string>;
}) {
  const activeToggles = useCharacterStore((s) => s.activeToggles);
  const toggleAbility = useCharacterStore((s) => s.toggleAbility);

  // Vale para os dois catálogos: habilidade de raça/classe E poder ativo.
  const candidatas = activeTogglesFor(derived?.resolved.abilities ?? [], grantTypes);

  if (candidatas.length === 0) return null;

  return (
    <div>
      <h3 className="text-[10px] uppercase tracking-widest text-inkSoft font-sans font-semibold mb-2">
        Habilidades ativas
      </h3>
      <div className="flex flex-wrap gap-1.5">
        {candidatas.map(({ id, def }) => {
          const on = activeToggles.includes(id);
          return (
            <button
              key={id}
              type="button"
              onClick={() => toggleAbility(id)}
              aria-pressed={on}
              title={def.description}
              className={`text-[11px] font-sans rounded-full border px-2.5 py-1 transition-colors ${
                on
                  ? "bg-pmInk/15 border-pmInk text-pmInk font-semibold"
                  : "border-line text-inkSoft hover:text-ink"
              }`}
            >
              {def.name}
              {def.pmCost ? ` · ${def.pmCost} PM` : ""}
            </button>
          );
        })}
      </div>
      <p className="mt-1 text-[9px] font-sans text-inkSoft italic">
        Ligada, entra nas rolagens abaixo. O gasto de PM é seu — a ficha não desconta.
      </p>
    </div>
  );
}

// ─── Ataque Físico: as armas equipadas ───────────────────────────────────
// Cada arma rola ACERTO (1d20 + perícia + attackBonus) e DANO (dado + Força
// + damageBonus), nos dois botões da linha. Os dois caem no mesmo campo de
// resultado do painel, junto com o teste genérico de Luta/Pontaria.
//
// O acerto por arma existe porque os bônus de poder são escopados por arma:
// "+2 em ataques com machados" não cabe no modificador da perícia, que é o
// mesmo para tudo.
function WeaponRollPicker({
  derived,
  skillModifiers,
  situational,
  pushRoll,
}: {
  derived: DerivedCharacter | null;
  skillModifiers: Record<string, number>;
  situational: number;
  pushRoll: (e: RollEntry) => void;
}) {
  const equippedItems = useCharacterStore((s) => s.equippedItems);
  // Punho e armas naturais entram junto das equipadas: não são item de
  // catálogo, mas rolam igual. É o que faz os grants de grupo "unarmed"
  // (Lutador) e "natural" (Druida, poderes da Tormenta) terem onde casar.
  const weapons: CreationItem[] = [
    ...Object.values(equippedItems).filter((item): item is CreationItem => !!item?.damage),
    unarmedWeapon(derived?.resolved.unarmedDamageDice ?? []),
    ...naturalWeaponItems(derived?.resolved.naturalWeapons ?? []),
  ];

  // Corpo a corpo testa Luta; à distância (inclusive arremesso) testa Pontaria.
  const skillOf = (item: CreationItem) =>
    effectiveWeaponRange(item) === "ranged" ? "Pontaria" : "Luta";

  // Ameaça de crítico no ataque arma o dano pra dobrar/triplicar na PRÓXIMA
  // rolagem de dano dessa arma — sem isso o jogador tinha que multiplicar o
  // resultado na mão. Consumido (desarmado) assim que o dano é rolado, e
  // também clicável direto (o jogador pode confirmar/desarmar manualmente,
  // já que T20 pede um segundo teste de ataque pra CONFIRMAR a ameaça).
  const [critArmed, setCritArmed] = useState<Record<string, boolean>>({});

  function rollAttack(item: CreationItem) {
    const skill = skillOf(item);
    const modifier = skillModifiers[skill] ?? 0;
    const mods = attackModifiers(
      item,
      derived?.modifiers ?? {},
      derived?.resolved.attackBonuses ?? []
    );
    const extra = sumDamageModifiers(mods);
    const { margin } = critProfile(item, derived?.resolved.critModifiers ?? []);
    const d20 = 1 + Math.floor(Math.random() * 20);
    // Ameaça de crítico usa a margem EFETIVA da arma (com os critModifier de
    // poder), não um 20 fixo.
    const nat = d20 >= margin ? "crit" : d20 === 1 ? "fail" : null;
    if (nat === "crit") setCritArmed((prev) => ({ ...prev, [item.instanceId]: true }));
    pushRoll({
      kind: "d20",
      id: rollId(item.name),
      label: `${itemDisplayName(item)} · ${skill}`,
      d20,
      modifier: modifier + extra,
      situational,
      total: d20 + modifier + extra + situational,
      nat,
    });
  }

  function rollDamage(item: CreationItem) {
    const [dicePart, ...typeParts] = item.damage!.split(" ");
    const detail = typeParts.join(" ") || "dano";
    const isCrit = !!critArmed[item.instanceId];
    if (isCrit) setCritArmed((prev) => ({ ...prev, [item.instanceId]: false }));
    // Passo TROCA o dado (1d8 -> 1d10), nao adiciona: por isso aplica na
    // notacao antes de rolar, e nao como parcela somada depois.
    const passos = damageStepsFor(item, derived?.resolved.damageSteps ?? []);
    // Força (corpo a corpo/arremesso) + damageBonus de poder — ver
    // engine/weaponBonuses.ts. Vale por rolagem, não por metade da notação.
    const mods = damageModifiers(
      item,
      derived?.modifiers ?? {},
      derived?.resolved.damageBonuses ?? []
    );
    const extra = sumDamageModifiers(mods);
    const { multiplier } = critProfile(item, derived?.resolved.critModifiers ?? []);
    // Dados extras de habilidade ligada (Golpe Divino "+1d8"): rolados, nao
    // somados — por isso viram parcela propria, com o resultado do dado. Não
    // multiplicam no crítico — só o dado BASE da arma multiplica em T20.
    const extraDice = damageDiceFor(
      item,
      derived?.resolved.damageDiceBonuses ?? [],
      derived?.resolved.damageDiceUpgrades ?? []
    );
    const extraParts = extraDice.map((d) => {
      const r = rollFormula(d);
      return { label: d, value: r.total };
    });
    const extraDiceTotal = sumDamageModifiers(extraParts);
    // Versátil/dupla ("1d6/1d8", "2d4/2d4"): cada metade é uma rolagem própria,
    // porque são empunhaduras/golpes distintos, não uma soma.
    for (const cru of dicePart.split("/")) {
      const passo = stepDamage(cru, passos);
      const dice = isCrit ? critDice(passo, multiplier) : passo;
      const { rolls, flat, total } = rollFormula(dice);
      pushRoll({
        kind: "dano",
        id: rollId(item.name),
        label: isCrit
          ? `${itemDisplayName(item)} · crítico ×${multiplier}`
          : itemDisplayName(item),
        dice,
        rolls,
        flat,
        mods: [...mods, ...extraParts],
        total: total + extra + extraDiceTotal,
        detail,
      });
    }
  }

  // Sem early-return: o punho está sempre na lista, então nunca fica vazia.
  return (
    <div>
      <h3 className="text-[10px] uppercase tracking-widest text-inkSoft font-sans font-semibold mb-2">
        Armas
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
        {weapons.map((item) => {
          const mods = damageModifiers(
            item,
            derived?.modifiers ?? {},
            derived?.resolved.damageBonuses ?? []
          );
          const extra = sumDamageModifiers(mods);
          const passos = damageStepsFor(item, derived?.resolved.damageSteps ?? []);
          const dado = item
            .damage!.split(" ")[0]
            .split("/")
            .map((d) => stepDamage(d, passos))
            .join("/");
          // Dados extras de habilidade ligada entram no rotulo do botao: sem
          // isso o ataque subia com o toggle e o dano parecia nao ter mudado.
          const extraDados = damageDiceFor(
            item,
            derived?.resolved.damageDiceBonuses ?? [],
            derived?.resolved.damageDiceUpgrades ?? []
          );
          const skill = skillOf(item);
          const atkMods = attackModifiers(
            item,
            derived?.modifiers ?? {},
            derived?.resolved.attackBonuses ?? []
          );
          const atk = (skillModifiers[skill] ?? 0) + sumDamageModifiers(atkMods) + situational;
          const { margin, multiplier } = critProfile(
            item,
            derived?.resolved.critModifiers ?? []
          );
          const armed = !!critArmed[item.instanceId];
          return (
            <div
              key={item.instanceId}
              className="rounded-lg border border-line bg-surface px-3 py-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-sans text-ink truncate min-w-0">{itemDisplayName(item)}</span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => rollAttack(item)}
                    aria-label={`Rolar ataque com ${itemDisplayName(item)} (${skill})`}
                    title={`1d20 ${fmtMod(atk)} — ${skill}${
                      atkMods.length
                        ? `, inclui ${atkMods.map((m) => `${fmtMod(m.value)} ${m.label}`).join(" ")}`
                        : ""
                    }. Ameaça a partir de ${margin}`}
                    className="inline-flex h-11 shrink-0 items-center justify-center rounded-md border border-brand/40 bg-brand/5 px-2.5 font-sans text-[11px] font-semibold text-brand transition-colors hover:bg-brand hover:text-surface motion-safe:active:scale-95"
                  >
                    {fmtMod(atk)}
                  </button>
                  <button
                    type="button"
                    onClick={() => rollDamage(item)}
                    aria-label={`Rolar dano de ${itemDisplayName(item)}${armed ? ", crítico armado" : ""}`}
                    title={`Rolar ${item.damage}${
                      mods.length
                        ? ` ${mods.map((m) => `${fmtMod(m.value)} ${m.label}`).join(" ")}`
                        : ""
                    }${armed ? ` — CRÍTICO: dado base ×${multiplier}` : " (dado crítico não incluso)"}`}
                    className={`inline-flex h-11 shrink-0 items-center justify-center rounded-md border px-2.5 font-sans text-[11px] font-semibold transition-colors motion-safe:active:scale-95 ${
                      armed
                        ? "border-ok bg-ok/15 text-ok hover:bg-ok hover:text-surface"
                        : "border-pmInk/40 bg-pmInk/5 text-pmInk hover:bg-pmInk hover:text-surface"
                    }`}
                  >
                    {dado}
                    {extraDados.map((d) => `+${d}`).join("")}
                    {extra !== 0 ? fmtMod(extra) : ""}
                    {armed ? ` ×${multiplier}` : ""}
                  </button>
                </div>
              </div>
              <div className="mt-0.5 flex items-center justify-between gap-2">
                {/* Mesmo formato do resto da ficha (formatCritProfile): margem/×mult. */}
                <p className="text-[9px] font-sans text-inkSoft">
                  {skill} · crítico {margin}/×{multiplier}
                </p>
                {/* Ameaça de crítico arma sozinha (ataque acima da margem), mas
                    T20 pede confirmação/critério de mesa — por isso também dá
                    pra ligar/desligar na mão, sem precisar rolar o ataque de novo. */}
                <button
                  type="button"
                  onClick={() =>
                    setCritArmed((prev) => ({ ...prev, [item.instanceId]: !prev[item.instanceId] }))
                  }
                  aria-pressed={armed}
                  title="Confirmar/cancelar crítico manualmente para a próxima rolagem de dano"
                  className={`text-[9px] font-sans rounded-full border px-1.5 py-0.5 transition-colors ${
                    armed
                      ? "border-ok bg-ok/15 text-ok font-semibold"
                      : "border-line text-inkSoft hover:text-ink"
                  }`}
                >
                  {armed ? "Crítico armado" : "Marcar crítico"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Manobras de combate ─────────────────────────────────────────────────
// Derrubar/desarmar/quebrar são testes de ATAQUE em T20, então a rolagem é a
// mesma do acerto — Luta + o que a arma da mão principal somar — com o
// maneuverBonus por cima. As três aparecem sempre: são ações básicas de
// combate; o que muda com os poderes é o bônus.
const MANEUVERS: { id: Maneuver; label: string }[] = [
  { id: "derrubar", label: "Derrubar" },
  { id: "desarmar", label: "Desarmar" },
  { id: "quebrar", label: "Quebrar" },
  { id: "agarrar", label: "Agarrar" },
];

function ManeuverPicker({
  derived,
  skillModifiers,
  situational,
  pushRoll,
}: {
  derived: DerivedCharacter | null;
  skillModifiers: Record<string, number>;
  situational: number;
  pushRoll: (e: RollEntry) => void;
}) {
  const equippedItems = useCharacterStore((s) => s.equippedItems);
  // A manobra é feita com a arma empunhada — daí o attackBonus dela contar.
  const mainHand = equippedItems.mainHand;
  const armaMods = mainHand?.damage
    ? attackModifiers(mainHand, derived?.modifiers ?? {}, derived?.resolved.attackBonuses ?? [])
    : [];
  const armaExtra = sumDamageModifiers(armaMods);
  const luta = skillModifiers["Luta"] ?? 0;

  function roll(maneuver: Maneuver, label: string) {
    const bonus = maneuverModifier(maneuver, derived?.resolved.maneuverBonuses ?? []);
    const modifier = luta + armaExtra + bonus;
    const d20 = 1 + Math.floor(Math.random() * 20);
    const nat = d20 === 20 ? "crit" : d20 === 1 ? "fail" : null;
    pushRoll({
      kind: "d20",
      id: rollId(label),
      label: mainHand ? `${label} · ${mainHand.name}` : label,
      d20,
      modifier,
      situational,
      total: d20 + modifier + situational,
      nat,
    });
  }

  return (
    <div>
      <h3 className="text-[10px] uppercase tracking-widest text-inkSoft font-sans font-semibold mb-2">
        Manobras
      </h3>
      <div className="grid grid-cols-3 gap-1.5">
        {MANEUVERS.map(({ id, label }) => {
          const bonus = maneuverModifier(id, derived?.resolved.maneuverBonuses ?? []);
          const total = luta + armaExtra + bonus + situational;
          return (
            <button
              key={id}
              type="button"
              onClick={() => roll(id, label)}
              aria-label={`Rolar manobra ${label}`}
              title={`1d20 ${fmtMod(total)} — teste de ataque para ${label.toLowerCase()}${
                bonus !== 0 ? `, inclui ${fmtMod(bonus)} do poder` : ""
              }`}
              className="inline-flex h-11 flex-col items-center justify-center rounded-lg border border-line bg-surface px-1 font-sans transition-colors hover:border-brand/50 motion-safe:active:scale-95"
            >
              <span className="text-[10px] text-ink leading-none">{label}</span>
              <span className="text-[11px] font-semibold text-brand tabular-nums leading-none mt-0.5">
                {fmtMod(total)}
              </span>
            </button>
          );
        })}
      </div>
      {!mainHand && (
        <p className="mt-1 text-[9px] font-sans text-inkSoft italic">
          Sem arma na mão principal — só o modificador de Luta.
        </p>
      )}
    </div>
  );
}

// ─── Grimório: escolhe uma magia conhecida e rola 1d20 + chave ───────────
function spellKeyAttrFor(sp: SpellDef, derived: DerivedCharacter | null): AttrKey {
  const override = derived?.spellCastingAttr[sp.id];
  if (override) return override;
  const isDivine = !!derived?.hasDivineSpellcasting;
  const tradicao: "arcana" | "divina" = isDivine ? "divina" : "arcana";
  const trad = sp.tradition === "ambas" ? tradicao : sp.tradition;
  return derived ? derived.castingKeyAttr[trad] : isDivine ? "wis" : "int";
}

function fmtMod(n: number): string {
  return n >= 0 ? `+${n}` : `${n}`;
}

function SpellRollPicker({
  knownSpells,
  derived,
  sheetIsCaster,
  history,
  pushRoll,
}: {
  knownSpells: string[];
  derived: DerivedCharacter | null;
  sheetIsCaster: boolean;
  history: RollEntry[];
  pushRoll: (e: RollEntry) => void;
}) {
  const spells = knownSpells
    .map((id) => SPELLS.find((s) => s.id === id))
    .filter((s): s is SpellDef => !!s)
    .sort((a, b) => a.circle - b.circle || a.name.localeCompare(b.name, "pt-BR"));

  // Mesmo destino do teste de conjuração: o campo de resultado lá em cima.
  function rollDamage(sp: SpellDef) {
    if (!sp.damage) return;
    const { rolls, flat, total } = rollFormula(sp.damage.dice);
    // Magia de cura soma os bonus de cura (Cura Gentil, Aura Restauradora);
    // magia de dano nao. Magia e sempre habilidade magica, entao magical=true.
    const mods =
      sp.damage.type === "cura"
        ? healModifiers(
            sp.damage.dice,
            derived?.modifiers ?? {},
            derived?.resolved.healBonuses ?? [],
            derived?.resolved.healPerDie ?? 0,
            true
          )
        : [];
    pushRoll({
      kind: "dano",
      id: rollId(sp.name),
      label: sp.name,
      dice: sp.damage.dice,
      rolls,
      flat,
      mods,
      total: total + sumHealModifiers(mods),
      detail: sp.damage.type,
    });
  }

  function roll(sp: SpellDef) {
    const keyAttr = spellKeyAttrFor(sp, derived);
    const modifier = derived?.modifiers[keyAttr] ?? 0;
    const d20 = 1 + Math.floor(Math.random() * 20);
    const total = d20 + modifier;
    const nat = d20 === 20 ? "crit" : d20 === 1 ? "fail" : null;
    pushRoll({ kind: "d20", id: rollId(sp.name), label: sp.name, d20, modifier, situational: 0, total, nat });
  }

  // Classe que não conjura mas TEM magia (Orar do paladino, dom de devoção)
  // continua podendo rolar o que ganhou — o aviso só vale quando não há magia
  // nenhuma para lançar.
  if (!sheetIsCaster && spells.length === 0) {
    return <p className="text-[11px] font-sans text-inkSoft px-1">Esta classe não conjura magias.</p>;
  }

  return (
    <div className="space-y-4">
      <CompactResult latest={history[0] ?? null} history={history} />

      {spells.length === 0 ? (
        <p className="text-[11px] font-sans text-inkSoft px-1">Nenhuma magia conhecida ainda.</p>
      ) : (
        <div className="space-y-1.5">
          {spells.map((sp) => {
            const colors = SCHOOL_COLORS[sp.school];
            const keyAttr = spellKeyAttrFor(sp, derived);
            const mod = derived?.modifiers[keyAttr] ?? 0;
            return (
              <div
                key={sp.id}
                className={`rounded-lg border px-3 py-1.5 ${colors.card}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[12px] font-serif font-semibold text-ink truncate">{sp.name}</span>
                    <span className="text-[9px] font-sans text-inkSoft ml-1.5">{sp.cost} PM</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-sm font-bold text-ink tabular-nums w-7 text-right">{fmtMod(mod)}</span>
                    <button
                      type="button"
                      onClick={() => roll(sp)}
                      aria-label={`Rolar teste de ${sp.name}`}
                      title="Rolar 1d20 + atributo-chave"
                      className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-brand/40 bg-brand/5 font-sans text-[11px] font-semibold text-brand transition-colors hover:bg-brand hover:text-surface motion-safe:active:scale-95"
                    >
                      <Dices className="h-3 w-3" strokeWidth={2} aria-hidden />
                    </button>
                    {sp.damage && (
                      <button
                        type="button"
                        onClick={() => rollDamage(sp)}
                        aria-label={`Rolar ${sp.damage.type === "cura" ? "cura" : "dano"} de ${sp.name}`}
                        title={`Rolar ${sp.damage.dice} (${sp.damage.type})`}
                        className="inline-flex h-11 items-center justify-center rounded-md border border-pmInk/40 bg-pmInk/5 px-2 font-sans text-[10px] font-semibold text-pmInk transition-colors hover:bg-pmInk hover:text-surface motion-safe:active:scale-95"
                      >
                        {sp.damage.dice}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Resultado + histórico compacto (reduzido do ResultCard/HistoryList
// do SkillsRollPanel — o Grimório não precisa da mesma densidade). ────────
function CompactResult({ latest, history }: { latest: RollEntry | null; history: RollEntry[] }) {
  return (
    <div className="rounded-xl border border-line bg-surface p-3">
      {!latest ? (
        <p className="text-inkSoft text-xs font-sans italic text-center">
          Role uma magia para ver o resultado aqui.
        </p>
      ) : (
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-serif font-bold text-ink truncate">{latest.label}</span>
            <span
              className={`text-2xl font-bold font-serif tabular-nums ${
                latest.kind === "dano"
                  ? "text-pmInk"
                  : latest.nat === "crit"
                  ? "text-ok"
                  : latest.nat === "fail"
                  ? "text-alert2"
                  : "text-brand"
              }`}
            >
              {latest.total}
            </span>
          </div>
          {/* A conta por trás do total — sem isso o jogador via só o número
              final e não tinha como conferir d20+mod ou os dados de dano. */}
          <p className="mt-0.5 text-[10px] font-sans text-inkSoft">
            {latest.kind === "d20" ? (
              <>
                d20 <span className="text-ink font-semibold tabular-nums">{latest.d20}</span>{" "}
                {fmtMod(latest.modifier)} mod
                {latest.situational !== 0 ? ` ${fmtMod(latest.situational)} sit.` : ""}
              </>
            ) : (
              <>
                {latest.dice}{" "}
                <span className="text-ink font-semibold tabular-nums">{latest.rolls.join(" + ")}</span>
                {latest.flat !== 0 ? ` ${fmtMod(latest.flat)}` : ""}
                {latest.mods?.map((m) => (
                  <span key={m.label} className="text-pmInk">
                    {" "}
                    {fmtMod(m.value)} {m.label}
                  </span>
                ))}
                {" · "}
                {latest.detail === "cura" ? "cura" : `dano · ${latest.detail}`}
              </>
            )}
          </p>
        </div>
      )}
      {history.length > 1 && (
        <ul className="mt-2 space-y-0.5 border-t border-line pt-2">
          {history.slice(1).map((h) => (
            <li key={h.id} className="flex items-center justify-between text-[10px] font-sans text-inkSoft">
              <span className="truncate">{h.label}</span>
              <span className="tabular-nums">{h.total}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
