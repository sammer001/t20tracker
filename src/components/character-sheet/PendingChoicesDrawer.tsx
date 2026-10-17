"use client";

import { useCallback, useMemo, useState } from "react";
import { useCharacterStore, useAllTrainedSkills } from "../../store/character-store";
import { useDerivedCharacter } from "../../hooks/useDerivedCharacter";
import { CREATION_ITEMS } from "../../lib/constants/items";
import { ALL_POWERS, POWER_BY_ID } from "../../lib/data/powers";
import { SKILL_BY_NAME } from "../../lib/constants/skills";
import { classSlug } from "../../lib/constants/classAbilities";
import { SPELLS } from "../../lib/constants/spells";
import type { QueryCatalogs } from "../../lib/engine/queryResolver";
import { shouldPickerHandle } from "../../lib/engine/claimedChoices";
import { buildPickerOptions, OPTION_GROUP_LABEL, type OptionGroup, type OptionVM } from "../../lib/ui/pickerOptions";
import {
  validatePrerequisites,
  describePrerequisites,
  unmetPrerequisites,
  type ValidatorContext,
} from "../../lib/utils/prerequisites";
import { matchesQuery } from "../../lib/ui/choiceSearch";
import { persistResolvedChoices, MENSAGEM_DE_FALHA } from "../../lib/character/persistChoices";
import { SelectionDrawer } from "../ui/SelectionDrawer";
import { OptionCard } from "../ui/OptionCard";
import type { Grant } from "../../types/grants";

// Ordem fixa de exibição dos filtros de categoria (só aparecem os que têm
// pelo menos 1 opção no choice atual — ver `groupCounts` abaixo). Uma badge
// por categoria de poder (ver OptionGroup): clicar "Combate" tem que mostrar
// poderes de combate, e só eles.
const GROUP_ORDER: OptionGroup[] = [
  "classe",
  "combate",
  "destino",
  "magia",
  "raca",
  "grupo",
  "concedido",
  "tormenta",
  "pericia",
  "item",
];

// `spells` faltava aqui: buildPickerOptions re-resolve a query do choice
// contra ESTE catálogo, então toda query de magia resolvia vazio — a lista só
// não ficava em branco porque `choice.options`, resolvido no motor com o
// catálogo real, entra na união. O card, porém, saía sem nome (sem SpellDef
// para consultar). `maxCircle` é por personagem, então entra abaixo.
const CATALOGS: QueryCatalogs = {
  items: CREATION_ITEMS as never,
  powers: ALL_POWERS,
  skills: SKILL_BY_NAME,
  spells: SPELLS,
};

// Segunda barreira: o `disabled` do OptionCard é a primeira (bloqueia o
// clique), mas `toggle` não deve confiar só nela — qualquer chamador futuro
// que invoque toggle(id) fora daquele botão precisa do mesmo guard. Uma
// opção só é alternável se `available` (pode entrar) ou `selected` (pode
// sair) — nunca lockedLimit/alreadyOwned/lockedPrereq.
export function canToggleOption(vm: OptionVM | undefined): boolean {
  return vm?.state === "available" || vm?.state === "selected";
}

// Filtro da lista: badge (categoria) + busca por nome. ESTRITO — vale para
// todo card, inclusive os já selecionados. O passe-livre que existia aqui
// (`state === "selected" ||`) furava o filtro: depois de escolher um poder de
// classe, clicar na badge "Tormenta" continuava mostrando ele. A seleção não
// se perde por sumir da tela (mora em `selectedIds`); "Todos" traz tudo de
// volta.
export function filterVisibleOptions(
  vms: OptionVM[],
  activeGroup: OptionGroup | null,
  query: string
): OptionVM[] {
  return vms.filter(
    (v) => (activeGroup == null || v.group === activeGroup) && matchesQuery(v.title, query)
  );
}

