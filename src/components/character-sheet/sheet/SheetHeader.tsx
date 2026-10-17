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
    <div className="flex items-center gap-2 rounded-xl border border-line bg-surface px-3 py-2 font-sans">
      <button
        type="button"
        onClick={onLevelDown}
        disabled={!onLevelDown}
        aria-label="Descer de nível"
        className="flex h-7 w-7 items-center justify-center rounded-full border border-line text-inkSoft transition-colors hover:border-inkSoft hover:text-ink disabled:cursor-not-allowed disabled:opacity-30"
      >
        −
      </button>
      <div className="text-center px-1">
        <div className="font-serif text-3xl font-bold leading-none text-brand">{level}</div>
        <div className="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-inkSoft">Nível</div>
        <div
          className="mt-1 hidden text-[11px] text-ink sm:block"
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
        className="flex h-7 w-7 items-center justify-center rounded-full border border-line text-inkSoft transition-colors hover:border-inkSoft hover:text-ink disabled:cursor-not-allowed disabled:opacity-30"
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
    <header className="border-b border-line bg-surface px-4 py-5">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">
            Ficha de herói
          </p>
          <h1 className="mt-1 truncate text-3xl font-bold tracking-wide text-ink md:text-4xl">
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
        <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-end sm:gap-4">
          {/* Escolhas pendentes moram AQUI, não num segundo flutuante: o
              dock de rolagem já ocupa um canto, e dois botões flutuantes
              disputando as bordas era a maior fonte de poluição da tela. */}
          <div className="flex items-center gap-2 sm:gap-4">
            {!readOnly && <PendingChoicesDrawer variant="header" />}
            {!readOnly && <SaveCharacterButton />}
          </div>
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
