"use client";

// ============================================================
// SkillDetailPopover — detalhe COMPLETO da perícia, mesmo padrão do grimório
// ============================================================
// Espelha SpellDetailPopover.tsx (ver aquele arquivo para o raciocínio de
// hover/toque/a11y — reutilizado aqui via useHoverCapable, não duplicado).

import { ATTR_FULL, skillFull, type SkillDef } from "../../lib/constants/skills";
import { DetailPopover } from "./DetailPopover";

function MechRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <dt className="text-[9px] uppercase tracking-wider text-inkSoft font-sans pt-px">
        {label}
      </dt>
      <dd className="text-[11px] font-sans leading-snug text-ink">{children}</dd>
    </>
  );
}

// ─── Conteúdo puro do detalhe (sem gatilho/posicionamento) ────
export function SkillDetailContent({ skill }: { skill: SkillDef }) {
  const full = skillFull(skill);

  return (
    <div className="text-left">
      <div className="flex items-center justify-between gap-2 px-3 py-2 border-b bg-surface2 border-line">
        <span className="text-sm font-serif font-bold leading-tight">{skill.name}</span>
        <span className="text-[9px] font-sans font-semibold uppercase tracking-wider shrink-0 text-inkSoft">
          {ATTR_FULL[skill.attr]}
        </span>
      </div>

      <div className="px-3 py-2.5 space-y-2.5">
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 items-baseline">
          <MechRow label="Atributo">{ATTR_FULL[skill.attr]}</MechRow>
          <MechRow label="Treinamento">
            {skill.untrained ? "Livre (usável sem treinamento)" : "Exige treinamento"}
          </MechRow>
        </dl>

        {full && (
          <div className="pt-2 border-t border-line/60">
            <p className="text-[11px] font-sans text-ink leading-relaxed whitespace-pre-line">
              {full}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Popover com gatilho ⓘ + hover + a11y (wrapper fino do genérico) ──
export function SkillDetailPopover({
  skill,
  children,
  className,
  triggerClassName,
  panelClassName,
}: {
  skill: SkillDef;
  children: React.ReactNode;
  className?: string;
  triggerClassName?: string;
  panelClassName?: string;
}) {
  return (
    <DetailPopover
      ariaLabel={`Ver detalhes da perícia ${skill.name}`}
      panel={<SkillDetailContent skill={skill} />}
      className={className}
      triggerClassName={triggerClassName}
      panelClassName={panelClassName}
    >
      {children}
    </DetailPopover>
  );
}
