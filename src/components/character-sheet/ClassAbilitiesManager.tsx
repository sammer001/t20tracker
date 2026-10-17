"use client";

import { createContext, useContext } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check } from "lucide-react";
import { useCharacterStore, useAllTrainedSkills } from "../../store/character-store";
import {
  getClassAbilities,
  ARCANE_FOCI,
  ARCANE_LINEAGES,
} from "../../lib/constants/classAbilities";
import type {
  Ability,
  AbilityChoiceData,
  ArcanePathChoiceData,
} from "../../lib/constants/classAbilities";
import { ALL_SCHOOLS, SCHOOL_COLORS } from "../../lib/constants/spells";
import type { SpellSchool } from "../../lib/constants/spells";
import { DetailPopover } from "./DetailPopover";
import { useSheetReadOnly } from "./sheetMode";
import { botaoPrimarioPequeno } from "../ui/estilos";
import { grantsDasEscolas } from "../../lib/character/escolhasDeClasse";

// Embutido no passo de Classe do assistente: quem sela as sub-escolhas é o
// "Confirmar Classe" (selarEscolhasCompletas), então o botão do card some.
// Na ficha (aba Poderes) não há outro botão, e ele continua.
const EmbutidoNoAssistente = createContext(false);

// ─── Componente principal ─────────────────────────────────────
// Dois modos:
//   • Painel (sem props)       → usado na ficha final.
//   • Embutido (com className) → dentro do passo de Classe, igual aos
//     traços raciais no passo de Raça (personagem ainda não materializado).
export function ClassAbilitiesManager({ className }: { className?: string } = {}) {
  const character = useCharacterStore((s) => s.character);
  const currentClassName = className ?? character?.classes[0]?.class.name;

  // Leitura reativa: trocar de classe redefine automaticamente as
  // habilidades exibidas para a nova classe.
  const abilities = getClassAbilities(currentClassName);

  if (!currentClassName) return null;

  return abilities.length === 0 ? (
    <div className="bg-canvas border border-dashed border-line rounded-xl p-6 text-center">
      <p className="text-inkSoft text-sm font-sans italic">
        Nenhuma habilidade de nível 1 cadastrada para {currentClassName}.
      </p>
    </div>
  ) : (
    <EmbutidoNoAssistente.Provider value={className !== undefined}>
      <div className="space-y-3">
        {abilities.map((ability) => (
          <AbilityCard key={ability.id} ability={ability} />
        ))}
      </div>
    </EmbutidoNoAssistente.Provider>
  );
}

// ─── Card de habilidade ───────────────────────────────────────
function AbilityCard({ ability }: { ability: Ability }) {
  return (
    <div className="bg-surface border border-line rounded-xl p-4 transition-colors hover:border-line">
      {/* Cabeçalho: nome + badges */}
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="flex items-center gap-2 min-w-0 flex-wrap">
          <h4 className="text-base font-serif font-bold text-ink leading-tight">
            {ability.name}
          </h4>
          {/* Passiva = sem custo de PM e sem escolha */}
          {!ability.pmCost && !ability.hasChoices && (
            <span className="text-[8px] font-sans uppercase tracking-wider bg-surface2 text-ok border border-line px-1.5 py-0.5 rounded">
              Passiva
            </span>
          )}
        </div>

        {/* Badge de custo de PM */}
        {ability.pmCost !== undefined && (
          <span className="shrink-0 text-[10px] font-sans font-bold uppercase tracking-wider bg-pm/15 text-pmInk border border-pmInk/40 px-2 py-1 rounded-lg whitespace-nowrap">
            {ability.pmCost} PM
          </span>
        )}
      </div>

      {/* Descrição base */}
      <p className="text-[12px] font-sans text-inkSoft leading-relaxed">
        {ability.description}
      </p>

      {/* Sub-escolhas: editor animado (não finalizado) ↔ resumo selado */}
      {ability.hasChoices && <AbilityChoiceSection ability={ability} />}
    </div>
  );
}

