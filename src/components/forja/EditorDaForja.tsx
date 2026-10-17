"use client";

// ============================================================
// EDITOR DA FORJA — poder e item homebrew
// ============================================================
// Um formulário sobre o rascunho (lib/forja/rascunho.ts). A cada mudança o
// rascunho passa pelo mesmo leitor da ficha (verificarRascunho): os problemas
// aparecem na hora e a prévia usa o conteúdo exatamente como a ficha o leria.
// Salvar exige zero problemas.

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2, Plus } from "lucide-react";
import { EfeitosDaForja } from "./EfeitosDaForja";
import { PreviaDaForja } from "./PreviaDaForja";
import { campo, campoBase, rotulo } from "./estilos";
import {
  ROTULO_DA_CATEGORIA_DE_ITEM,
  ROTULO_DA_CATEGORIA_DE_PODER,
  SLOT_PADRAO,
  itemVazio,
  paraGravar,
  verificarRascunho,
  type CamposDeItem,
  type CategoriaDeItem,
  type CategoriaDePoder,
  type RascunhoDaForja,
} from "@/lib/forja/rascunho";
import { CATEGORIAS_DE_ITEM, CATEGORIAS_DE_PODER, DESCRICAO_MAX, NOME_MAX } from "@/lib/forja/schemas";
import { atualizarNaForja, criarNaForja } from "@/lib/forja/api";
import { EQUIP_SLOT_LABEL, type EquipSlot } from "@/lib/constants/items";
import { ITEM_TRAITS } from "@/lib/constants/itemTraits";
import { SKILLS, ATTR_FULL } from "@/lib/constants/skills";
import { describePrerequisite } from "@/lib/utils/prerequisites";
import { registrarFalha } from "@/lib/log";
import type { Prerequisite } from "@/types/powers";
import type { AttrKey } from "@/types/grants";

const SLOTS_DO_EDITOR: EquipSlot[] = [
  "mainHand", "offHand", "rangedWeapon", "body", "head", "colar", "anel1", "feet", "none",
];

function NumeroOuVazio({ valor, onChange, rotuloAcessivel, min, max }: {
  valor: number | null; onChange: (n: number | null) => void; rotuloAcessivel: string; min?: number; max?: number;
}) {
  return (
    <input
      type="number"
      aria-label={rotuloAcessivel}
      className={campo}
      value={valor ?? ""}
      min={min}
      max={max}
      onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))}
    />
  );
}

function Campo({ titulo, children, dica }: { titulo: string; children: React.ReactNode; dica?: string }) {
  return (
    <label className="flex flex-col gap-1">
      <span className={rotulo}>{titulo}</span>
      {children}
      {dica && <span className="text-xs text-inkSoft">{dica}</span>}
    </label>
  );
}

