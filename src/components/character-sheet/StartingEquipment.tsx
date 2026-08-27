"use client";

// ============================================================
// PASSO — Equipamento inicial de nível 1 (Parte 2)
// ============================================================
// Dropdowns populados FILTRANDO o catálogo por categoria/proficiência. As
// proficiências vêm do motor (derived.resolved.proficiencies), então a oferta
// é EMERGENTE: o Arcanista (sem light-armor) simplesmente não vê armadura.
// O catálogo geral fica BLOQUEADO na criação — o jogador recebe o kit aqui.

import { useEffect, useMemo, useState } from "react";
import { useCharacterStore } from "../../store/character-store";
import { useDerivedCharacter } from "../../lib/engine/character";
import { CREATION_ITEMS, isSupplementItem, itemSupplement } from "../../lib/constants/items";
import type { CreationItemDef } from "../../lib/constants/items";
import { effectiveWeaponRange } from "../../lib/engine/itemChoice";
import {
  FIXED_KIT_ITEMS,
  KIT_SHIELD,
  LIGHT_ARMOR_OPTIONS,
  HEAVY_ARMOR_OPTIONS,
  weaponsByCategory,
} from "../../lib/data/startingKit";
import { WizardBackButton } from "./WizardBackButton";
import { StartingTibaresRoll } from "./TibaresWallet";

