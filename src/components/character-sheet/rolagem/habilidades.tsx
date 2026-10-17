"use client";

// Habilidades que mudam a rolagem: cura com modificadores, Usurpar e os
// toggles de habilidades ativas (Golpe Divino e afins).

import { SPELLS, type SpellDef } from "../../../lib/constants/spells";
import { activeTogglesFor } from "../../../lib/ui/activeAbilities";
import { formatModifier } from "../sheetFormat";
import { healModifiers, sumHealModifiers } from "../../../lib/engine/healing";
import { rollFormula, rollD20 } from "../../../lib/dice";
import { rollId, type RollEntry } from "../SkillsRollPanel";
import { type DerivedCharacter } from "../../../lib/engine/character";
import { useCharacterStore } from "../../../store/character-store";

// ─── Habilidades de cura roláveis ────────────────────────────────────────
// Cura pelas Mãos e afins: um dado próprio, que ninguém tinha onde rolar.
// Os bônus de cura (Cura Gentil, Aura Restauradora) entram aqui igual entram
// nas magias — é o mesmo resolvedor.
export function HealingAbilityPicker({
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

// ─── Usurpar (Usurpador) — magia divina lançada na hora, sem aprender ────
// O Usurpador nunca tem uma lista de "magias conhecidas": ele navega a
// lista divina inteira até o círculo que acessa e arrisca um teste de
// Enganação (CD 15 + custo em PM da magia) a cada lançamento. Por isso não
// passa pelo SpellbookSelection do wizard (aquilo modela magia APRENDIDA) —
// é uma rolagem de mesa, igual à Cura pelas Mãos acima.
export function UsurparPicker({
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
    const d20 = rollD20();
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
                title={`Rolar 1d20 ${formatModifier(enganacao)} Enganação contra CD ${15 + sp.cost}`}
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

export function ActiveAbilityToggles({
  derived,
  grantTypes,
}: {
  derived: DerivedCharacter | null;
  grantTypes: Set<string>;
}) {
  const activeToggles = useCharacterStore((s) => s.activeToggles);
  const toggleAbility = useCharacterStore((s) => s.toggleAbility);
  const poderesDaForja = useCharacterStore((s) => s.poderesDaForja);

  // Vale para os três catálogos: habilidade de raça/classe, poder ativo do
  // livro e poder ativo da Forja (a cópia que a ficha guarda).
  const candidatas = activeTogglesFor(derived?.resolved.abilities ?? [], grantTypes, poderesDaForja);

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
