"use client";

// Aba "Poderes": o que raça, origem e devoção concederam — só EXIBE o que
// o motor já resolveu, nada é recalculado nem re-escolhido aqui.

import { GRANTED_POWERS } from "../../../lib/data/grantedPowers";
import { ORIGIN_BY_ID } from "../../../lib/constants/origins";
import { SectionTitle } from "./SheetPrimitives";
import { ClassAbilitiesManager } from "../ClassAbilitiesManager";
import { ExtrasBlock } from "../ExtrasPanel";
import { descricaoUtil } from "../../../lib/ui/descricao";
import { getAbilityDef } from "../../../lib/data/abilities";
import { getDivindade } from "../../../lib/data/divindades";
import { getRaceGrants } from "../../../lib/constants/raceGrants";
import { originBenefits } from "../../../lib/ui/originSummary";
import { type Grant } from "../../../types/grants";
import { useCharacterStore } from "../../../store/character-store";
import { useSheetReadOnly } from "../sheetMode";

// ─── Dados de poderes concedidos ─────────────────────────

const GRANTED_POWER_BY_ID: Record<string, (typeof GRANTED_POWERS)[number]> =
  Object.fromEntries(GRANTED_POWERS.map((p) => [p.id, p]));

// ─── Origem e o que ela concedeu (ficha final) ────────────
// A origem já vive no motor como grants (itens fixos + um choice de 2
// benefícios, + choices próprios de algumas origens). Aqui só EXIBIMOS o
// que foi resolvido — nada é recalculado nem re-escolhido.

// ─── Traços raciais (ficha final) ──────────────────────────
// Mesmo dado/resolução da tela de criação (RaceSelection): RACE_GRANTS →
// grants `{type:"ability"}` → descrição de cada ABILITY_DEF. Raça ainda não
// cadastrada em RACE_GRANTS → lista vazia (bloco só mostra o aviso).