// ─── Alterna entre o editor (animado) e o resumo permanente ───
function AbilityChoiceSection({ ability }: { ability: Ability }) {
  const entry = useCharacterStore((s) => s.classAbilitiesChoices[ability.id]);
  const isFinalized = entry?.isFinalized ?? false;
  const readOnly = useSheetReadOnly();

  // Ficha em consulta (mestre): mostra o que o jogador escolheu, nunca o
  // editor. Sem sub-escolha selada ainda, avisa em vez de oferecer os botões
  // — decidir por outro jogador não é papel de quem só consulta.
  if (readOnly) {
    return isFinalized && entry ? (
      <FinalizedSummary ability={ability} data={entry.data} />
    ) : (
      <p className="mt-3 text-[11px] font-sans text-inkSoft italic">
        Escolha ainda não feita pelo jogador.
      </p>
    );
  }

  return (
    <>
      {/* AnimatePresence gerencia o unmount com animação de saída.
          initial={false} evita animar na montagem inicial. */}
      <AnimatePresence initial={false}>
        {!isFinalized && (
          <motion.div
            key="editor"
            // overflow controlado pelo Framer (não pelo style prop) para evitar
            // conflito durante a saída: visível em repouso → o popover de Linhagem
            // flutua para fora do card; hidden no colapso → a altura encolhe sem
            // vazar o conteúdo.
            animate={{ overflow: "visible" }}
            exit={{ opacity: 0, height: 0, overflow: "hidden", transition: { duration: 0.3 } }}
          >
            {ability.choiceType === "arcane-path" && <ArcanePathChoice ability={ability} />}
            {ability.choiceType === "skills" && <SkillsChoice ability={ability} />}
            {ability.choiceType === "spell-schools" && <SpellSchoolsChoice ability={ability} />}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Estado permanente: resumo estático, limpo e sem interatividade */}
      {isFinalized && entry && (
        <FinalizedSummary ability={ability} data={entry.data} />
      )}
    </>
  );
}

// ─── Caminho do Arcanista (path + sub-escolha de Foco/Linhagem) ─
function ArcanePathChoice({ ability }: { ability: Ability }) {
  const entry = useCharacterStore((s) => s.classAbilitiesChoices[ability.id]);
  const setChoice = useCharacterStore((s) => s.setClassAbilityChoice);
  const finalize = useCharacterStore((s) => s.finalizeAbilityChoice);

  const data: ArcanePathChoiceData | null =
    entry && typeof entry.data === "object" && !Array.isArray(entry.data)
      ? (entry.data as ArcanePathChoiceData)
      : null;

  const path = data?.path ?? null;
  const options = ability.choiceOptions ?? [];
  const selectedOption = options.find((o) => o.value === path) ?? null;

  // Trava do Confirmar: sub-escolha obrigatória conforme o caminho.
  const canConfirm =
    path === "mago" ||
    (path === "bruxo" && !!data?.focus) ||
    (path === "feiticeiro" && !!data?.lineage);

  function choosePath(value: string) {
    // Trocar de caminho zera a sub-escolha anterior (foco/linhagem).
    setChoice(ability.id, { path: value as ArcanePathChoiceData["path"] });
  }

  return (
    <div className="mt-3 pt-3 border-t border-line">
      <p className="text-[9px] uppercase tracking-widest text-inkSoft font-sans font-semibold mb-2">
        Escolha seu caminho
      </p>

      {/* Radio dos três caminhos */}
      <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={ability.name}>
        {options.map((opt) => {
          const active = path === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => choosePath(opt.value)}
              className={`rounded-full border px-3 py-2 font-sans text-sm font-semibold transition-colors duration-150 ${
                active
                  ? "border-brand bg-brand/5 text-brand"
                  : "border-line bg-surface text-inkSoft hover:border-brand/50 hover:text-ink"
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Descrição do caminho selecionado */}
      {selectedOption && (
        <div className="mt-3 flex items-start gap-2 bg-surface2 border border-pmInk rounded-lg p-3">
          <span className="text-pmInk text-xs mt-0.5">✦</span>
          <p className="text-[11px] font-sans text-pmInk leading-relaxed">
            {selectedOption.description}
          </p>
        </div>
      )}

      {/* Sub-escolha condicional por caminho */}
      {path === "bruxo" && (
        <FocusPicker
          value={data?.focus ?? null}
          onPick={(label) => setChoice(ability.id, { path: "bruxo", focus: label })}
        />
      )}
      {path === "feiticeiro" && (
        <LineagePicker
          value={data?.lineage ?? null}
          onPick={(label) => setChoice(ability.id, { path: "feiticeiro", lineage: label })}
        />
      )}
      {path === "mago" && <MagoNotice />}

      {!path && (
        <p className="mt-2 text-[10px] font-sans italic text-inkSoft">
          Selecione um caminho para definir a habilidade.
        </p>
      )}

      {/* Confirmar só quando a sub-escolha obrigatória estiver completa */}
      {canConfirm && <ConfirmButton onClick={() => finalize(ability.id)} />}
    </div>
  );
}

// ── Bruxo: Foco Mágico do pacto (obrigatório) ──
function FocusPicker({
  value,
  onPick,
}: {
  value: string | null;
  onPick: (label: string) => void;
}) {
  return (
    <div className="mt-3">
      <p className="text-[9px] uppercase tracking-widest text-inkSoft font-sans font-semibold mb-1.5">
        Foco Mágico do Pacto <span className="text-inkSoft">· obrigatório</span>
      </p>
      <div className="grid grid-cols-4 gap-1.5">
        {ARCANE_FOCI.map((f) => {
          const active = value === f.label;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => onPick(f.label)}
              aria-pressed={active}
              className={`rounded-full border px-3 py-2 font-sans text-sm font-semibold transition-colors duration-150 ${
                active
                  ? "border-brand bg-brand/5 text-brand"
                  : "border-line bg-surface text-inkSoft hover:border-brand/50 hover:text-ink"
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// Estilos do popover por linhagem — borda fina + sombra colorida,
// simulando uma bioluminescência sutil sobre o fundo de vidro escuro.
// Classes Tailwind estáticas (sem interpolação) para o JIT detectá-las.
const LINEAGE_POPOVER: Record<string, { border: string; glow: string; title: string }> = {
  draconica: { border: "border-amber-500",   glow: "shadow-amber-500/20",   title: "text-amber-700"   },
  feerica:   { border: "border-emerald-500", glow: "shadow-emerald-500/20", title: "text-emerald-700" },
  rubra:     { border: "border-red-500",      glow: "shadow-red-500/20",      title: "text-red-700"      },
};

// Conteúdo completo do popover de uma linhagem — mesmo layout dos
// detalhes de magia/perícia (cabeçalho colorido + descrição completa).
function LineageDetailContent({ l }: { l: (typeof ARCANE_LINEAGES)[number] }) {
  const pop = LINEAGE_POPOVER[l.id];
  return (
    <div className="text-left">
      <div className={`px-3 py-2 border-b ${pop.border} bg-surface2`}>
        <span className={`text-sm font-serif font-bold ${pop.title}`}>{l.label}</span>
      </div>
      <div className="px-3 py-2.5">
        <p className="text-[11px] font-sans text-ink leading-relaxed whitespace-pre-line">
          {l.description}
        </p>
      </div>
    </div>
  );
}

// ── Feiticeiro: Linhagem Sobrenatural (ⓘ com descrição completa) ──
function LineagePicker({
  value,
  onPick,
}: {
  value: string | null;
  onPick: (label: string) => void;
}) {
  return (
    <div className="mt-3">
      <p className="text-[9px] uppercase tracking-widest text-inkSoft font-sans font-semibold mb-1.5">
        Linhagem Sobrenatural <span className="text-inkSoft">· obrigatório</span>
      </p>

      <div className="grid grid-cols-3 gap-2">
        {ARCANE_LINEAGES.map((l) => {
          const active = value === l.label;

          return (
            <DetailPopover
              key={l.id}
              ariaLabel={`Ver detalhes da linhagem ${l.label}`}
              panel={<LineageDetailContent l={l} />}
              // 20px era alvo de toque pequeno demais num card de ~110px —
              // e, com a folha inferior, o ⓘ virou o ÚNICO caminho para ler
              // a linhagem no celular.
              triggerClassName="top-1 right-1 w-6 h-6"
            >
              <button
                type="button"
                onClick={() => onPick(l.label)}
                aria-pressed={active}
                className={`w-full rounded-lg border px-3 py-2.5 text-left transition-all duration-150 ${l.accent} ${
                  active ? `ring-1 ${l.ring} brightness-125` : "opacity-80 hover:opacity-100"
                }`}
              >
                <span className="block text-[12px] font-serif font-bold text-ink pr-7">
                  {l.label}
                </span>
                <span className="block text-[9px] font-sans text-inkSoft mt-0.5">Linhagem</span>
              </button>
            </DetailPopover>
          );
        })}
      </div>
    </div>
  );
}

// ── Mago: aviso elegante (sem sub-escolha) ──
function MagoNotice() {
  return (
    <div className="mt-3 bg-gradient-to-br from-surface2 to-canvas border border-line rounded-lg p-3">
      <p className="text-[11px] font-sans text-pmInk leading-relaxed">
        O Mago inicia com um <span className="font-semibold text-pmInk">Grimório</span> em
        seu inventário — um tomo encadernado em couro escuro com filigranas — e aprende{" "}
        <span className="font-semibold text-pmInk">uma magia extra de 1º Círculo</span>.
      </p>
    </div>
  );
}

// ─── Escolha de escolas de magia (Bardo/Druida) ───────────────
// Pick N escolas (chips); Confirmar sela a escolha (isFinalized) e grava os
// grants spellAccess em resolvedChoices — primeiro consumidor vivo do fluxo.
function SpellSchoolsChoice({ ability }: { ability: Ability }) {
  const entry = useCharacterStore((s) => s.classAbilitiesChoices[ability.id]);
  const setChoice = useCharacterStore((s) => s.setClassAbilityChoice);
  const finalize = useCharacterStore((s) => s.finalizeAbilityChoice);
  const resolveChoice = useCharacterStore((s) => s.resolveChoice);

  const pick = ability.schoolPick ?? 3;
  const chosen: string[] = Array.isArray(entry?.data) ? entry.data : [];

  function toggleSchool(school: SpellSchool) {
    const next = chosen.includes(school)
      ? chosen.filter((s) => s !== school)
      : chosen.length < pick
      ? [...chosen, school]
      : chosen; // já no limite — ignora
    setChoice(ability.id, next);
  }

  function confirm() {
    finalize(ability.id);
    // Mapeia as escolas escolhidas para os grants do contrato.
    resolveChoice(ability.id, grantsDasEscolas(ability, chosen));
  }

  return (
    <div className="mt-3 pt-3 border-t border-line">
      <p className="text-[9px] uppercase tracking-widest text-inkSoft font-sans font-semibold mb-2">
        Escolha {pick} escolas <span className="text-inkSoft">· permanente</span>
      </p>

      <div className="flex flex-wrap gap-1.5" role="group" aria-label={ability.name}>
        {ALL_SCHOOLS.map((school) => {
          const active = chosen.includes(school);
          const colors = SCHOOL_COLORS[school];
          const atLimit = !active && chosen.length >= pick;
          return (
            <button
              key={school}
              type="button"
              aria-pressed={active}
              onClick={() => toggleSchool(school)}
              disabled={atLimit}
              className={`text-[10px] font-sans font-semibold px-2.5 py-1 rounded-full border transition-all duration-150 ${
                active
                  ? colors.pill
                  : atLimit
                  ? "bg-canvas border-line text-inkSoft opacity-40 cursor-not-allowed"
                  : "bg-canvas border-line text-inkSoft hover:border-brand/50 hover:text-ink"
              }`}
            >
              {school}
            </button>
          );
        })}
      </div>

      <p className="mt-2 text-[10px] font-sans italic text-inkSoft">
        {chosen.length}/{pick} escolhidas
        {chosen.length < pick ? " — selecione as escolas das suas magias." : "."}
      </p>

      {/* Confirmar só com exatamente `pick` escolas. */}
      {chosen.length === pick && <ConfirmButton onClick={confirm} />}
    </div>
  );
}

// ─── Escolha do tipo "skills" (checkboxes: Especialista) ──────
function SkillsChoice({ ability }: { ability: Ability }) {
  const embutido = useContext(EmbutidoNoAssistente);
  const entry = useCharacterStore((s) => s.classAbilitiesChoices[ability.id]);
  const setChoice = useCharacterStore((s) => s.setClassAbilityChoice);
  const finalize = useCharacterStore((s) => s.finalizeAbilityChoice);
  const trainedSkills = useAllTrainedSkills();

  const choice = entry?.data;
  const selected = Array.isArray(choice) ? choice : [];
  const max = ability.maxSkillChoices ?? 2;
  const isComplete = selected.length === max;

  function toggle(skill: string) {
    if (selected.includes(skill)) {
      setChoice(ability.id, selected.filter((s) => s !== skill));
      return;
    }
    if (selected.length >= max) return; // limite atingido
    setChoice(ability.id, [...selected, skill]);
  }

  return (
    <div className="mt-3 pt-3 border-t border-line">
      <div className="flex items-center justify-between mb-2">
        <p className="text-[9px] uppercase tracking-widest text-inkSoft font-sans font-semibold">
          Perícias treinadas (escolha {max})
        </p>
        <span
          className={`text-[10px] font-sans font-semibold ${
            isComplete ? "text-ok" : "text-brand"
          }`}
        >
          {selected.length} / {max}
        </span>
      </div>

      {trainedSkills.length === 0 ? (
        <p className="font-sans text-[11px] text-inkSoft">
          {embutido
            ? "Você escolhe depois de treinar as perícias: fica na aba Poderes da ficha. Não precisa decidir agora."
            : "Você ainda não treinou perícias nas etapas anteriores."}
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-1.5">
          {trainedSkills.map((skill) => {
            const checked = selected.includes(skill);
            const locked = !checked && selected.length >= max;
            return (
              <button
                key={skill}
                type="button"
                role="checkbox"
                aria-checked={checked}
                disabled={locked}
                onClick={() => toggle(skill)}
                className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left transition-all duration-150 ${
                  checked
                    ? "bg-surface2 border-pmInk cursor-pointer"
                    : locked
                    ? "bg-canvas border-line opacity-40 cursor-not-allowed"
                    : "bg-canvas border-line hover:border-brand/60 cursor-pointer"
                }`}
              >
                <span
                  className={`flex items-center justify-center w-3.5 h-3.5 rounded border text-[9px] shrink-0 ${
                    checked
                      ? "bg-pmInk border-pmInk text-surface"
                      : "border-line text-transparent"
                  }`}
                >
                  ✓
                </span>
                <span
                  className={`text-[11px] font-serif truncate ${
                    checked ? "text-pmInk" : locked ? "text-inkSoft" : "text-ink"
                  }`}
                >
                  {skill}
                </span>
                {checked && (
                  <span className="ml-auto text-[9px] font-sans font-bold text-pmInk shrink-0">
                    +2
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Botão de trancamento — só quando atingiu o limite (ex.: 2/2) */}
      {isComplete && (
        <ConfirmButton onClick={() => finalize(ability.id)} />
      )}
    </div>
  );
}

// ─── Botão de confirmação (sela a escolha) ────────────────────
function ConfirmButton({ onClick }: { onClick: () => void }) {
  const embutido = useContext(EmbutidoNoAssistente);
  if (embutido) {
    return (
      <p className="mt-3 flex items-center gap-1.5 font-sans text-xs font-semibold text-ok">
        <Check className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden />
        Pronto — vale ao confirmar a classe.
      </p>
    );
  }
  return (
    <button type="button" onClick={onClick} className={`mt-4 w-full ${botaoPrimarioPequeno}`}>
      Confirmar Escolha
    </button>
  );
}

// ─── Resumo estático e permanente (escolha selada) ────────────
function FinalizedSummary({
  ability,
  data,
}: {
  ability: Ability;
  data: AbilityChoiceData;
}) {
  let summary: string;
  if (Array.isArray(data)) {
    summary = formatList(data);
  } else if (typeof data === "object" && data !== null) {
    // Caminho do Arcanista: caminho + sub-escolha (Foco/Linhagem).
    const pathLabel =
      ability.choiceOptions?.find((o) => o.value === data.path)?.label ?? data.path;
    const extra = data.focus
      ? ` · Foco: ${data.focus}`
      : data.lineage
      ? ` · Linhagem: ${data.lineage}`
      : "";
    summary = `${pathLabel}${extra}`;
  } else {
    // choiceType "text" (genérico): rótulo da opção escolhida.
    const opt = ability.choiceOptions?.find((o) => o.value === data);
    summary = opt?.label ?? String(data);
  }

  return (
    <div className="mt-3 pt-3 border-t border-line">
      <p className="text-[12px] font-sans text-inkSoft flex items-start gap-2 leading-relaxed">
        <span className="text-ok mt-0.5 shrink-0">✦</span>
        <span>
          <span className="font-semibold text-ok">{ability.name}:</span> {summary}
        </span>
      </p>
    </div>
  );
}

// Junta a lista no estilo pt-BR: "A e B" / "A, B e C".
function formatList(items: string[]): string {
  if (items.length === 0) return "—";
  if (items.length === 1) return items[0];
  return `${items.slice(0, -1).join(", ")} e ${items[items.length - 1]}`;
}
