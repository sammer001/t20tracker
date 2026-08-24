"use client";

// ============================================================
// SpellDetailPopover — detalhe COMPLETO da magia, reutilizável
// ============================================================
// UM único componente de detalhe usado em DOIS contextos (DRY — não construir
// dois sistemas de hover):
//   • passo de Seleção de Magias  → hover (desktop) + botão ⓘ (toque/teclado),
//     sem colidir com o toque que SELECIONA a magia (o ⓘ é irmão do botão de
//     seleção, não filho — clique no ⓘ nunca seleciona).
//   • grimório da Ficha Final     → mesmo popover, só muda o gatilho/contexto.
//
// Renderiza o que EXISTIR no catálogo (campos opcionais do SpellDef):
// descrição completa + bloco mecânico ("components" do T20 = círculo, escola,
// tipo, execução, alcance, alvo/área, duração, resistência, custo de PM) +
// aprimoramentos (custo de PM, repetível, pré-requisito), com a cor da escola
// no cabeçalho. Acessível por teclado (foco abre, Esc fecha) e respeita
// prefers-reduced-motion.

import {
  SCHOOL_COLORS,
  spellFull,
  type SpellDef,
} from "../../lib/constants/spells";
import { DetailPopover, useHoverCapable } from "./DetailPopover";

// Glifo ⓘ consistente (usado no aviso; o botão-gatilho desenha o próprio círculo).
function InfoGlyph({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={`inline-flex items-center justify-center rounded-full border border-current font-bold leading-none ${
        className ?? "w-3.5 h-3.5 text-[9px]"
      }`}
    >
      i
    </span>
  );
}

// ─── Aviso curto reutilizável ("passe o mouse / toque no ⓘ") ──
export function SpellDetailHint({ className }: { className?: string }) {
  const canHover = useHoverCapable();
  return (
    <p
      className={`text-[10px] font-sans text-inkSoft leading-snug flex items-center gap-1.5 ${
        className ?? ""
      }`}
    >
      <InfoGlyph className="w-3.5 h-3.5 text-[8px] text-pmInk shrink-0" />
      {canHover
        ? "Passe o mouse sobre a magia ou toque em ⓘ para ver a descrição completa e os aprimoramentos."
        : "Toque em ⓘ para ver a descrição completa e os aprimoramentos."}
    </p>
  );
}

// ─── Linha do bloco mecânico (dt/dd) ──────────────────────────
function MechRow({
  label,
  accent,
  children,
}: {
  label: string;
  accent?: boolean;
  children: React.ReactNode;
}) {
  return (
    <>
      <dt className="text-[9px] uppercase tracking-wider text-inkSoft font-sans pt-px">
        {label}
      </dt>
      <dd
        className={`text-[11px] font-sans leading-snug ${
          accent ? "text-pmInk font-bold tabular-nums" : "text-ink"
        }`}
      >
        {children}
      </dd>
    </>
  );
}

function Tag({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-[8px] font-sans uppercase tracking-wider text-inkSoft bg-surface2 border border-line rounded px-1 py-0.5 leading-none">
      {children}
    </span>
  );
}

