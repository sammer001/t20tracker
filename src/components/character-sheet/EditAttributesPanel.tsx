"use client";

import { useState } from "react";
import { useCharacterStore } from "../../store/character-store";
import { persistBaseAttributes } from "../../lib/character/persistChoices";
import { derivarDoEstadoAtual } from "../../lib/character/derivarDaStore";
import { clampPv } from "../../lib/engine/morte";
import { AttributeGenerator } from "./AttributeGenerator";
import type { AttributeKey } from "../../types/index";

// Reabre a tela de Atributos por cima da ficha já salva, começando no modo
// MANUAL — que é o caso de quem chega aqui: a ficha já existe e os números
// vieram de fora (ou saíram errados na criação). Comprar/rolar de novo
// continua a um clique, no mesmo seletor de sempre.
//
// Snapshot + restore no cancelar, mesma disciplina do EditTrainedSkillsPanel:
// o painel escreve direto na store viva (é assim que o preview de PV/PM
// funciona enquanto se digita), então sair sem salvar tem que devolver os
// valores anteriores.

type BaseScores = Record<AttributeKey, number>;

function snapshotScores(): BaseScores | null {
  const c = useCharacterStore.getState().character;
  if (!c) return null;
  return {
    str: c.baseStr, dex: c.baseDex, con: c.baseCon,
    int: c.baseInt, wis: c.baseWis, cha: c.baseCha,
  };
}

export function EditAttributesButton() {
  const [open, setOpen] = useState(false);
  const character = useCharacterStore((s) => s.character);
  const isPersisted = useCharacterStore((s) => s.isPersisted);
  const updateAttr = useCharacterStore((s) => s.updateBaseAttribute);

  const [snapshot, setSnapshot] = useState<BaseScores | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function startEditing() {
    setSnapshot(snapshotScores());
    setError(null);
    setOpen(true);
  }

  function cancel() {
    if (snapshot) {
      (Object.keys(snapshot) as AttributeKey[]).forEach((k) => updateAttr(k, snapshot[k]));
    }
    setOpen(false);
  }

  async function save() {
    const atual = snapshotScores();
    if (!atual) return;
    // Ficha ainda não salva (fim do wizard): a store já tem os valores novos e
    // quem grava é o botão Salvar — não há o que fazer aqui.
    if (!isPersisted || !character?.id) {
      setOpen(false);
      return;
    }
    setSaving(true);
    setError(null);
    // Derivação FRESCA: os espelhos de PV/PM têm que refletir o atributo que
    // acabou de mudar, não o do render anterior.
    const derived = derivarDoEstadoAtual();
    const maxHp = derived?.maxPv;
    const { ok } = await persistBaseAttributes(character.id, {
      baseStr: atual.str, baseDex: atual.dex, baseCon: atual.con,
      baseInt: atual.int, baseWis: atual.wis, baseCha: atual.cha,
      // Baixar Constituição pode deixar o PV atual acima do novo teto — o
      // mesmo clamp que a store aplica em syncMaxPv vale para o que vai ao
      // banco, senão a sala mostraria 30/24.
      ...(maxHp !== undefined
        ? { maxHp, currentHp: clampPv(character.currentHp, maxHp) }
        : {}),
      ...(derived ? { maxPm: derived.maxPm } : {}),
    });
    setSaving(false);
    if (!ok) {
      setError("Não foi possível salvar os atributos.");
      return;
    }
    setOpen(false);
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={startEditing}
        className="inline-flex min-h-11 items-center px-1 text-[11px] font-sans font-semibold text-brand hover:text-brandDark underline underline-offset-2"
      >
        Editar atributos
      </button>
    );
  }

  return (
    // z acima do FAB de escolhas pendentes (z-50) da ficha embaixo: sendo
    // irmão dele no mesmo nível, o FAB flutuava POR CIMA deste painel e ainda
    // aceitava toque — dava pra abrir o drawer de escolhas em cima da edição.
    <div className="fixed inset-0 z-[60] bg-canvas overflow-y-auto">
      {/* Barra de saída no FLUXO (sticky), não flutuando: como botão fixo ela
          cobria o seletor de modo no mobile, onde a tela é estreita e o
          conteúdo passa por baixo. O "Voltar" do wizard só aparece no mobile
          (lá o trilho de etapas cobre o desktop), então sem esta barra o
          desktop ficava sem saída sem salvar. */}
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-canvas/95 backdrop-blur px-4 py-2">
        <span className="text-[11px] uppercase tracking-widest font-sans text-inkSoft">
          Editando atributos
        </span>
        <button
          type="button"
          onClick={cancel}
          className="min-h-11 rounded-lg border border-line bg-surface px-4 text-xs font-sans font-semibold text-inkSoft hover:text-ink hover:border-ink transition-colors"
        >
          Cancelar
        </button>
      </div>
      <AttributeGenerator
        onConfirm={save}
        onBack={cancel}
        backLabel="Cancelar"
        initialMode="manual"
        eyebrow="Ficha · Atributos"
        heading="Editar Atributos"
        confirmLabel="Salvar atributos →"
      />
      {saving && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-surface border border-line rounded-lg px-4 py-2 text-sm font-sans text-inkSoft shadow-lg">
          Salvando…
        </div>
      )}
      {error && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-surface border border-alert1 rounded-lg px-4 py-2 text-sm font-sans text-alert1 shadow-lg">
          {error}
        </div>
      )}
    </div>
  );
}
