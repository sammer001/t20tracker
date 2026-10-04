"use client";

import { useMemo, useState } from "react";
import { useCharacterStore } from "../../store/character-store";
import { useDerivedCharacter } from "../../hooks/useDerivedCharacter";
import { usePersistCreation } from "./usePersistCreation";
import { SPELLS, spellSummary } from "../../lib/constants/spells";
import { ALL_POWERS, POWER_BY_ID } from "../../lib/data/powers";
import { SPELLS_BY_ID } from "../../lib/constants/spellIndex";
import { matchesQuery } from "../../lib/ui/choiceSearch";
import { describePrerequisites } from "../../lib/utils/prerequisites";
import { SelectionDrawer } from "../ui/SelectionDrawer";
import { OptionCard } from "../ui/OptionCard";
import { useSheetReadOnly } from "./sheetMode";
import type { OptionVM } from "../../lib/ui/pickerOptions";
import { useForjaDaFicha } from "../forja/useForjaDaFicha";
import { aprovacaoDaCopia, disponiveis, idDoConteudo, versaoNova, type ConteudoNaFicha } from "../../lib/forja/naFicha";
import { ehDaForja, idDoPoderDaForja, lerPoderDaForja } from "../../lib/forja/schemas";

// ============================================================
// EXTRAS DO MESTRE — magias/poderes fora dos limites da ficha
// ============================================================
//
// "O mestre deixou eu ter uma magia de assinatura, que fica como extra."
// Isso não cabe em nenhum dos caminhos existentes: o grimório trava no
// orçamento da classe, e o poder de nível só aparece como escolha pendente
// quando a progressão concede uma. Aqui a ficha aceita o que veio de fora —
// sem gastar orçamento, sem checar pré-requisito (quem validou foi o mestre
// que concedeu) —, e o motor trata o resultado como qualquer outra fonte:
// o poder entra como `{ability}` (com os grants dele valendo de verdade) e a
// magia como `{spell}`, a mesma que Orar/Truque Mágico já usam.
//
// Os requisitos do poder continuam VISÍVEIS no card, só não travam nada:
// saber que o poder normalmente exigiria For 2 é parte da conversa com o
// mestre, mesmo quando ele já disse sim.

// Lista longa (854 poderes, ~300 magias) não vai inteira pro DOM: sem busca
// mostramos uma primeira leva, e a busca reduz o resto.
const MAX_VISIBLE = 40;

type ExtraTab = "spell" | "power" | "forja";