export function StartingEquipment({
  onConfirm,
  onBack,
}: {
  onConfirm: () => void;
  onBack?: () => void;
}) {
  const derived = useDerivedCharacter();
  const setStartingKit = useCharacterStore((s) => s.setStartingKit);
  const profs = derived?.resolved.proficiencies;

  const canMartial = !!profs?.has("martial-weapons");
  const canLight = !!profs?.has("light-armor");
  const canHeavy = !!profs?.has("heavy-armor");
  const canShield = !!profs?.has("shields");

  const simpleWeapons = useMemo(() => weaponsByCategory("simples"), []);
  const martialWeapons = useMemo(() => weaponsByCategory("marcial"), []);
  // Uma única peça de armadura (regra: 1 armadura). Brunea entra como opção
  // extra quando proficiente em pesada — o modelo de grants mantém os
  // conditionals separados; aqui a UI unifica no slot de armadura.
  const armorOptions = useMemo(
    () => [...(canLight ? LIGHT_ARMOR_OPTIONS : []), ...(canHeavy ? HEAVY_ARMOR_OPTIONS : [])],
    [canLight, canHeavy]
  );

  const [simple, setSimple] = useState("");
  const [martial, setMartial] = useState("");
  const [armor, setArmor] = useState("");

  // Defaults assim que as opções ficam disponíveis.
  useEffect(() => {
    if (!simple && simpleWeapons.length) setSimple(simpleWeapons[0]);
  }, [simple, simpleWeapons]);
  useEffect(() => {
    if (canMartial && !martial && martialWeapons.length) setMartial(martialWeapons[0]);
  }, [canMartial, martial, martialWeapons]);
  useEffect(() => {
    if (armorOptions.length && !armorOptions.includes(armor)) setArmor(armorOptions[0]);
  }, [armorOptions, armor]);

  // Recompõe o kit no inventário a cada mudança (idempotente via instanceId kit-*).
  useEffect(() => {
    const items = [...FIXED_KIT_ITEMS];
    if (simple) items.push(simple);
    if (canMartial && martial) items.push(martial);
    if (armorOptions.length && armor) items.push(armor);
    if (canShield) items.push(KIT_SHIELD);
    setStartingKit(items);
  }, [simple, martial, armor, canMartial, canShield, armorOptions.length, setStartingKit]);

  return (
    <div className="min-h-screen bg-canvas text-ink font-serif flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold text-brand tracking-wide">Equipamento Inicial</h1>
          <p className="text-inkSoft mt-1 font-sans text-sm">
            Você recebe o kit de nível 1. O catálogo completo fica disponível depois da criação.
          </p>
        </div>

        <div className="bg-surface border border-line rounded-xl p-6 space-y-5">
          {/* Fixos */}
          <div>
            <Label>Itens fixos</Label>
            <div className="flex flex-wrap gap-1.5">
              {FIXED_KIT_ITEMS.map((n) => (
                <span
                  key={n}
                  className="text-[11px] font-sans bg-surface2 border border-line text-inkSoft rounded-full px-2.5 py-1"
                >
                  {n}
                </span>
              ))}
            </div>
          </div>

          {/* Arma simples — todos */}
          <Dropdown label="Arma simples" value={simple} onChange={setSimple} options={simpleWeapons} />

          {/* Arma marcial — só proficiente */}
          {canMartial && (
            <Dropdown label="Arma marcial" value={martial} onChange={setMartial} options={martialWeapons} />
          )}

          {/* Armadura — só se proficiente (Arcanista não vê) */}
          {armorOptions.length > 0 ? (
            <Dropdown label="Armadura" value={armor} onChange={setArmor} options={armorOptions} />
          ) : (
            <p className="text-[11px] font-sans text-inkSoft">
              Sem proficiência em armadura — você começa sem armadura.
            </p>
          )}

          {/* Escudo — concedido automaticamente */}
          {canShield && (
            <div>
              <Label>Escudo</Label>
              <div className="flex items-center gap-2 bg-surface2 border border-line rounded-lg px-3 py-2">
                <span className="text-[11px] font-sans text-ink font-semibold">{KIT_SHIELD}</span>
                <span className="text-[9px] font-sans uppercase tracking-wider text-pmInk bg-pmInk/10 border border-pmInk/30 rounded-full px-2 py-0.5">
                  concedido
                </span>
              </div>
            </div>
          )}

          {/* Dinheiro inicial — T$ 4d6 (rolado, ver lib/character/tibares.ts) */}
          <StartingTibaresRoll />

          <div className="flex gap-3">
            <WizardBackButton onBack={onBack} />
            <button
              onClick={onConfirm}
              className="flex-1 py-3 bg-brand text-surface font-bold rounded-lg font-serif tracking-wide transition-colors hover:bg-brandDark active:bg-brandDark"
            >
              Confirmar equipamento
            </button>
          </div>
        </div>

        <p className="text-center text-inkSoft text-[11px] font-sans mt-4">
          Os itens escolhidos entram no inventário e contam na carga. Cada 1.000 tibares
          carregados ocupam 1 espaço.
        </p>
      </div>
    </div>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return (
    <label className="block text-xs uppercase tracking-widest text-inkSoft font-sans font-semibold mb-2">
      {children}
    </label>
  );
}

// Cabeçalho de agrupamento do item no dropdown. Arma → alcance (derivado de
// `groups`, mesma fonte que o resolvedor de itemChoice usa); armadura → a
// categoria de proficiência, que é o que muda a decisão do jogador.
// Item de suplemento vai para um optgroup próprio ("Corpo a corpo · Heróis de
// Arton"): `<option>` nativa não aceita selo, e sem a separação a arma de
// suplemento se mistura às do básico no meio da lista, sem aviso nenhum.
export function groupOf(name: string): string {
  const def = CREATION_ITEMS[name];
  if (!def) return "Outros";
  return isSupplementItem(def)
    ? `${baseGroupOf(def)} · ${itemSupplement(def)}`
    : baseGroupOf(def);
}

function baseGroupOf(def: CreationItemDef): string {
  if (def.category === "weapon") {
    return effectiveWeaponRange(def) === "ranged" ? "À distância" : "Corpo a corpo";
  }
  if (def.category === "armor") {
    return def.armorCategory === "pesada" ? "Pesada" : "Leve";
  }
  if (def.category === "shield") return "Escudos";
  return "Outros";
}

function Dropdown({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
}) {
  // ponytail: `<optgroup>` nativo — a ordem dos grupos segue a ordem do
  // catálogo (Map preserva inserção), que já sai coerente. Se algum dia
  // precisar de ordem própria, uma lista fixa de rótulos resolve.
  const groups = useMemo(() => {
    const byGroup = new Map<string, string[]>();
    for (const o of options) {
      const g = groupOf(o);
      const bucket = byGroup.get(g);
      if (bucket) bucket.push(o);
      else byGroup.set(g, [o]);
    }
    return [...byGroup];
  }, [options]);

  return (
    <div>
      <Label>{label}</Label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-canvas border border-line text-ink rounded-lg px-3 py-2.5 font-serif focus:border-brand focus:outline-none transition-colors cursor-pointer"
      >
        {groups.map(([group, items]) => (
          <optgroup key={group} label={group}>
            {items.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </div>
  );
}
