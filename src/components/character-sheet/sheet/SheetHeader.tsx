"use client";

// Cabeçalho da ficha: nome, selos de raça/classe/divindade e o seletor de nível.

import React from "react";
import type { Character } from "../../../types/index";
import { PendingChoicesDrawer } from "../PendingChoicesDrawer";
import { SaveCharacterButton } from "../SaveCharacterButton";
import { trainingBonus } from "../../../lib/engine/grants";

// ─── Utilitários de layout ────────────────────────────────

export function HeaderBadge({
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
export function LevelBadge({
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

export function SheetHeader({
  character,
  deityName,
  readOnly,
  onLevelChange,
}: {
  character: Character;
  deityName: string | null;
  readOnly: boolean;
  onLevelChange: (level: number) => void;
}) {
  return (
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
            onLevelDown={!readOnly && character.level > 1 ? () => onLevelChange(character.level - 1) : undefined}
            onLevelUp={!readOnly && character.level < 20 ? () => onLevelChange(character.level + 1) : undefined}
          />
        </div>
      </div>
    </header>
  );
}
