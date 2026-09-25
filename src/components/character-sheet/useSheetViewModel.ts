"use client";

// ============================================================
// VIEW-MODEL DA FICHA
// ============================================================
// `SheetBody` fazia quatro coisas antes de chegar ao layout: assinava seis
// fatias da store, rodava dois efeitos de sincronização de espelho, guardava
// estado local e montava quatro estruturas derivadas — tudo isso acima de ~225
// linhas de JSX com cinco abas.
//
// A divisão aqui é entre O QUE MOSTRAR e COMO DISPOR. Este arquivo responde a
// primeira: lê a store, roda os efeitos, monta o que a tela precisa. O que fica
// no componente é presentação pura — aba ativa, deslocamento do topo grudado,
// preferência de movimento reduzido —, que não tem por que sair de lá.
//
// Nada aqui faz early return: quem decide não renderizar é o componente. Um
// hook que retorna cedo quebraria as Rules of Hooks no render seguinte.

import { useEffect, useMemo, useState } from "react";
import { useCharacterStore } from "../../store/character-store";
import { useDerivedCharacter } from "../../hooks/useDerivedCharacter";
import type { DerivedCharacter } from "../../lib/engine/character";
import type { Character } from "../../types/index";
import type { RollEntry } from "./SkillsRollPanel";
import {
  describeGrants,
  devotionDisplayName,
  humanizeCondition,
  situationalValue,
} from "./sheetFormat";

/**
 * Espelho de vitais: `characters.max_hp` e `max_pm` são cópias persistidas do
 * que o motor calcula, e existem para a sala desenhar as barras de todo mundo
 * sem rodar o motor de cada jogador.
 *
 * Sem este sincronismo, a barra mostrava o valor certo (derived.maxPv)
 * enquanto o clamp de cura usava um maxHp defasado — curar parava antes do
 * topo. As dependências são os NÚMEROS, não o objeto `character`: assim o
 * efeito não re-dispara a cada nova referência da ficha.
 */
function useEspelhoDeVitais(derived: DerivedCharacter | null, readOnly: boolean) {
  const syncMaxPv = useCharacterStore((s) => s.syncMaxPv);
  const syncMaxPm = useCharacterStore((s) => s.syncMaxPm);

  const engineMaxPv = derived?.maxPv ?? 0;
  useEffect(() => {
    if (!readOnly && engineMaxPv > 0) syncMaxPv(engineMaxPv);
  }, [engineMaxPv, readOnly, syncMaxPv]);

  // null sem derivação — e não 0: syncMaxPm reclampa o PM atual, e um 0 de
  // "ainda não derivou" zeraria o PM do jogador.
  const engineMaxPm = derived ? derived.maxPm : null;
  useEffect(() => {
    if (!readOnly && engineMaxPm !== null) syncMaxPm(engineMaxPm);
  }, [engineMaxPm, readOnly, syncMaxPm]);
}

/** Linhas de bônus situacional da ficha ("contra mortos-vivos: +2"). */
function useBonusSituacionais(character: Character | null, derived: DerivedCharacter | null) {
  return useMemo(() => {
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
}

export interface SheetViewModel {
  character: Character | null;
  derived: DerivedCharacter | null;
  updateLevel: (level: number) => void;
  situationalOptions: { when: string; label: string; value: number }[];
  /** Tudo que o personagem pode lançar: as conhecidas mais as de grant. */
  spellsParaRolar: string[];
  knownSpells: string[];
  grantedSpells: string[];
  sheetIsCaster: boolean;
  currentClass: Character["classes"][number]["class"] | undefined;
  deityName: string | null;
  rollHistory: RollEntry[];
  pushRoll: (entry: RollEntry) => void;
}

export function useSheetViewModel(readOnly: boolean): SheetViewModel {
  const character = useCharacterStore((s) => s.character);
  const devotion = useCharacterStore((s) => s.devotion);
  const knownSpells = useCharacterStore((s) => s.knownSpells);
  const updateLevel = useCharacterStore((s) => s.updateLevel);
  const derived = useDerivedCharacter();

  useEspelhoDeVitais(derived, readOnly);

  const situationalOptions = useBonusSituacionais(character, derived);

  const [rollHistory, setRollHistory] = useState<RollEntry[]>([]);
  const pushRoll = (entry: RollEntry) =>
    setRollHistory((history) => [entry, ...history].slice(0, 5));

  const currentClass = character?.classes[0]?.class;
  const sheetIsCaster = currentClass?.isCaster ?? false;
  // Magias vindas de grant (Orar, Truque Mágico, dons de devoção).
  const grantedSpells = derived?.resolved.grantedSpells ?? [];
  const spellsParaRolar = [
    ...new Set([...(sheetIsCaster ? knownSpells : []), ...grantedSpells]),
  ];

  return {
    character,
    derived,
    updateLevel,
    situationalOptions,
    spellsParaRolar,
    knownSpells,
    grantedSpells,
    sheetIsCaster,
    currentClass,
    deityName: devotionDisplayName(devotion?.godId),
    rollHistory,
    pushRoll,
  };
}
