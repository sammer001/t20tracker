"use client";

// ============================================================
// RESKIN DE ITEM — nome/descrição próprios de UMA instância
// ============================================================
// Só aparência: a mecânica (dano, defesa, traits, grants, categoria) segue
// vindo do catálogo estático, compartilhado por todos os personagens. O que
// se escreve aqui vive na instância da mochila deste personagem — ver
// CreationItem.customName em lib/constants/items.ts.
//
// Persistência: a customização entra na store na hora (a ficha reflete na
// mesma hora) e, se o personagem já existe no banco, vai junto no PATCH do
// creationState inteiro. Durante a criação `isPersisted` é false e quem grava
// é o SaveCharacterButton, no fim do wizard — igual ao resto da ficha.

import { useEffect, useState } from "react";
import { RotateCcw, X } from "lucide-react";
import { useCharacterStore, snapshotCreationState } from "../../store/character-store";
import { persistCreationState } from "../../lib/character/persistChoices";
import { isReskinned } from "../../lib/constants/items";
import type { CreationItem } from "../../lib/constants/items";
import { useForjaDaFicha } from "../forja/useForjaDaFicha";
import { SeloDaForja } from "../forja/SeloDaForja";
import { versaoNova } from "../../lib/forja/naFicha";
import { lerItemDaForja } from "../../lib/forja/schemas";

const NAME_MAX = 60;
const DESC_MAX = 500;

export function ItemCustomizeDialog({
  item,
  onClose,
}: {
  item: CreationItem;
  onClose: () => void;
}) {
  const setItemCustomization = useCharacterStore((s) => s.setItemCustomization);
  const atualizarItemDaForja = useCharacterStore((s) => s.atualizarItemDaForja);
  const forja = useForjaDaFicha();
  const nova = item.forja ? versaoNova(forja.dados, item.forja.id, item.forja.version) : null;
  const isPersisted = useCharacterStore((s) => s.isPersisted);
  const characterId = useCharacterStore((s) => s.character?.id);

  const [name, setName] = useState(item.customName ?? "");
  const [description, setDescription] = useState(item.customDescription ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Esc fecha — o modal cobre a ficha inteira e sem isso, no desktop, o único
  // jeito de sair era acertar o X.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Grava o creationState inteiro (ou deixa para o fim do assistente) e fecha.
  async function gravarEFechar(mensagemDeErro: string) {
    // Ficha ainda em criação: a store basta, o wizard grava no fim.
    if (!isPersisted || !characterId) {
      onClose();
      return;
    }

    setSaving(true);
    setError(null);
    // snapshot DEPOIS da mudança na store: precisa ver a store já atualizada.
    const { ok } = await persistCreationState(characterId, snapshotCreationState());
    setSaving(false);
    if (!ok) {
      setError(mensagemDeErro);
      return;
    }
    onClose();
  }

  async function commit(custom: { customName?: string; customDescription?: string }) {
    setItemCustomization(item.instanceId, custom);
    await gravarEFechar("Não foi possível salvar a customização.");
  }

  // Versão nova da Forja: troca a mecânica da cópia; o reskin fica.
  async function atualizar() {
    if (!nova || !item.forja) return;
    const { valor } = lerItemDaForja({ id: nova.id, name: nova.name, description: nova.description, payload: nova.payload });
    if (!valor) return;
    atualizarItemDaForja(item.instanceId, valor, nova.version);
    await gravarEFechar("Não foi possível salvar a versão nova.");
  }

  const save = () => commit({ customName: name, customDescription: description });

  // Restaurar = mandar os dois campos vazios. A store apaga o custom e o item
  // volta a ler o catálogo; não guardamos "o valor original" em lugar nenhum
  // justamente porque ele nunca deixou de estar lá.
  const restore = () => commit({});

  const podeRestaurar = isReskinned(item) || Boolean(name.trim() || description.trim());

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/60 backdrop-blur-sm p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Customizar ${item.name}`}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-xl border border-line bg-surface shadow-2xl shadow-ink/20"
      >
        {/* ── Cabeçalho ──────────────────────────────────── */}
        <div className="flex items-start justify-between gap-3 border-b border-line px-4 py-3">
          <div className="min-w-0">
            <h2 className="text-sm font-serif font-bold text-brand">Customizar item</h2>
            <p className="text-[10px] font-sans text-inkSoft mt-0.5">
              Original: <span className="text-ink">{item.name}</span> · só aparência, a
              mecânica não muda
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="shrink-0 rounded-md p-1 text-inkSoft transition-colors hover:bg-surface2 hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* ── Forja ──────────────────────────────────────── */}
        {item.forja && (
          <div className="border-b border-line px-4 py-3">
            <SeloDaForja referencia={item.forja} />
            {nova && (
              <button
                type="button"
                onClick={atualizar}
                disabled={saving}
                className="mt-1 inline-flex min-h-11 items-center text-[11px] font-sans font-semibold text-brand underline underline-offset-2 hover:text-brandDark disabled:opacity-50"
              >
                Versão {nova.version} disponível — atualizar
              </button>
            )}
          </div>
        )}

        {/* ── Campos ─────────────────────────────────────── */}
        <div className="space-y-3 px-4 py-4">
          <label className="block">
            <span className="text-[10px] font-sans font-semibold uppercase tracking-wider text-inkSoft">
              Nome
            </span>
            <input
              type="text"
              value={name}
              maxLength={NAME_MAX}
              onChange={(e) => setName(e.target.value)}
              placeholder={item.name}
              className="mt-1 w-full rounded-lg border border-line bg-canvas px-3 py-2 text-sm font-sans text-ink
                         placeholder:text-inkSoft/60 focus:border-brand focus:outline-none"
            />
          </label>

          <label className="block">
            <span className="text-[10px] font-sans font-semibold uppercase tracking-wider text-inkSoft">
              Descrição
            </span>
            <textarea
              value={description}
              rows={4}
              maxLength={DESC_MAX}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={item.description || "Sem descrição no catálogo."}
              className="mt-1 w-full resize-y rounded-lg border border-line bg-canvas px-3 py-2 text-sm font-sans text-ink
                         placeholder:text-inkSoft/60 focus:border-brand focus:outline-none"
            />
          </label>

          <p className="text-[10px] font-sans text-inkSoft">
            Campo em branco usa o texto original do catálogo.
          </p>

          {error && (
            <p className="text-[11px] font-sans text-alert1">{error}</p>
          )}
        </div>

        {/* ── Ações ──────────────────────────────────────── */}
        <div className="flex items-center justify-between gap-2 border-t border-line px-4 py-3">
          <button
            type="button"
            onClick={restore}
            disabled={saving || !podeRestaurar}
            className="inline-flex items-center gap-1.5 text-[11px] font-sans font-semibold text-inkSoft
                       transition-colors hover:text-brand disabled:opacity-40 disabled:hover:text-inkSoft"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restaurar original
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-lg px-3 py-1.5 text-[11px] font-sans font-semibold text-inkSoft
                         transition-colors hover:text-ink disabled:opacity-40"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={save}
              disabled={saving}
              className="rounded-lg border border-brand bg-brand px-3 py-1.5 text-[11px] font-sans font-semibold
                         text-surface transition-colors hover:bg-brandDark disabled:opacity-60"
            >
              {saving ? "Salvando…" : "Salvar"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