export function PendingChoicesDrawer({
  // "fab"    → botão flutuante no canto (comportamento histórico).
  // "header" → selo inline, para quem já tem um flutuante na tela e não quer
  //            dois disputando as bordas. O drawer em si é o mesmo.
  variant = "fab",
}: { variant?: "fab" | "header" } = {}) {
  const derived = useDerivedCharacter();
  const resolveChoice = useCharacterStore((s) => s.resolveChoice);
  const clearResolvedChoice = useCharacterStore((s) => s.clearResolvedChoice);
  const characterId = useCharacterStore((s) => s.character?.id);
  const isPersisted = useCharacterStore((s) => s.isPersisted);
  const level = useCharacterStore((s) => s.character?.level);
  const deity = useCharacterStore((s) => s.devotion?.godId);
  const raceName = useCharacterStore((s) => s.character?.race?.name);
  const knownSpells = useCharacterStore((s) => s.knownSpells);
  const allTrained = useAllTrainedSkills();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeGroup, setActiveGroup] = useState<OptionGroup | null>(null); // null = Todos
  const [salvando, setSalvando] = useState(false);
  const [erroAoSalvar, setErroAoSalvar] = useState<string | null>(null);

  const pending = useMemo(
    () => (derived?.pendingChoices ?? []).filter(shouldPickerHandle),
    [derived]
  );

  const current = pending[0] ?? null;

  // Validador de pré-requisitos para pools de PODER (level-up, origem…). null
  // enquanto não há personagem derivado → picker cai no comportamento antigo
  // (perícia/item nunca são validados; só grants { type:"ability" }).
  const validatorCtx = useMemo<ValidatorContext | null>(() => {
    if (!derived || level == null) return null;
    return {
      level,
      finalAttributes: derived.finalAttributes,
      trainedSkills: allTrained,
      acquiredPowerIds: [...derived.resolved.abilities],
      proficiencies: [...derived.resolved.proficiencies],
      hasSpellcasting: derived.maxCircle > 0,
      deity,
      maxCircle: derived.maxCircle,
      // Poderes de RAÇA (Heróis de Arton) exigem pertencer a uma raça.
      raceSlug: raceName ? classSlug(raceName) : undefined,
      // Magias da classe + as concedidas por poder/devoção (Contramágica
      // Aprimorada exige conhecer Dissipar Magia).
      knownSpells: [...new Set([...knownSpells, ...derived.resolved.grantedSpells])],
    };
  }, [derived, level, deity, allTrained, raceName, knownSpells]);

  const validatePower = useCallback(
    (powerId: string) => (validatorCtx ? validatePrerequisites(powerId, validatorCtx) : true),
    [validatorCtx]
  );

  // Texto dos requisitos: `all` sempre visível no card, `unmet` no motivo do
  // travamento. Sem personagem derivado, só a lista estática do catálogo.
  const prereqsOf = useCallback(
    (powerId: string) => ({
      all: describePrerequisites(powerId),
      unmet: validatorCtx ? unmetPrerequisites(powerId, validatorCtx) : [],
    }),
    [validatorCtx]
  );

  // Poder de escolha ÚNICA já adquirido → não pode ser repicado. Repetíveis
  // (Power.repeatable) nunca contam como "já adquirido".
  const ownedSet = useMemo(
    () => new Set(validatorCtx?.acquiredPowerIds ?? []),
    [validatorCtx]
  );
  const isOwned = useCallback(
    (powerId: string) => ownedSet.has(powerId) && !POWER_BY_ID[powerId]?.repeatable,
    [ownedSet]
  );

  // Hooks before early return — guarded by current nullcheck
  // O teto de círculo é do PERSONAGEM, não do módulo: sem ele, uma query
  // `upToMaxCircle` cai no 1º círculo (falha fechada do queryResolver) e a
  // re-resolução ofereceria menos magias do que o motor já resolveu.
  const catalogs = useMemo<QueryCatalogs>(
    () => ({ ...CATALOGS, maxCircle: derived?.maxCircle ?? 1 }),
    [derived?.maxCircle]
  );

  const allVms = useMemo(
    () =>
      current
        ? buildPickerOptions(current, catalogs, selectedIds, validatePower, isOwned, prereqsOf)
        : [],
    [current, catalogs, selectedIds, validatePower, isOwned, prereqsOf]
  );

  // Categorias presentes NESTE choice (só mostra pill p/ grupo com opção).
  const groupCounts = useMemo(() => {
    const counts = new Map<OptionGroup, number>();
    for (const v of allVms) {
      if (!v.group) continue;
      counts.set(v.group, (counts.get(v.group) ?? 0) + 1);
    }
    return counts;
  }, [allVms]);
  const availableGroups = GROUP_ORDER.filter((g) => groupCounts.has(g));

  const vms = useMemo(
    () => filterVisibleOptions(allVms, activeGroup, query),
    [allVms, query, activeGroup]
  );

  if (!current) return null;

  const complete = selectedIds.length === current.pick;

  function handleClose() {
    setQuery("");
    setActiveGroup(null);
    setSelectedIds([]);
    setErroAoSalvar(null);
    setOpen(false);
  }

  function toggle(id: string) {
    const vm = allVms.find((v) => v.id === id);
    if (!canToggleOption(vm)) {
      console.warn(
        `[PendingChoicesDrawer] toggle rejeitado: id="${id}" state="${vm?.state ?? "not-found"}"`
      );
      return;
    }
    setSelectedIds((cur) => {
      if (cur.includes(id)) return cur.filter((x) => x !== id);
      if (cur.length >= current!.pick) return cur;
      return [...cur, id];
    });
  }

  async function confirm() {
    const choiceId = current!.choiceId;
    const grants: Grant[] = selectedIds
      .map((id) => allVms.find((v) => v.id === id)?.grant)
      .filter((g): g is Grant => !!g);
    resolveChoice(choiceId, grants);

    // Ficha já salva: grava a escolha AGORA. Sem isto, o poder escolhido no
    // level-up vivia só na store e sumia no próximo carregamento (e a escolha
    // voltava a aparecer como pendente).
    //
    // E é preciso ESPERAR. Isto era um `void`, com o resultado descartado: o
    // drawer fechava anunciando sucesso, o PATCH falhava em silêncio e o poder
    // sumia no próximo carregamento — exatamente o bug que o parágrafo acima
    // diz ter consertado. Falhou, desfaz na store e mantém o drawer aberto com
    // a seleção intacta, para a pessoa tentar de novo sem refazer a escolha.
    if (isPersisted && characterId) {
      setSalvando(true);
      setErroAoSalvar(null);
      const r = await persistResolvedChoices(
        characterId,
        useCharacterStore.getState().resolvedChoices
      );
      setSalvando(false);
      if (!r.ok) {
        clearResolvedChoice(choiceId);
        setErroAoSalvar(MENSAGEM_DE_FALHA[r.motivo]);
        return;
      }
    }

    setSelectedIds([]);
    setQuery("");
    setActiveGroup(null);
    setErroAoSalvar(null);
    setOpen(false);
  }

  const queueSuffix = pending.length > 1 ? ` (1 de ${pending.length})` : "";
  // `label` só existe em choice vindo de grant `itemChoice` ("Uma arma marcial
  // ou exótica") — bem mais claro que o genérico "Escolha 1 opção".
  const title = `${current.label ?? `Escolha ${current.pick === 1 ? "1 opção" : `${current.pick} opções`}`}${queueSuffix}`;

  return (
    <>
      {/* Gatilho com ping indicator de urgência. Flutuante ou inline — o
          `relative` do wrapper é o que ancora o ping nos dois casos. */}
      <div
        className={
          variant === "header"
            ? "relative inline-flex shrink-0"
            : "fixed bottom-4 right-4 z-50"
        }
      >
        <span className="absolute -top-1 -right-1 flex h-3 w-3 z-10">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand opacity-50" />
          <span className="relative inline-flex rounded-full h-3 w-3 bg-brand" />
        </span>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={`${pending.length} escolha${pending.length !== 1 ? "s" : ""} pendente${pending.length !== 1 ? "s" : ""}`}
          className={`flex items-center gap-2 rounded-full border border-brand bg-surface/95 font-sans font-semibold text-brand transition-colors hover:bg-brand/5 ${
            variant === "header"
              ? "px-4 py-2.5 text-sm"
              : "backdrop-blur px-4 py-2.5 text-sm shadow-lg"
          }`}
        >
          <span aria-hidden>◈</span>
          {/* No cabeçalho e no celular vira só o número: por extenso, o selo
              somava ~185px e empurrava o badge de nível para uma terceira
              linha do cabeçalho. O texto completo fica no aria-label. */}
          <span className={variant === "header" ? "sm:hidden" : "hidden"}>{pending.length}</span>
          <span className={variant === "header" ? "hidden sm:inline" : ""}>
            {pending.length} escolha{pending.length !== 1 ? "s" : ""} pendente{pending.length !== 1 ? "s" : ""}
          </span>
        </button>
      </div>

      <SelectionDrawer
        open={open}
        onClose={handleClose}
        title={title}
        footer={
          <>
            {/* A escolha já foi desfeita na store quando isto aparece: sem a
                mensagem, a pessoa via o drawer continuar aberto sem saber
                por quê. */}
            {erroAoSalvar && (
              <p role="alert" className="mb-2 text-center text-xs font-sans text-alert2">
                {erroAoSalvar}
              </p>
            )}
            <button
              type="button"
              onClick={confirm}
              disabled={!complete || salvando}
              className="w-full py-2.5 bg-brand text-insetInk font-bold rounded-xl font-serif text-sm tracking-wide transition-all disabled:opacity-35 disabled:cursor-not-allowed hover:bg-brandDark"
            >
              {salvando ? "Salvando…" : complete ? "Confirmar" : `Faltam ${current.pick - selectedIds.length}`}
            </button>
          </>
        }
      >
        {/* Step dots — fila de choices pendentes */}
        {pending.length > 1 && (
          <div className="flex items-center justify-center gap-1.5 mb-4">
            {pending.map((_, i) => (
              <span
                key={i}
                className={`rounded-full transition-all duration-300 ${
                  i === 0 ? "w-4 h-1.5 bg-brand" : "w-1.5 h-1.5 bg-line"
                }`}
              />
            ))}
          </div>
        )}

        {/* Search com glyph prefix */}
        <div className="relative mb-3">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-inkSoft text-xs pointer-events-none select-none">
            ⌕
          </span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="buscar por nome…"
            aria-label="buscar opção"
            className="w-full bg-surface border border-line text-ink placeholder-inkSoft rounded-lg pl-7 pr-3 py-2 text-sm font-sans focus:border-brand focus:outline-none"
          />
        </div>

        {/* Filtro por categoria — só aparece se o choice tiver mais de um grupo */}
        {availableGroups.length > 1 && (
          <div className="flex flex-wrap gap-1.5 mb-3" role="group" aria-label="Filtrar por categoria">
            <button
              type="button"
              onClick={() => setActiveGroup(null)}
              aria-pressed={activeGroup == null}
              className={`text-[10px] font-sans font-semibold uppercase tracking-wide px-2.5 py-1 rounded-full border transition-colors ${
                activeGroup == null
                  ? "bg-brand text-insetInk border-brand"
                  : "bg-surface text-inkSoft border-line hover:border-brand hover:text-brand"
              }`}
            >
              Todos ({allVms.length})
            </button>
            {availableGroups.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setActiveGroup((cur) => (cur === g ? null : g))}
                aria-pressed={activeGroup === g}
                className={`text-[10px] font-sans font-semibold uppercase tracking-wide px-2.5 py-1 rounded-full border transition-colors ${
                  activeGroup === g
                    ? "bg-brand text-insetInk border-brand"
                    : "bg-surface text-inkSoft border-line hover:border-brand hover:text-brand"
                }`}
              >
                {OPTION_GROUP_LABEL[g]} ({groupCounts.get(g)})
              </button>
            ))}
          </div>
        )}

        <div className="space-y-2">
          {vms.map((vm) => (
            <OptionCard key={vm.id} vm={vm} onClick={() => toggle(vm.id)} />
          ))}
          {vms.length === 0 && (
            <div className="text-center py-8">
              <p className="font-serif text-3xl text-inkSoft/40 mb-2">◈</p>
              <p className="text-[11px] font-sans text-inkSoft italic">
                {query ? "Nenhuma opção para esta busca." : "Nenhuma opção disponível."}
              </p>
            </div>
          )}
        </div>
      </SelectionDrawer>
    </>
  );
}
