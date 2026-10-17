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
import { useDerivedCharacter } from "../../hooks/useDerivedCharacter";
import { CREATION_ITEMS } from "../../lib/constants/items";
import { effectiveWeaponRange } from "../../lib/engine/itemChoice";
import {
  FIXED_KIT_ITEMS,
  KIT_SHIELD,
  LIGHT_ARMOR_OPTIONS,
  HEAVY_ARMOR_OPTIONS,
  weaponsByCategory,
} from "../../lib/data/startingKit";
import { StartingTibaresRoll } from "./TibaresWallet";
import { CabecalhoDoPasso, PassoDoWizard, RodapeDoPasso } from "./passo/PassoDoWizard";
import { campo } from "../ui/estilos";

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

  // O que o jogador ESCOLHEU; vazio = ainda não mexeu. O valor efetivo cai
  // na primeira opção disponível, calculado no render. Antes eram três
  // efeitos que gravavam o default no estado: um render a mais e um frame
  // com o <select> vazio sempre que as opções mudavam.
  const [simpleEscolhida, setSimple] = useState("");
  const [martialEscolhida, setMartial] = useState("");
  const [armorEscolhida, setArmor] = useState("");
  const simple = simpleEscolhida || simpleWeapons[0] || "";
  const martial = martialEscolhida || martialWeapons[0] || "";
  const armor = armorOptions.includes(armorEscolhida) ? armorEscolhida : armorOptions[0] ?? "";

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
    <PassoDoWizard
      cabecalho={
        <CabecalhoDoPasso
          sobretitulo="Criação · Inventário"
          titulo="Equipamento Inicial"
          resumo="Você recebe o kit de nível 1. O catálogo completo fica disponível depois da criação."
        />
      }
      rodape={<RodapeDoPasso onBack={onBack} confirmar={{ rotulo: "Confirmar equipamento →", onConfirm }} />}
    >
      <div className="max-w-xl">
        <div className="space-y-5 rounded-2xl border border-line bg-surface p-6">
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

        </div>

        <p className="mt-4 font-sans text-xs text-inkSoft">
          Os itens escolhidos entram no inventário e contam na carga. Cada 1.000 tibares
          carregados ocupam 1 espaço.
        </p>
      </div>
    </PassoDoWizard>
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
export function groupOf(name: string): string {
  const def = CREATION_ITEMS[name];
  if (!def) return "Outros";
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
        className={`${campo} cursor-pointer`}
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
