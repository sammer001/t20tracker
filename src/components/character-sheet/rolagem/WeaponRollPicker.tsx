"use client";

// Gaveta de ataque físico: arma, manobra, dano e crítico.

import { useState } from "react";
import { attackModifiers, critProfile, damageDiceFor, damageModifiers, damageStepsFor, maneuverModifier, naturalWeaponItems, sumDamageModifiers, unarmedWeapon, type Maneuver } from "../../../lib/engine/weaponBonuses";
import { effectiveWeaponRange } from "../../../lib/engine/itemChoice";
import { formatModifier } from "../sheetFormat";
import { itemDisplayName, type CreationItem } from "../../../lib/constants/items";
import { rollFormula, rollD20, critDice } from "../../../lib/dice";
import { rollId, type RollEntry } from "../SkillsRollPanel";
import { stepDamage } from "../../../lib/engine/damageSteps";
import { type DerivedCharacter } from "../../../lib/engine/character";
import { useCharacterStore } from "../../../store/character-store";

// ─── Ataque Físico: as armas equipadas ───────────────────────────────────
// Cada arma rola ACERTO (1d20 + perícia + attackBonus) e DANO (dado + Força
// + damageBonus), nos dois botões da linha. Os dois caem no mesmo campo de
// resultado do painel, junto com o teste genérico de Luta/Pontaria.
//
// O acerto por arma existe porque os bônus de poder são escopados por arma:
// "+2 em ataques com machados" não cabe no modificador da perícia, que é o
// mesmo para tudo.
export function WeaponRollPicker({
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
    const d20 = rollD20();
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
                    title={`1d20 ${formatModifier(atk)} — ${skill}${
                      atkMods.length
                        ? `, inclui ${atkMods.map((m) => `${formatModifier(m.value)} ${m.label}`).join(" ")}`
                        : ""
                    }. Ameaça a partir de ${margin}`}
                    className="inline-flex h-11 shrink-0 items-center justify-center rounded-md border border-brand/40 bg-brand/5 px-2.5 font-sans text-[11px] font-semibold text-brand transition-colors hover:bg-brand hover:text-surface motion-safe:active:scale-95"
                  >
                    {formatModifier(atk)}
                  </button>
                  <button
                    type="button"
                    onClick={() => rollDamage(item)}
                    aria-label={`Rolar dano de ${itemDisplayName(item)}${armed ? ", crítico armado" : ""}`}
                    title={`Rolar ${item.damage}${
                      mods.length
                        ? ` ${mods.map((m) => `${formatModifier(m.value)} ${m.label}`).join(" ")}`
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
                    {extra !== 0 ? formatModifier(extra) : ""}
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

export function ManeuverPicker({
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
    const d20 = rollD20();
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
              title={`1d20 ${formatModifier(total)} — teste de ataque para ${label.toLowerCase()}${
                bonus !== 0 ? `, inclui ${formatModifier(bonus)} do poder` : ""
              }`}
              className="inline-flex h-11 flex-col items-center justify-center rounded-lg border border-line bg-surface px-1 font-sans transition-colors hover:border-brand/50 motion-safe:active:scale-95"
            >
              <span className="text-[10px] text-ink leading-none">{label}</span>
              <span className="text-[11px] font-semibold text-brand tabular-nums leading-none mt-0.5">
                {formatModifier(total)}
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
