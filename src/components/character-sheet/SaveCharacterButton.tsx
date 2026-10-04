"use client";

import { useState } from "react";
import { useCharacterStore } from "../../store/character-store";
import { useDerivedCharacter } from "../../hooks/useDerivedCharacter";
import { buildCreateCharacterPayload } from "./buildCreateCharacterPayload";
import { useMesaDoWizard } from "./ContextoDeMesa";
import { escolherMeuPersonagem } from "@/lib/mesa/api";
import { registrarFalha } from "@/lib/log";

// Persiste o personagem inteiro (raça/classe/atributos + origem, devoção,
// sub-escolhas de classe, magias conhecidas e inventário/equipamento de
// criação). O servidor carimba o userId pela sessão; sem login retorna 401 →
// orientamos o usuário a entrar.
//
// DOIS destinos, e o jogador escolhe qual:
//   • POST  /api/characters      → ficha NOVA (duplica o build atual).
//   • PATCH /api/characters/:id  → SOBRESCREVE a ficha já salva.
// Antes só existia o POST, e ele ficava desabilitado depois do primeiro
// "Salvo ✓": tudo que o jogador mudasse na ficha em jogo (nível, equipar/
// desequipar, comprar item, PV/PM, escolhas pendentes) não tinha como voltar
// ao banco. Era essa a razão de a ficha que o MESTRE abre na mesa mostrar
// itens diferentes dos que o jogador vê: o mestre lê o banco, que ficara
// congelado no estado da criação.
export function SaveCharacterButton() {
  const character = useCharacterStore((s) => s.character);
  // isPersisted (+ character.id) já é como o resto da ficha identifica "esta
  // ficha existe no banco" — mesmo par que o autosave de escolhas usa.
  const isPersisted = useCharacterStore((s) => s.isPersisted);
  const markPersisted = useCharacterStore((s) => s.markPersisted);
  const resolvedChoices = useCharacterStore((s) => s.resolvedChoices);
  const origin = useCharacterStore((s) => s.origin);
  const classAbilitiesChoices = useCharacterStore((s) => s.classAbilitiesChoices);
  const knownSpells = useCharacterStore((s) => s.knownSpells);
  const extraSpells = useCharacterStore((s) => s.extraSpells);
  const extraPowers = useCharacterStore((s) => s.extraPowers);
  const poderesDaForja = useCharacterStore((s) => s.poderesDaForja);
  const bonusSpellsLimit = useCharacterStore((s) => s.bonusSpellsLimit);
  const mainHandGrip = useCharacterStore((s) => s.mainHandGrip);
  const creationInventory = useCharacterStore((s) => s.creationInventory);
  const tibares = useCharacterStore((s) => s.tibares);
  const equippedItems = useCharacterStore((s) => s.equippedItems);
  const devotion = useCharacterStore((s) => s.devotion);
  const classTrainedSkills = useCharacterStore((s) => s.classTrainedSkills);
  const intTrainedSkills = useCharacterStore((s) => s.intTrainedSkills);
  const derived = useDerivedCharacter();
  const currentPm = useCharacterStore((s) => s.currentPm);
  // Ficha criada de dentro de uma campanha: salvar não termina em "salvo", termina
  // na sala. Fora dela o contexto é null e nada disto aparece.
  const mesa = useMesaDoWizard();

  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [msg, setMsg] = useState<string | null>(null);
  const [needLogin, setNeedLogin] = useState(false);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [askMode, setAskMode] = useState(false);
  const [vinculo, setVinculo] = useState<"idle" | "vinculando" | "ok" | "erro">("idle");

  function payload() {
    const base = buildCreateCharacterPayload(character!, resolvedChoices, {
      origin,
      classAbilitiesChoices,
      knownSpells,
      extraSpells,
      extraPowers,
      poderesDaForja,
      bonusSpellsLimit,
      mainHandGrip,
      creationInventory,
      tibares,
      equippedItems,
      devotion,
      classTrainedSkills,
      intTrainedSkills,
    });
    // PV e PM vêm do motor (mesma conta das barras da ficha) — as colunas
    // maxHp/maxPm são espelhos dele, e é o que a listagem de personagens e a
    // sala da campanha leem sem precisar rodar o motor de cada um.
    return {
      ...base,
      currentHp: character!.currentHp,
      currentPm,
      ...(derived ? { maxHp: derived.maxPv, maxPm: derived.maxPm } : {}),
    };
  }

  // Personagem salvo + mesa no contexto = jogador desta campanha. É o mesmo
  // set_my_character da tela de escolha da sala, então trocar de personagem
  // depois continua sendo a operação normal — isto aqui não é um vínculo
  // especial, só a escolha feita na hora certa.
  async function vincularNaMesa(characterId: string) {
    if (!mesa) return;
    setVinculo("vinculando");
    try {
      await escolherMeuPersonagem(mesa.id, characterId);
      setVinculo("ok");
    } catch (e) {
      registrarFalha("ficha: vincular na mesa", e);
      // A ficha JÁ está salva — este erro não desfaz nada, só deixa a pessoa
      // fora da mesa. Por isso vira um botão de tentar de novo, e não um
      // "não foi possível salvar".
      setVinculo("erro");
    }
  }

  // mode "new" → cria outra ficha; "overwrite" → atualiza a existente.
  async function save(mode: "new" | "overwrite") {
    if (!character) return;
    setAskMode(false);
    setStatus("saving");
    setMsg(null);
    setNeedLogin(false);
    setVinculo("idle");
    try {
      const body = payload();
      const res =
        mode === "overwrite" && isPersisted && character.id
          ? await fetch(`/api/characters/${character.id}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              // PATCH não aceita raceId/classId (trocar raça/classe pede fluxo
              // próprio — ver a rota); o resto do build vai inteiro.
              body: JSON.stringify({
                name: body.name,
                level: body.level,
                baseStr: body.baseStr, baseDex: body.baseDex, baseCon: body.baseCon,
                baseInt: body.baseInt, baseWis: body.baseWis, baseCha: body.baseCha,
                currentHp: body.currentHp,
                currentPm: body.currentPm,
                ...(body.maxHp !== undefined ? { maxHp: body.maxHp } : {}),
                ...(body.maxPm !== undefined ? { maxPm: body.maxPm } : {}),
                godId: body.godId ?? null,
                resolvedChoices: body.resolvedChoices,
                creationState: body.creationState,
              }),
            })
          : await fetch("/api/characters", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(body),
            });

      if (res.status === 401) {
        setStatus("error");
        setNeedLogin(true);
        setMsg("Faça login para salvar.");
        return;
      }
      if (!res.ok) {
        setStatus("error");
        setMsg("Não foi possível salvar.");
        return;
      }
      const saved = await res.json();
      setSavedId(saved.id);
      // Salvar como ficha nova passa a editar A NOVA — o próximo
      // "Sobrescrever" (e o autosave de escolhas) atinge a cópia, não o
      // original.
      markPersisted(saved.id);
      setStatus("saved");
      setMsg(mode === "overwrite" ? "Ficha atualizada!" : "Herói salvo!");
      await vincularNaMesa(saved.id);
    } catch (e) {
      registrarFalha("ficha: salvar", e);
      setStatus("error");
      setMsg("Erro de rede ao salvar.");
    }
  }

  const saving = status === "saving";

  return (
    <div className="flex flex-col items-end gap-1">
      {/* Personagem ainda não salvo: um clique, um destino possível. */}
      {!isPersisted && (
        <button
          onClick={() => save("new")}
          disabled={saving || !character}
          className="rounded-lg bg-brand px-4 py-2 text-sm font-bold text-surface transition-all hover:bg-brandDark disabled:opacity-50"
        >
          {saving ? "Salvando..." : "Salvar herói"}
        </button>
      )}

      {/* Já existe ficha no banco: o jogador decide o destino a cada save. */}
      {isPersisted && !askMode && (
        <button
          onClick={() => setAskMode(true)}
          disabled={saving || !character}
          className="rounded-lg bg-brand px-4 py-2 text-sm font-bold text-surface transition-all hover:bg-brandDark disabled:opacity-50"
        >
          {saving ? "Salvando..." : "Salvar alterações"}
        </button>
      )}

      {isPersisted && askMode && (
        <div className="rounded-xl border border-line bg-surface p-3 shadow-lg w-[260px]">
          <p className="text-[11px] font-sans text-inkSoft leading-snug mb-2">
            Onde salvar as alterações desta ficha?
          </p>
          <div className="flex flex-col gap-1.5">
            <button
              onClick={() => save("overwrite")}
              className="rounded-lg bg-brand px-3 py-2 text-[12px] font-bold text-surface transition-colors hover:bg-brandDark"
            >
              Sobrescrever esta ficha
            </button>
            <button
              onClick={() => save("new")}
              className="rounded-lg border border-line px-3 py-2 text-[12px] font-sans font-semibold text-ink transition-colors hover:border-brand hover:text-brand"
            >
              Salvar como nova ficha
            </button>
            <button
              onClick={() => setAskMode(false)}
              className="px-3 py-1 text-[11px] font-sans text-inkSoft hover:text-ink"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {msg && (
        <p className={`text-xs ${status === "error" ? "text-alert1" : "text-ok"}`}>
          {msg}{" "}
          {needLogin && (
            <a href="/login" className="underline">
              Entrar
            </a>
          )}
          {status === "saved" && savedId && (
            <>
              <a href={`/herois/${savedId}`} className="underline">
                Ver ficha
              </a>{" "}
              ·{" "}
              {mesa ? (
                <a href={`/mesas/${mesa.id}`} className="underline">
                  Voltar pra {mesa.nome}
                </a>
              ) : (
                // Recarga completa de propósito, como os dois links acima
                // (que o lint não acusa só por serem rotas dinâmicas): sai do
                // assistente com a store da criação zerada, sem rascunho
                // antigo vazando para a próxima ficha.
                // eslint-disable-next-line @next/next/no-html-link-for-pages
                <a href="/mesas" className="underline">
                  Ir às mesas
                </a>
              )}
            </>
          )}
        </p>
      )}

      {mesa && status === "saved" && vinculo !== "idle" && (
        <p className={`text-xs ${vinculo === "erro" ? "text-alert1" : "text-inkSoft"}`}>
          {vinculo === "vinculando" && `Entrando em ${mesa.nome}…`}
          {vinculo === "ok" && `Agora você joga em ${mesa.nome} com este herói.`}
          {vinculo === "erro" && (
            <>
              A ficha foi salva, mas não deu pra usá-la em {mesa.nome}.{" "}
              <button
                onClick={() => savedId && vincularNaMesa(savedId)}
                className="underline hover:text-ink"
              >
                Tentar de novo
              </button>
            </>
          )}
        </p>
      )}
    </div>
  );
}