// ─── Conteúdo puro do detalhe (sem gatilho/posicionamento) ────
// Exportado para permitir reúso fora do popover, se necessário.
export function SpellDetailContent({ spell }: { spell: SpellDef }) {
  const colors = SCHOOL_COLORS[spell.school];
  const full = spellFull(spell);
  const enhancements = spell.enhancements ?? [];
  const components = spell.components ?? [];
  const typeLabel = spell.type
    ? spell.type.charAt(0).toUpperCase() + spell.type.slice(1)
    : null;

  return (
    <div className="text-left">
      {/* Cabeçalho na cor da escola */}
      <div className={`flex items-center justify-between gap-2 px-3 py-2 border-b ${colors.badge}`}>
        <span className="text-sm font-serif font-bold leading-tight">{spell.name}</span>
        <span className="text-[9px] font-sans font-semibold uppercase tracking-wider shrink-0">
          {spell.school}
        </span>
      </div>

      <div className="px-3 py-2.5 space-y-2.5">
        {/* Bloco mecânico — só rende o que existir */}
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 items-baseline">
          <MechRow label="Círculo">{spell.circle === 0 ? "Truque" : `${spell.circle}º`}</MechRow>
          <MechRow label="Escola">{spell.school}</MechRow>
          {typeLabel && <MechRow label="Tipo">{typeLabel}</MechRow>}
          <MechRow label="Execução">{spell.execution}</MechRow>
          {spell.range && <MechRow label="Alcance">{spell.range}</MechRow>}
          {spell.target && <MechRow label="Alvo">{spell.target}</MechRow>}
          {spell.area && <MechRow label="Área">{spell.area}</MechRow>}
          {spell.duration && <MechRow label="Duração">{spell.duration}</MechRow>}
          {spell.save && (
            <MechRow label="Resistência">{`${spell.save.skill} — ${spell.save.effect}`}</MechRow>
          )}
          <MechRow label="Custo" accent>
            {spell.cost} PM
          </MechRow>
        </dl>

        {/* Descrição completa */}
        {full && (
          <div className="pt-2 border-t border-line/60">
            <p className="text-[11px] font-sans text-ink leading-relaxed whitespace-pre-line">
              {full}
            </p>
          </div>
        )}

        {/* Componentes materiais/foco (T20 não usa V/S/M; rende se existir) */}
        {components.length > 0 && (
          <div className="pt-2 border-t border-line/60">
            <p className="text-[9px] uppercase tracking-widest text-inkSoft font-sans font-semibold mb-1">
              Componentes
            </p>
            <ul className="space-y-1">
              {components.map((c, i) => {
                const meta = [
                  c.quantidade ? `×${c.quantidade}` : null,
                  c.consumido ? "consumido" : null,
                ].filter(Boolean);
                return (
                  <li key={i} className="text-[10px] font-sans text-inkSoft leading-snug">
                    <span className="font-semibold text-ink capitalize">{c.tipo}</span>
                    {c.descricao ? ` — ${c.descricao}` : ""}
                    {meta.length > 0 && <span> ({meta.join(", ")})</span>}
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {/* Aprimoramentos */}
        {enhancements.length > 0 && (
          <div className="pt-2 border-t border-line/60">
            <p className="text-[9px] uppercase tracking-widest text-pmInk font-sans font-semibold mb-1.5">
              Aprimoramentos
            </p>
            <ul className="space-y-1.5">
              {enhancements.map((a, i) => (
                <li key={i} className="flex gap-2">
                  <span className="shrink-0 text-[10px] font-sans font-bold text-pmInk bg-pm/15 border border-pmInk/30 rounded px-1.5 py-0.5 tabular-nums leading-none self-start mt-px">
                    +{a.custoPm} PM
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-sans text-ink leading-snug">{a.descricao}</p>
                    {(a.repetivel || a.prereq) && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {a.repetivel && <Tag>repetível</Tag>}
                        {a.prereq && <Tag>req · {a.prereq}</Tag>}
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Popover com gatilho ⓘ + hover + a11y (wrapper fino do genérico) ──
export function SpellDetailPopover({
  spell,
  children,
  className,
  triggerClassName,
  panelClassName,
}: {
  spell: SpellDef;
  children: React.ReactNode;
  className?: string;
  /** Posição do ⓘ (cada card tem um espaço livre diferente). */
  triggerClassName?: string;
  /** Override de ancoragem/largura do painel, se necessário. */
  panelClassName?: string;
}) {
  return (
    <DetailPopover
      ariaLabel={`Ver detalhes da magia ${spell.name}`}
      panel={<SpellDetailContent spell={spell} />}
      className={className}
      triggerClassName={triggerClassName}
      panelClassName={panelClassName}
    >
      {children}
    </DetailPopover>
  );
}