// ─── Pré-requisitos (poder) ─────────────────────────────────────
// Na fase 1 eles só aparecem no card (os Extras não travam), mas nascem no
// formato do livro para valerem quando o poder entrar nas escolhas normais.
function PreRequisitos({ valor, onChange }: { valor: Prerequisite[]; onChange: (p: Prerequisite[]) => void }) {
  const [novo, setNovo] = useState<"attribute" | "level" | "skill" | "spellcasting">("attribute");
  const adicionar = () => {
    const p: Prerequisite =
      novo === "attribute" ? { type: "attribute", attr: "str", min: 1 }
      : novo === "level" ? { type: "level", min: 5 }
      : novo === "skill" ? { type: "skill", skillId: "Luta" }
      : { type: "spellcasting" };
    onChange([...valor, p]);
  };
  const trocar = (i: number, p: Prerequisite) => onChange(valor.map((x, j) => (j === i ? p : x)));

  return (
    <div className="flex flex-col gap-2">
      <span className={rotulo}>Pré-requisitos</span>
      {valor.map((p, i) => (
        <div key={i} className="flex flex-wrap items-center gap-2">
          {p.type === "attribute" ? (
            <>
              <select aria-label="Atributo" className={`${campoBase} w-auto`} value={p.attr} onChange={(e) => trocar(i, { ...p, attr: e.target.value as AttrKey })}>
                {Object.entries(ATTR_FULL).map(([k, n]) => <option key={k} value={k}>{n}</option>)}
              </select>
              <input type="number" aria-label="Mínimo" className={`${campoBase} w-20`} value={p.min} onChange={(e) => trocar(i, { ...p, min: Number(e.target.value) })} />
            </>
          ) : p.type === "level" ? (
            <>
              <span className="text-sm text-ink">Nível</span>
              <input type="number" aria-label="Nível mínimo" className={`${campoBase} w-20`} min={1} max={20} value={p.min} onChange={(e) => trocar(i, { ...p, min: Number(e.target.value) })} />
            </>
          ) : p.type === "skill" ? (
            <>
              <span className="text-sm text-ink">Treinado em</span>
              <select aria-label="Perícia" className={`${campoBase} w-auto`} value={p.skillId} onChange={(e) => trocar(i, { ...p, skillId: e.target.value })}>
                {SKILLS.map((s) => <option key={s.name} value={s.name}>{s.name}</option>)}
              </select>
            </>
          ) : (
            <span className="text-sm text-ink">{describePrerequisite(p)}</span>
          )}
          <button type="button" aria-label="Remover pré-requisito" onClick={() => onChange(valor.filter((_, j) => j !== i))} className="rounded p-1 text-inkSoft hover:text-alert2">
            <Trash2 className="h-4 w-4" aria-hidden />
          </button>
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-2">
        <select aria-label="Novo pré-requisito" className={`${campoBase} w-auto`} value={novo} onChange={(e) => setNovo(e.target.value as typeof novo)}>
          <option value="attribute">Atributo mínimo</option>
          <option value="level">Nível mínimo</option>
          <option value="skill">Perícia treinada</option>
          <option value="spellcasting">Lançar magias</option>
        </select>
        <button type="button" onClick={adicionar} className="inline-flex items-center gap-1 rounded-lg border border-line px-3 py-2 text-sm text-inkSoft hover:border-brand/40 hover:text-brand">
          <Plus className="h-4 w-4" aria-hidden /> Pré-requisito
        </button>
      </div>
    </div>
  );
}

// ─── Item ───────────────────────────────────────────────────────
function CamposDoItem({ valor, onChange }: { valor: CamposDeItem; onChange: (it: CamposDeItem) => void }) {
  const muda = <K extends keyof CamposDeItem>(k: K, v: CamposDeItem[K]) => onChange({ ...valor, [k]: v });
  const arma = valor.category === "weapon";
  const protecao = valor.category === "armor" || valor.category === "shield";

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Campo titulo="Categoria">
        <select
          className={campo}
          value={valor.category}
          onChange={(e) => {
            const category = e.target.value as CategoriaDeItem;
            // Trocar a categoria recomeça os campos dela (dano de arma não
            // faz sentido numa armadura), mas mantém o que é comum.
            const novo = itemVazio(category);
            onChange({ ...novo, weight: valor.weight, price: valor.price, spaces: valor.spaces, traits: valor.traits, equipSlot: SLOT_PADRAO[category] });
          }}
        >
          {CATEGORIAS_DE_ITEM.map((c) => <option key={c} value={c}>{ROTULO_DA_CATEGORIA_DE_ITEM[c]}</option>)}
        </select>
      </Campo>
      <Campo titulo="Onde vai" dica="Os efeitos do item valem enquanto ele está equipado.">
        <select className={campo} value={valor.equipSlot} onChange={(e) => muda("equipSlot", e.target.value as EquipSlot)}>
          {SLOTS_DO_EDITOR.map((s) => <option key={s} value={s}>{s === "none" ? "Só na mochila" : EQUIP_SLOT_LABEL[s]}</option>)}
        </select>
      </Campo>
      <Campo titulo="Preço">
        <input className={campo} placeholder="ex.: 300 T$" maxLength={30} value={valor.price} onChange={(e) => muda("price", e.target.value)} />
      </Campo>
      <div className="grid grid-cols-2 gap-3">
        <Campo titulo="Peso (kg)">
          <input type="number" className={campo} min={0} step={0.5} value={valor.weight} onChange={(e) => muda("weight", Number(e.target.value) || 0)} />
        </Campo>
        <Campo titulo="Espaços">
          <NumeroOuVazio rotuloAcessivel="Espaços" valor={valor.spaces} min={0} onChange={(v) => muda("spaces", v)} />
        </Campo>
      </div>

      {arma && (
        <>
          <Campo titulo="Dano">
            <input className={campo} placeholder="ex.: 1d8 corte" maxLength={30} value={valor.damage} onChange={(e) => muda("damage", e.target.value)} />
          </Campo>
          <Campo titulo="Categoria de arma">
            <select className={campo} value={valor.weaponCategory ?? "simples"} onChange={(e) => muda("weaponCategory", e.target.value as CamposDeItem["weaponCategory"])}>
              <option value="simples">Simples</option>
              <option value="marcial">Marcial</option>
              <option value="exotica">Exótica</option>
              <option value="fogo">De fogo</option>
            </select>
          </Campo>
          <div className="grid grid-cols-2 gap-3">
            <Campo titulo="Margem de ameaça">
              <NumeroOuVazio rotuloAcessivel="Margem de ameaça" valor={valor.critMargin} min={2} max={20} onChange={(v) => muda("critMargin", v)} />
            </Campo>
            <Campo titulo="Multiplicador">
              <NumeroOuVazio rotuloAcessivel="Multiplicador de crítico" valor={valor.critMultiplier} min={2} max={6} onChange={(v) => muda("critMultiplier", v)} />
            </Campo>
          </div>
        </>
      )}

      {protecao && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <Campo titulo="Bônus na Defesa">
              <NumeroOuVazio rotuloAcessivel="Bônus na Defesa" valor={valor.defenseBonus} min={0} max={30} onChange={(v) => muda("defenseBonus", v)} />
            </Campo>
            <Campo titulo="Penalidade">
              <NumeroOuVazio rotuloAcessivel="Penalidade de armadura" valor={valor.armorPenalty} min={0} max={20} onChange={(v) => muda("armorPenalty", v)} />
            </Campo>
          </div>
          {valor.category === "armor" && (
            <Campo titulo="Tipo de armadura">
              <select className={campo} value={valor.armorCategory} onChange={(e) => muda("armorCategory", e.target.value as "leve" | "pesada")}>
                <option value="leve">Leve</option>
                <option value="pesada">Pesada</option>
              </select>
            </Campo>
          )}
        </>
      )}

      {arma && (
        <fieldset className="flex flex-col gap-1 sm:col-span-2">
          <legend className={rotulo}>Características</legend>
          <div className="flex flex-wrap gap-2">
            {ITEM_TRAITS.map((t) => {
              const marcada = valor.traits.includes(t.id);
              return (
                <label key={t.id} title={t.description} className={`cursor-pointer rounded-full border px-3 py-1 text-xs transition-colors ${marcada ? "border-brand bg-brand/10 text-brand" : "border-line text-inkSoft hover:border-brand/40"}`}>
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={marcada}
                    onChange={() => muda("traits", marcada ? valor.traits.filter((x) => x !== t.id) : [...valor.traits, t.id])}
                  />
                  {t.name}
                </label>
              );
            })}
          </div>
        </fieldset>
      )}
    </div>
  );
}

// ─── O editor ───────────────────────────────────────────────────

export function EditorDaForja({
  id,
  userId,
  inicial,
  herois,
}: {
  /** Ausente = criando. */
  id?: string;
  userId: string;
  inicial: RascunhoDaForja;
  herois: { id: string; name: string; level: number }[];
}) {
  const router = useRouter();
  const [r, setR] = useState<RascunhoDaForja>(inicial);
  const [salvando, setSalvando] = useState(false);
  const [erroAoSalvar, setErroAoSalvar] = useState<string | null>(null);
  const [tentouSalvar, setTentouSalvar] = useState(false);

  const verificacao = useMemo(() => verificarRascunho(r, id), [r, id]);
  const muda = <K extends keyof RascunhoDaForja>(k: K, v: RascunhoDaForja[K]) => setR((atual) => ({ ...atual, [k]: v }));
  const tipo = r.kind === "poder" ? "poder" : "item";

  async function salvar() {
    setTentouSalvar(true);
    if (verificacao.problemas.length) return;
    setSalvando(true);
    setErroAoSalvar(null);
    try {
      const g = paraGravar(r);
      if (id) await atualizarNaForja(id, g);
      else await criarNaForja(userId, g);
      router.push("/forja/minha");
      router.refresh();
    } catch (e) {
      registrarFalha("forja: salvar", e, { id });
      setErroAoSalvar("Não deu pra salvar agora. Seu rascunho continua aqui — tente de novo em instantes.");
      setSalvando(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="flex flex-col gap-6">
        <section className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4">
          <Campo titulo="Nome">
            <input className={campo} maxLength={NOME_MAX} value={r.name} onChange={(e) => muda("name", e.target.value)} placeholder={tipo === "poder" ? "ex.: Pele de Pedra" : "ex.: Lâmina do Vento"} />
          </Campo>
          <Campo titulo="Descrição" dica={`${r.description.length}/${DESCRICAO_MAX}`}>
            <textarea className={`${campo} min-h-28`} maxLength={DESCRICAO_MAX} value={r.description} onChange={(e) => muda("description", e.target.value)} placeholder="O que é, de onde vem, como funciona na mesa." />
          </Campo>

          {r.kind === "poder" ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <Campo titulo="Categoria">
                  <select className={campo} value={r.category} onChange={(e) => muda("category", e.target.value as CategoriaDePoder)}>
                    {CATEGORIAS_DE_PODER.map((c) => <option key={c} value={c}>{ROTULO_DA_CATEGORIA_DE_PODER[c]}</option>)}
                  </select>
                </Campo>
                <div className="flex flex-col justify-end gap-2">
                  <label className="flex items-center gap-2 text-sm text-ink">
                    <input type="checkbox" checked={r.ativo} onChange={(e) => muda("ativo", e.target.checked)} />
                    Ativo (liga e desliga na ficha, como Fúria)
                  </label>
                  <label className="flex items-center gap-2 text-sm text-ink">
                    <input type="checkbox" checked={r.repetivel} onChange={(e) => muda("repetivel", e.target.checked)} />
                    Pode ser escolhido mais de uma vez
                  </label>
                </div>
              </div>
              <PreRequisitos valor={r.prerequisites} onChange={(p) => muda("prerequisites", p)} />
            </>
          ) : (
            <CamposDoItem valor={r.item} onChange={(it) => muda("item", it)} />
          )}
        </section>

        <section className="rounded-2xl border border-line bg-surface p-4">
          <EfeitosDaForja valor={r.grants} onChange={(g) => muda("grants", g)} />
        </section>
      </div>

      <aside className="flex flex-col gap-4 lg:sticky lg:top-20 lg:self-start">
        <PreviaDaForja conteudo={verificacao.conteudo} herois={herois} />

        {verificacao.problemas.length > 0 && (tentouSalvar || r.grants.length > 0 || r.name.trim()) && (
          <section aria-live="polite" className="rounded-2xl border border-alert2/30 bg-alert2/10 p-4">
            <h2 className="text-sm font-semibold text-alert2">Antes de salvar</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-alert2">
              {verificacao.problemas.map((p, i) => <li key={i}>{p}</li>)}
            </ul>
          </section>
        )}

        {erroAoSalvar && <p className="rounded-lg border border-alert2/30 bg-alert2/10 px-3 py-2 text-sm text-alert2">{erroAoSalvar}</p>}

        <button
          type="button"
          onClick={salvar}
          disabled={salvando}
          className="rounded-full bg-brand px-5 py-3 font-sans text-sm font-bold text-insetInk transition-colors hover:bg-brandDark disabled:opacity-50"
        >
          {salvando ? "Salvando…" : id ? "Salvar alterações" : `Forjar ${tipo}`}
        </button>
        {id && (
          <p className="text-xs text-inkSoft">
            Fichas que já têm este {tipo} guardam a versão delas; ao salvar, elas passam a ver que existe uma versão nova.
          </p>
        )}
      </aside>
    </div>
  );
}