export function ExtrasBlock() {
  const readOnly = useSheetReadOnly();
  const extraSpells = useCharacterStore((s) => s.extraSpells);
  const extraPowers = useCharacterStore((s) => s.extraPowers);
  const toggleExtraSpell = useCharacterStore((s) => s.toggleExtraSpell);
  const toggleExtraPower = useCharacterStore((s) => s.toggleExtraPower);
  const poderesDaForja = useCharacterStore((s) => s.poderesDaForja);
  const guardarPoderDaForja = useCharacterStore((s) => s.guardarPoderDaForja);
  const forja = useForjaDaFicha();
  const knownSpells = useCharacterStore((s) => s.knownSpells);
  const { persist, state: saveState } = usePersistCreation();
  const derived = useDerivedCharacter();

  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<ExtraTab>("spell");
  const [query, setQuery] = useState("");

  function addSpell(spellId: string) {
    toggleExtraSpell(spellId);
    void persist();
  }

  function addPower(powerId: string) {
    toggleExtraPower(powerId);
    void persist();
  }

  // Poder da Forja entra (ou se atualiza) COPIADO: a definição vai para a
  // ficha, e é ela que vale dali em diante — ver types/forja.ts.
  function guardarDaForja(c: ConteudoNaFicha) {
    const { valor } = lerPoderDaForja({ id: c.id, name: c.name, description: c.description, payload: c.payload });
    if (!valor) return;
    guardarPoderDaForja(valor, c.version);
    void persist();
  }

  // Poderes que o personagem já tem por outra via (classe, raça, origem,
  // escolha de nível). Marcá-los de novo como extra só duplicaria a linha.
  const ownedPowers = useMemo(() => derived?.resolved.abilities ?? new Set<string>(), [derived]);

  const spellVms = useMemo<OptionVM[]>(() => {
    const list = SPELLS.filter((sp) => matchesQuery(sp.name, query)).map((sp): OptionVM => {
      const isExtra = extraSpells.includes(sp.id);
      const alreadyKnown = !isExtra && knownSpells.includes(sp.id);
      return {
        id: sp.id,
        title: sp.name,
        description: spellSummary(sp),
        typeTag: { label: `${sp.circle}º círculo`, tone: "spell" },
        state: isExtra ? "selected" : alreadyKnown ? "alreadyOwned" : "available",
        reason: alreadyKnown ? "já está no grimório" : undefined,
      };
    });
    return list.slice(0, MAX_VISIBLE);
  }, [query, extraSpells, knownSpells]);

  const powerVms = useMemo<OptionVM[]>(() => {
    const list = ALL_POWERS.filter((p) => matchesQuery(p.name, query)).map((p): OptionVM => {
      const isExtra = extraPowers.includes(p.id);
      const alreadyOwned = !isExtra && ownedPowers.has(p.id);
      return {
        id: p.id,
        title: p.name,
        description: p.description,
        typeTag: { label: "poder", tone: "power" },
        state: isExtra ? "selected" : alreadyOwned ? "alreadyOwned" : "available",
        reason: alreadyOwned ? "já está na ficha" : undefined,
        requirements: describePrerequisites(p.id),
      };
    });
    return list.slice(0, MAX_VISIBLE);
  }, [query, extraPowers, ownedPowers]);

  const forjaVms = useMemo<OptionVM[]>(() => {
    const comMesa = forja.dados.mesasDoHeroi.length > 0;
    return disponiveis(forja.dados, "poder")
      .filter((c) => matchesQuery(c.name, query))
      .map((c): OptionVM => {
        const id = idDoPoderDaForja(c.id);
        const aprovado = aprovacaoDaCopia(forja.dados, c.id, c.version) === "aprovado";
        // Quem lê o card precisa saber de onde veio e se o mestre já viu.
        const origem = !c.meu ? "aprovado na mesa" : !comMesa ? "criação sua" : aprovado ? "sua · aprovada na mesa" : "sua · ainda não aprovada na mesa";
        return {
          id,
          title: c.name,
          description: c.description,
          typeTag: { label: "Forja", tone: "power" },
          state: extraPowers.includes(id) ? "selected" : "available",
          reason: origem,
        };
      });
  }, [forja.dados, query, extraPowers]);

  const vms = tab === "spell" ? spellVms : tab === "power" ? powerVms : forjaVms;
  const total = extraSpells.length + extraPowers.length;

  return (
    <div className="space-y-2">
      {total === 0 ? (
        <p className="text-[11px] font-sans text-inkSoft px-1">
          Nada concedido fora dos limites da ficha.
        </p>
      ) : (
        <>
          {extraSpells.map((id) => {
            const sp = SPELLS_BY_ID[id as keyof typeof SPELLS_BY_ID];
            return (
              <ExtraCard
                key={`spell-${id}`}
                title={sp?.name ?? id}
                tag={sp ? `magia · ${sp.circle}º círculo` : "magia"}
                description={sp ? spellSummary(sp) : undefined}
                onRemove={readOnly ? undefined : () => addSpell(id)}
              />
            );
          })}
          {extraPowers.map((id) => {
            if (ehDaForja(id)) {
              const copia = poderesDaForja[id];
              const homebrewId = idDoConteudo(id);
              const versao = copia?.version ?? 0;
              const nova = versaoNova(forja.dados, homebrewId, versao);
              const aprovacao = aprovacaoDaCopia(forja.dados, homebrewId, versao);
              return (
                <ExtraCard
                  key={`power-${id}`}
                  title={copia?.def.name ?? "Poder da Forja"}
                  tag="poder · Forja"
                  description={copia?.def.description}
                  selo={forja.status === "pronto" && aprovacao === "nao-aprovado" ? "não aprovado na mesa" : undefined}
                  acao={!readOnly && nova ? { rotulo: `Atualizar para a versão ${nova.version}`, onClick: () => guardarDaForja(nova) } : undefined}
                  onRemove={readOnly ? undefined : () => addPower(id)}
                />
              );
            }
            const p = POWER_BY_ID[id];
            return (
              <ExtraCard
                key={`power-${id}`}
                title={p?.name ?? id}
                tag="poder"
                description={p?.description}
                onRemove={readOnly ? undefined : () => addPower(id)}
              />
            );
          })}
        </>
      )}

      {!readOnly && (
        <button
          type="button"
          onClick={() => {
            setQuery("");
            setOpen(true);
          }}
          className="inline-flex min-h-11 items-center px-1 text-[11px] font-sans font-semibold text-brand hover:text-brandDark underline underline-offset-2"
        >
          + Adicionar magia ou poder extra
        </button>
      )}

      {saveState === "error" && (
        <p className="text-[10px] font-sans text-alert1 px-1">
          Não foi possível salvar os extras. Tente de novo.
        </p>
      )}

      <SelectionDrawer
        open={open}
        onClose={() => setOpen(false)}
        title="Extras do mestre"
        footer={
          // O ✕ fica no topo do drawer: depois de rolar uma lista longa no
          // celular, fechar exigia voltar até lá em cima. Este rodapé encerra
          // a tarefa onde o polegar já está — e diz o que foi gravado.
          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] font-sans text-inkSoft">
              {saveState === "saving"
                ? "Salvando…"
                : saveState === "error"
                ? "Erro ao salvar"
                : `${total} extra${total === 1 ? "" : "s"} na ficha`}
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="min-h-11 px-5 bg-brand text-surface font-bold rounded-xl font-serif text-sm tracking-wide transition-all hover:bg-brandDark"
            >
              Concluído
            </button>
          </div>
        }
      >
        <p className="text-[11px] font-sans text-inkSoft leading-relaxed mb-3">
          O que entra aqui não gasta o orçamento de magias nem ocupa uma escolha
          de poder — e os pré-requisitos não travam nada, porque quem aprovou foi
          o mestre. Selecione de novo para tirar.
        </p>

        <div className="flex gap-1 mb-3" role="tablist" aria-label="Tipo de extra">
          {([
            { id: "spell" as const, label: "Magias" },
            { id: "power" as const, label: "Poderes" },
            { id: "forja" as const, label: "Da Forja" },
          ]).map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex min-h-11 items-center px-4 rounded-full text-xs font-sans font-semibold transition-colors ${
                tab === t.id
                  ? "bg-brand text-surface"
                  : "border border-line text-inkSoft hover:text-ink"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* 16px de fonte no mobile: abaixo disso o Safari do iPhone dá zoom na
            página ao focar o campo, e a lista sai do enquadramento. */}
        <div className="relative mb-3">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-inkSoft text-xs pointer-events-none select-none">
            ⌕
          </span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="buscar por nome…"
            aria-label="buscar magia ou poder"
            className="w-full bg-surface border border-line text-ink placeholder-inkSoft rounded-lg pl-7 pr-3 py-2.5 text-base sm:text-sm font-sans focus:border-brand focus:outline-none"
          />
        </div>

        {tab === "forja" && (
          <p className="text-[11px] font-sans text-inkSoft leading-relaxed mb-3">
            Os poderes que você forjou e os aprovados nas mesas deste herói. A ficha guarda
            uma cópia: se o autor editar depois, aparece aqui o aviso de versão nova.
          </p>
        )}

        <div className="space-y-1">
          {vms.map((vm) => (
            <OptionCard
              key={vm.id}
              vm={vm}
              onClick={() => {
                if (tab === "spell") return addSpell(vm.id);
                if (tab === "power") return addPower(vm.id);
                // Da Forja: tirar é o mesmo toggle; pôr exige copiar a definição.
                if (extraPowers.includes(vm.id)) return addPower(vm.id);
                const c = forja.dados.conteudos.find((x) => idDoPoderDaForja(x.id) === vm.id);
                if (c) guardarDaForja(c);
              }}
            />
          ))}
          {tab === "forja" && vms.length === 0 && !query && (
            <p className="text-[11px] font-sans text-inkSoft px-1 py-2">
              {forja.status === "carregando"
                ? "Carregando a Forja…"
                : forja.status === "erro"
                ? "Não deu pra carregar a Forja agora. Os poderes que já estão na ficha continuam valendo."
                : <>Nenhum poder forjado ainda. <a href="/forja/criar?tipo=poder" className="font-semibold text-brand underline underline-offset-2">Forjar um poder</a></>}
            </p>
          )}
          {vms.length === 0 && (tab !== "forja" || query) && (
            <p className="text-[11px] font-sans text-inkSoft italic px-1 py-2">
              Nenhum resultado para “{query}”.
            </p>
          )}
          {vms.length === MAX_VISIBLE && (
            <p className="text-[10px] font-sans text-inkSoft px-1 py-2">
              Mostrando os {MAX_VISIBLE} primeiros — busque pelo nome para achar o resto.
            </p>
          )}
        </div>
      </SelectionDrawer>
    </div>
  );
}