export function RaceTraitsBlock() {
  const character = useCharacterStore((s) => s.character);
  if (!character) return null;

  const traits = (getRaceGrants(character.race.name) ?? [])
    .filter((g): g is Extract<Grant, { type: "ability" }> => g.type === "ability")
    .map((g) => {
      const def = getAbilityDef(g.abilityId);
      return { id: g.abilityId, name: def?.name ?? g.abilityId, description: descricaoUtil(def?.description) };
    });

  if (traits.length === 0) {
    return (
      <p className="text-[11px] font-sans text-inkSoft px-1">
        Nenhum traço racial cadastrado pra {character.race.name}.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {traits.map((t) => (
        <div key={t.id} className="bg-surface border border-line rounded-lg px-3 py-2">
          <p className="text-[12px] font-serif font-semibold text-ink">{t.name}</p>
          {t.description && (
            <p className="text-[10px] font-sans text-inkSoft leading-relaxed mt-0.5">{t.description}</p>
          )}
        </div>
      ))}
    </div>
  );
}

export function OriginBlock() {
  const originId = useCharacterStore((s) => s.origin);
  const resolvedChoices = useCharacterStore((s) => s.resolvedChoices);

  const origin = originId ? ORIGIN_BY_ID[originId] : null;
  const chosen = originBenefits(originId, resolvedChoices);

  if (!origin) {
    return <p className="text-[11px] font-sans text-inkSoft px-1">Personagem sem origem.</p>;
  }

  return (
    <div className="space-y-2">
      {/* Identidade: nome + itens fixos numa linha só. Sem card e sem eyebrow
          — o SectionTitle "Origem" já emoldura o bloco. */}
      <p className="text-[12px] font-serif font-semibold text-ink px-1">
        {origin.name}
        {origin.grantedItems.length > 0 && (
          <span className="font-sans font-normal text-inkSoft">
            {" · "}
            {origin.grantedItems.join(", ")}
          </span>
        )}
      </p>

      {chosen.length === 0 ? (
        <p className="text-[11px] font-sans text-inkSoft px-1">
          Nenhum benefício escolhido ainda.
        </p>
      ) : (
        // Mesmo vocabulário do bloco vizinho (Poderes da Devoção): card +
        // nome em serif + descrição apagada. Nada além disso.
        chosen.map((c, i) => (
          <div key={`${c.title}-${i}`} className="bg-surface border border-line rounded-lg px-3 py-2">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-[12px] font-serif font-semibold text-ink">
                {/* A sub-escolha completa o nome ("Herança: Adaga") — é um fato
                    só, não um filho; inline mata um nível de aninhamento. */}
                {c.title}
                {c.subChoices && c.subChoices.length > 0 && (
                  <span className="text-inkSoft">
                    : {c.subChoices.map((s) => s.title).join(", ")}
                  </span>
                )}
              </p>
              <span className="text-[9px] font-sans text-inkSoft shrink-0">{c.tag}</span>
            </div>
            {c.desc && (
              <p className="text-[10px] font-sans text-inkSoft leading-relaxed mt-0.5 whitespace-pre-line">
                {c.desc}
              </p>
            )}
          </div>
        ))
      )}
    </div>
  );
}

// ─── Poderes concedidos da Devoção (ficha final) ──────────

export function DevotionPowersBlock() {
  const devotion = useCharacterStore((s) => s.devotion);
  if (!devotion) {
    return <p className="text-[11px] font-sans text-inkSoft px-1">Personagem sem devoção.</p>;
  }
  const powers = devotion.chosenPowers
    .map((id) => GRANTED_POWER_BY_ID[id])
    .filter((p): p is (typeof GRANTED_POWERS)[number] => !!p);
  return (
    <div className="space-y-2">
      {powers.length === 0 ? (
        <p className="text-[11px] font-sans text-inkSoft px-1">
          Nenhum poder concedido escolhido.
        </p>
      ) : (
        powers.map((p) => {
          const desc = descricaoUtil(p.description);
          return (
            <div key={p.id} className="bg-surface border border-line rounded-lg px-3 py-2">
              <p className="text-[12px] font-serif font-semibold text-ink">{p.nome}</p>
              {desc && (
                <p className="text-[10px] font-sans text-inkSoft leading-relaxed mt-0.5 whitespace-pre-line">
                  {desc}
                </p>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}

// ─── Obrigação da Devoção (violação/recuperação) ──────────
// Motor já tinha violateObligation/recoverObligation (zeram/liberam PM via
// devotion.pmBlocked) sem nenhum gatilho de UI — campo morto. Este bloco
// mostra o texto da Obrigação e os dois botões que faltavam.
export function ObligationBlock() {
  const devotion = useCharacterStore((s) => s.devotion);
  const violateObligation = useCharacterStore((s) => s.violateObligation);
  const recoverObligation = useCharacterStore((s) => s.recoverObligation);
  const readOnly = useSheetReadOnly();

  if (!devotion) return null;
  const god = getDivindade(devotion.godId);
  if (!god?.obrigacoes) return null;

  const blocked = !!devotion.pmBlocked;

  return (
    <div className="bg-surface border border-line rounded-lg px-3 py-2.5 space-y-2">
      <p className="text-[10px] uppercase tracking-widest text-inkSoft font-sans font-semibold">
        Obrigação
      </p>
      <p className="text-[11px] font-sans text-ink leading-relaxed whitespace-pre-line">
        {god.obrigacoes}
      </p>
      <div className="flex items-center gap-2 pt-0.5">
        {blocked ? (
          <>
            <span className="text-[10px] font-sans font-semibold text-pv">
              PM bloqueado até o próximo dia
            </span>
            <button
              type="button"
              onClick={recoverObligation}
              disabled={readOnly}
              className="ml-auto disabled:opacity-40 disabled:cursor-not-allowed text-[10px] font-sans font-semibold uppercase tracking-wide px-2.5 py-1 rounded-full border border-line text-inkSoft hover:border-brand hover:text-brand transition-colors"
            >
              Recuperar (novo dia)
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={violateObligation}
            disabled={readOnly}
            className="disabled:opacity-40 disabled:cursor-not-allowed text-[10px] font-sans font-semibold uppercase tracking-wide px-2.5 py-1 rounded-full border border-pv/40 text-pv hover:bg-pv/10 transition-colors"
          >
            Violei a Obrigação
          </button>
        )}
      </div>
    </div>
  );
}

export function PowersTab() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="space-y-5">
        <div>
          <SectionTitle>Traços Raciais</SectionTitle>
          <RaceTraitsBlock />
        </div>
        <div>
          <SectionTitle>Origem</SectionTitle>
          <OriginBlock />
        </div>
        <div>
          <SectionTitle>Extras do Mestre</SectionTitle>
          <ExtrasBlock />
        </div>
      </div>
      <div className="space-y-5">
        <div>
          <SectionTitle>Habilidades de Classe</SectionTitle>
          <ClassAbilitiesManager />
        </div>
        <div>
          <SectionTitle>Poderes da Devoção</SectionTitle>
          <DevotionPowersBlock />
          <div className="mt-3">
            <ObligationBlock />
          </div>
        </div>
      </div>
    </div>
  );
}
