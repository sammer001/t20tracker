"use client";

// Aba "Grimório": magias conhecidas e concedidas, com orçamento e CD.

import { ATTR_ABBR } from "../sheetFormat";
import { HeaderStat, SectionTitle } from "./SheetPrimitives";
import { SPELLS, SCHOOL_COLORS, getSpellBudget, spellSummary, type SpellDef } from "../../../lib/constants/spells";
import { SpellDetailPopover, SpellDetailHint } from "../SpellDetailPopover";
import { type AttrKey } from "../../../types/grants";
import { type DerivedCharacter } from "../../../lib/engine/character";

// ─── Bloco de Magias (ficha final) ────────────────────────────
// Cabeçalho (conhecidas/capacidade · círculo máx · chave/CD) + lista agrupada
// por círculo com as cores de escola. Lê spellsKnown/maxCircle/CD do motor e o
// catálogo SPELLS (populado pelo usuário) — não embute dados de magia.
export function SpellsBlock({
  spellIds,
  grantedSpellIds = [],
  derived,
  primaryClass,
  level,
}: {
  spellIds: string[];
  // Magias vindas de GRANT (Orar do paladino, Truque Mágico do ladino, dons de
  // devoção): não saem do orçamento da classe e antes não apareciam em lugar
  // nenhum — o poder era escolhido e a magia sumia.
  grantedSpellIds?: string[];
  derived: DerivedCharacter | null;
  primaryClass: { name: string; primaryAttribute: AttrKey };
  level: number;
}) {
  const byId = (id: string) => SPELLS.find((s) => s.id === id);
  const known = spellIds.map(byId).filter((s): s is SpellDef => !!s);
  const grantedSet = new Set(grantedSpellIds.filter((id) => !spellIds.includes(id)));
  const granted = [...grantedSet].map(byId).filter((s): s is SpellDef => !!s);
  const todas = [...known, ...granted];

  // Capacidade: spellsKnown do motor (se a classe tem progressão) ou o
  // orçamento inicial da classe como fallback. "atual" = nº de conhecidas.
  const capacity = derived?.spellsKnown ?? getSpellBudget(primaryClass.name);
  const maxCircleVal = derived?.maxCircle ?? 1;
  const isDivine = !!derived?.hasDivineSpellcasting;
  const tradicao: "arcana" | "divina" = isDivine ? "divina" : "arcana";
  // Chave vem do engine (override de fonte/magia já aplicado); fallback antes da derivação.
  const keyAttr: AttrKey = derived
    ? derived.castingKeyAttr[tradicao]
    : (isDivine ? "wis" : primaryClass.primaryAttribute);
  const cd = derived ? derived.castingCd[tradicao] : 10 + Math.floor(level / 2);

  // CD por magia: override por-magia (spellCastingAttr, ex.: Luz@Cha do Suraggel,
  // magia da Tatuagem Mística@Cha) vence; senão a chave da tradição da própria
  // magia ("ambas" usa a tradição do conjurador).
  const spellKeyAttr = (sp: SpellDef): AttrKey => {
    const override = derived?.spellCastingAttr[sp.id];
    if (override) return override;
    const trad = sp.tradition === "ambas" ? tradicao : sp.tradition;
    return derived ? derived.castingKeyAttr[trad] : keyAttr;
  };
  const spellCd = (sp: SpellDef): number =>
    derived ? derived.cd(spellKeyAttr(sp)) : 10 + Math.floor(level / 2);

  // Agrupa por círculo (0 = truques, depois 1..5 ascendente).
  const byCircle = new Map<number, SpellDef[]>();
  for (const sp of todas) {
    const arr = byCircle.get(sp.circle) ?? [];
    arr.push(sp);
    byCircle.set(sp.circle, arr);
  }
  const circles = [...byCircle.keys()].sort((a, b) => a - b);

  return (
    <div className="space-y-3">
      <div className="bg-surface border border-line rounded-lg p-3 flex flex-wrap gap-x-6 gap-y-2">
        <HeaderStat label="Conhecidas" value={`${known.length} / ${capacity}`} />
        {granted.length > 0 && <HeaderStat label="Concedidas" value={`${granted.length}`} />}
        <HeaderStat label="Círculo máx." value={`${maxCircleVal}º`} />
        <HeaderStat label={isDivine ? "Chave · divina" : "Chave"} value={ATTR_ABBR[keyAttr]} />
        <HeaderStat label="CD" value={`${cd}`} />
      </div>

      {/* Aviso de que o detalhe completo existe (texto adapta ao dispositivo). */}
      {todas.length > 0 && <SpellDetailHint className="px-1" />}

      {todas.length === 0 ? (
        <p className="text-[11px] font-sans text-inkSoft px-1">Nenhuma magia conhecida ainda.</p>
      ) : (
        circles.map((circle) => (
          <div key={circle}>
            <h4 className="text-[10px] uppercase tracking-widest text-inkSoft font-sans mb-1.5">
              {circle === 0 ? "Truques" : `${circle}º Círculo`}
            </h4>
            <div className="grid grid-cols-1 gap-2">
              {byCircle.get(circle)!.map((sp) => (
                <SpellCard
                  key={sp.id}
                  spell={sp}
                  cd={spellCd(sp)}
                  keyAttr={spellKeyAttr(sp)}
                  overridden={!!derived?.spellCastingAttr[sp.id]}
                  granted={grantedSet.has(sp.id)}
                />
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  );
}

function SpellCard({
  spell,
  cd,
  keyAttr,
  overridden,
  granted = false,
}: {
  spell: SpellDef;
  cd: number;
  keyAttr: AttrKey;
  overridden: boolean;
  granted?: boolean;
}) {
  const colors = SCHOOL_COLORS[spell.school];
  // Mesmo popover do passo de seleção (DRY): resumida sempre no card, detalhe
  // completo (mecânica + aprimoramentos) sob demanda por hover/ⓘ/teclado.
  // pr-9 reserva o canto superior direito para o gatilho ⓘ.
  return (
    <SpellDetailPopover spell={spell} triggerClassName="top-2 right-2">
      <div className={`rounded-lg border px-3 py-2.5 pr-9 transition-colors ${colors.card}`}>
        <div className="flex items-center gap-2 mb-1 flex-wrap">
          <p className="text-sm font-serif font-semibold text-ink leading-tight">{spell.name}</p>
          <span
            className={`text-[8px] font-sans font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-full border shrink-0 ${colors.badge}`}
          >
            {spell.school}
          </span>
          {granted && (
            <span className="text-[8px] font-sans uppercase tracking-wider px-1.5 py-0.5 rounded-full border border-line text-inkSoft shrink-0">
              concedida
            </span>
          )}
        </div>
        <p className="text-[10px] font-sans text-inkSoft leading-snug line-clamp-2">
          {spellSummary(spell)}
        </p>
        <div className="mt-1.5 flex items-center gap-3 text-[10px] font-sans text-inkSoft">
          <span>{spell.cost} PM</span>
          <span>{spell.circle === 0 ? "truque" : `${spell.circle}º círc.`}</span>
          {/* CD por magia; mostra a chave quando ela difere da tradição (override). */}
          <span className="tabular-nums">
            CD {cd}{overridden ? ` · ${ATTR_ABBR[keyAttr]}` : ""}
          </span>
        </div>
      </div>
    </SpellDetailPopover>
  );
}

// ─── Coluna de magias da Visão geral (PC) ─────────────────────
// Versão de consulta rápida do grimório: só nome, custo e escola, agrupado por
// círculo. O detalhe completo continua no mesmo popover, e a aba Grimório
// segue com resumo, CD por magia e orçamento.
export function SpellsAside({
  spellIds,
  grantedSpellIds,
  derived,
  onOpenGrimoire,
}: {
  spellIds: string[];
  grantedSpellIds: string[];
  derived: DerivedCharacter;
  onOpenGrimoire: () => void;
}) {
  const byId = (id: string) => SPELLS.find((s) => s.id === id);
  const grantedSet = new Set(grantedSpellIds.filter((id) => !spellIds.includes(id)));
  const todas = [...spellIds, ...grantedSet].map(byId).filter((s): s is SpellDef => !!s);
  if (todas.length === 0) return null;

  const tradicao: "arcana" | "divina" = derived.hasDivineSpellcasting ? "divina" : "arcana";
  const circles = [...new Set(todas.map((s) => s.circle))].sort((a, b) => a - b);

  return (
    <div>
      {/* min-h-11 = mesma altura do cabeçalho "Atributos" (que leva o botão
          "Editar atributos"), pra os dois títulos ficarem na mesma linha. */}
      <div className="flex min-h-11 items-center justify-between gap-3 border-b border-line pb-1 mb-2">
        <h2 className="text-xs uppercase tracking-widest text-inkSoft font-sans font-semibold">
          Magias aprendidas
        </h2>
        <span className="text-[10px] font-sans text-inkSoft tabular-nums">
          CD {derived.castingCd[tradicao]}
        </span>
      </div>
      <div className="space-y-3">
        {circles.map((circle) => (
          <div key={circle}>
            <h4 className="text-[10px] uppercase tracking-widest text-inkSoft font-sans mb-1">
              {circle === 0 ? "Truques" : `${circle}º Círculo`}
            </h4>
            <ul className="space-y-1">
              {todas.filter((s) => s.circle === circle).map((sp) => (
                <li key={sp.id}>
                  <SpellDetailPopover spell={sp} triggerClassName="top-1/2 -translate-y-1/2 right-1.5">
                    <div
                      className={`flex items-center gap-2 rounded-md border px-2.5 py-1.5 pr-8 transition-colors ${SCHOOL_COLORS[sp.school].card}`}
                    >
                      <span className="flex-1 min-w-0 truncate text-sm font-serif font-semibold text-ink">
                        {sp.name}
                      </span>
                      {grantedSet.has(sp.id) && (
                        <span className="text-[8px] font-sans uppercase tracking-wider text-inkSoft shrink-0">
                          concedida
                        </span>
                      )}
                      <span className="text-[10px] font-sans text-inkSoft tabular-nums shrink-0">
                        {sp.cost} PM
                      </span>
                    </div>
                  </SpellDetailPopover>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={onOpenGrimoire}
        className="mt-3 text-[11px] font-sans font-semibold text-brand hover:text-brandDark"
      >
        Abrir grimório completo →
      </button>
    </div>
  );
}

export function GrimoireTab({
  derived,
  currentClass,
  sheetIsCaster,
  knownSpells,
  grantedSpells,
  level,
}: {
  derived: DerivedCharacter;
  currentClass: { name: string; primaryAttribute: AttrKey } | undefined;
  sheetIsCaster: boolean;
  knownSpells: string[];
  grantedSpells: string[];
  level: number;
}) {
  return (
    <div>
      <SectionTitle>Magias</SectionTitle>
      {/* Uma classe que não conjura (Paladino) ainda pode ter magia
          vinda de poder ou de devoção — nesse caso o bloco aparece
          do mesmo jeito, só sem orçamento de classe. */}
      {(sheetIsCaster || grantedSpells.length > 0) && currentClass ? (
        <SpellsBlock
          spellIds={sheetIsCaster ? knownSpells : []}
          grantedSpellIds={grantedSpells}
          derived={derived}
          primaryClass={currentClass}
          level={level}
        />
      ) : (
        <p className="text-[11px] font-sans text-inkSoft px-1">
          Esta classe não conjura magias.
        </p>
      )}
    </div>
  );
}