// Mesmo vocabulário visual dos blocos vizinhos (Origem, Poderes da Devoção):
// card, nome em serif, descrição apagada — mais o botão de tirar, que só os
// extras têm (o resto da ficha veio de regra, não dá pra "desconceder").
function ExtraCard({
  title,
  tag,
  description,
  selo,
  acao,
  onRemove,
}: {
  title: string;
  tag: string;
  description?: string;
  /** Aviso curto ao lado do nome (ex.: "não aprovado na mesa"). */
  selo?: string;
  /** Ação do card além de remover (ex.: atualizar a cópia da Forja). */
  acao?: { rotulo: string; onClick: () => void };
  onRemove?: () => void;
}) {
  return (
    <div className="bg-surface border border-line rounded-lg px-3 py-2">
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-[12px] font-serif font-semibold text-ink">
          {title}
          {selo && (
            <span className="ml-2 rounded-full border border-alert1/40 bg-alert1/10 px-1.5 py-0.5 align-middle text-[9px] font-sans font-semibold text-alert1">
              {selo}
            </span>
          )}
        </p>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[9px] font-sans text-inkSoft">{tag}</span>
          {/* -my-2/-mr-1 devolvem o espaço que o alvo de toque ocupa: a área
              clicável cresce pra 44px sem inchar o card. */}
          {onRemove && (
            <button
              type="button"
              onClick={onRemove}
              aria-label={`Remover ${title} dos extras`}
              className="-my-2 -mr-1 flex h-11 w-11 items-center justify-center text-xs font-sans text-inkSoft hover:text-pv transition-colors"
            >
              ✕
            </button>
          )}
        </div>
      </div>
      {description && (
        <p className="text-[10px] font-sans text-inkSoft leading-relaxed mt-0.5 whitespace-pre-line">
          {description}
        </p>
      )}
      {acao && (
        <button
          type="button"
          onClick={acao.onClick}
          className="mt-1 inline-flex min-h-11 items-center text-[11px] font-sans font-semibold text-brand underline underline-offset-2 hover:text-brandDark"
        >
          {acao.rotulo}
        </button>
      )}
    </div>
  );
}
