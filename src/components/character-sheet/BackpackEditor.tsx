"use client";

import { useMemo, useState } from "react";
import { useCharacterStore } from "../../store/character-store";
import { usePersistCreation } from "./usePersistCreation";
import {
  CATEGORY_LABEL,
  CREATION_ITEMS,
  makeInstanceId,
  type CreationItem,
  type CreationItemDef,
  type ItemCategory,
} from "../../lib/constants/items";
import { matchesQuery } from "../../lib/ui/choiceSearch";
import { SelectionDrawer } from "../ui/SelectionDrawer";
import { useSheetReadOnly } from "./sheetMode";
import { useForjaDaFicha } from "../forja/useForjaDaFicha";
import { aprovacaoDaCopia, disponiveis } from "../../lib/forja/naFicha";
import { lerItemDaForja } from "../../lib/forja/schemas";
import type { ReferenciaDaForja } from "../../types/forja";

// ============================================================
// ADICIONAR ITEM À MOCHILA — depois da criação
// ============================================================
//
// Até aqui a mochila só recebia item por três caminhos: o kit inicial, um
// grant (origem, Grimório do Mago) e a loja da mesa. Quem chega com a ficha
// FECHADA no papel — que é o caminho de quem está migrando pro app — não passa
// por nenhum dos três e ficava sem como lançar o que já carrega.
//
// O catálogo continua sendo a fonte da mecânica (peso, dano, defesa, traits,
// grants): item do livro entra como a definição de verdade, não como texto.
// Para o que não existe no catálogo (relíquia do mestre, suplemento que ainda
// não cadastramos) há o item personalizado, cuja definição é serializada junto
// da ficha — ver customDef em creationState.ts.

const CATEGORIAS: ItemCategory[] = ["weapon", "armor", "shield", "gear"];

// Mesma razão do drawer de extras: o catálogo tem ~180 itens e a lista inteira
// no DOM não ajuda ninguém — a busca é que é o caminho normal.
const MAX_VISIBLE = 40;

export function AddBackpackItemButton() {
  const readOnly = useSheetReadOnly();
  const addInventoryItem = useCharacterStore((s) => s.addInventoryItem);
  const creationInventory = useCharacterStore((s) => s.creationInventory);
  const { persist, state: saveState } = usePersistCreation();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  // "forja" é uma origem, não uma categoria: as criações da Forja e as
  // aprovadas nas mesas do herói.
  const [categoria, setCategoria] = useState<ItemCategory | "forja" | null>(null);
  const forja = useForjaDaFicha();
  const [novo, setNovo] = useState(false);
  // Último item adicionado: no celular a mochila fica atrás do drawer, então
  // sem isto não há sinal nenhum de que o toque fez alguma coisa.
  const [ultimo, setUltimo] = useState<string | null>(null);

  function adicionar(def: CreationItemDef, custom = false, daForja?: ReferenciaDaForja) {
    const item: CreationItem = {
      ...def,
      instanceId: makeInstanceId(def.name),
      ...(custom || daForja ? { custom: true } : {}),
      ...(daForja ? { forja: daForja } : {}),
    };
    addInventoryItem(item);
    setUltimo(def.name);
    void persist();
  }

  // Quantas cópias de cada item do catálogo já estão na mochila — some no card,
  // pra saber que o segundo toque criou a segunda poção e não repetiu a mesma.
  const contagem = useMemo(() => {
    const m = new Map<string, number>();
    for (const i of creationInventory) m.set(i.name, (m.get(i.name) ?? 0) + 1);
    return m;
  }, [creationInventory]);

  // Itens da Forja já lidos pelo mesmo leitor da ficha: o que entra na
  // mochila é a definição validada, copiada com a versão.
  const daForja = useMemo(() => {
    const comMesa = forja.dados.mesasDoHeroi.length > 0;
    return disponiveis(forja.dados, "item").flatMap((c) => {
      const { valor } = lerItemDaForja({ id: c.id, name: c.name, description: c.description, payload: c.payload });
      if (!valor) return [];
      const aprovado = aprovacaoDaCopia(forja.dados, c.id, c.version) === "aprovado";
      const nota = !c.meu ? "aprovado na mesa" : !comMesa ? "criação sua" : aprovado ? "sua · aprovada na mesa" : "sua · ainda não aprovada na mesa";
      return [{ def: valor, ref: { id: c.id, version: c.version }, nota }];
    });
  }, [forja.dados]);

  const resultados = useMemo(() => {
    if (categoria === "forja") return [];
    return Object.values(CREATION_ITEMS)
      .filter((d) => (categoria ? d.category === categoria : CATEGORIAS.includes(d.category)))
      .filter((d) => matchesQuery(d.name, query))
      .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))
      .slice(0, MAX_VISIBLE);
  }, [query, categoria]);

  if (readOnly) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setQuery("");
          setNovo(false);
          setOpen(true);
        }}
        className="inline-flex min-h-11 items-center px-1 text-[11px] font-sans font-semibold text-brand hover:text-brandDark underline underline-offset-2"
      >
        + Adicionar item
      </button>

      <SelectionDrawer
        open={open}
        onClose={() => setOpen(false)}
        title="Adicionar à mochila"
        footer={
          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] font-sans text-inkSoft truncate">
              {saveState === "saving"
                ? "Salvando…"
                : saveState === "error"
                ? "Erro ao salvar"
                : ultimo
                ? `${ultimo} na mochila`
                : `${creationInventory.length} ${
                    creationInventory.length === 1 ? "item" : "itens"
                  } no inventário`}
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="min-h-11 shrink-0 px-5 bg-brand text-surface font-bold rounded-xl font-serif text-sm tracking-wide transition-all hover:bg-brandDark"
            >
              Concluído
            </button>
          </div>
        }
      >
        {novo ? (
          <CustomItemForm
            onCancel={() => setNovo(false)}
            onCreate={(def) => {
              adicionar(def, true);
              setNovo(false);
            }}
          />
        ) : (
          <>
            <p className="text-[11px] font-sans text-inkSoft leading-relaxed mb-3">
              Cada toque põe uma cópia na mochila. O peso e a carga entram na
              conta na hora; equipar continua sendo pelo boneco.
            </p>

            <div className="flex flex-wrap gap-1.5 mb-3" role="group" aria-label="Filtrar por categoria">
              <FiltroChip ativo={categoria === null} onClick={() => setCategoria(null)}>
                Todos
              </FiltroChip>
              {CATEGORIAS.map((c) => (
                <FiltroChip key={c} ativo={categoria === c} onClick={() => setCategoria(c)}>
                  {CATEGORY_LABEL[c]}
                </FiltroChip>
              ))}
              <FiltroChip ativo={categoria === "forja"} onClick={() => setCategoria("forja")}>
                Da Forja
              </FiltroChip>
            </div>

            {/* 16px de fonte no mobile: abaixo disso o Safari do iPhone dá zoom
                ao focar o campo e a lista sai do enquadramento. */}
            <div className="relative mb-3">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-inkSoft text-xs pointer-events-none select-none">
                ⌕
              </span>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="buscar item pelo nome…"
                aria-label="buscar item do catálogo"
                className="w-full bg-surface border border-line text-ink placeholder-inkSoft rounded-lg pl-7 pr-3 py-2.5 text-base sm:text-sm font-sans focus:border-brand focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              {categoria === "forja" &&
                daForja
                  .filter((f) => matchesQuery(f.def.name, query))
                  .map((f) => (
                    <CatalogRow
                      key={f.ref.id}
                      def={f.def}
                      nota={f.nota}
                      quantidade={contagem.get(f.def.name) ?? 0}
                      onAdd={() => adicionar(f.def, true, f.ref)}
                    />
                  ))}
              {categoria === "forja" && daForja.length === 0 && (
                <p className="text-[11px] font-sans text-inkSoft px-1 py-2">
                  {forja.status === "carregando"
                    ? "Carregando a Forja…"
                    : forja.status === "erro"
                    ? "Não deu pra carregar a Forja agora."
                    : <>Nenhum item forjado ainda. <a href="/forja/criar?tipo=item" className="font-semibold text-brand underline underline-offset-2">Forjar um item</a></>}
                </p>
              )}
              {resultados.map((def) => (
                <CatalogRow
                  key={def.name}
                  def={def}
                  quantidade={contagem.get(def.name) ?? 0}
                  onAdd={() => adicionar(def)}
                />
              ))}
              {categoria !== "forja" && resultados.length === 0 && (
                <p className="text-[11px] font-sans text-inkSoft italic px-1 py-2">
                  Nada no catálogo com “{query}”. Dá pra cadastrar como item
                  personalizado aqui embaixo.
                </p>
              )}
              {resultados.length === MAX_VISIBLE && (
                <p className="text-[10px] font-sans text-inkSoft px-1 py-2">
                  Mostrando os {MAX_VISIBLE} primeiros — busque pelo nome para achar o resto.
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => setNovo(true)}
              className="mt-4 w-full min-h-11 rounded-xl border border-dashed border-line px-4 text-xs font-sans font-semibold text-inkSoft hover:border-brand hover:text-brand transition-colors"
            >
              + Item personalizado (não está no catálogo)
            </button>
          </>
        )}
      </SelectionDrawer>
    </>
  );
}

function FiltroChip({
  ativo,
  onClick,
  children,
}: {
  ativo: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={ativo}
      onClick={onClick}
      className={`inline-flex min-h-11 items-center px-3.5 rounded-full text-[11px] font-sans font-semibold transition-colors ${
        ativo ? "bg-brand text-surface" : "border border-line text-inkSoft hover:text-ink"
      }`}
    >
      {children}
    </button>
  );
}

function CatalogRow({
  def,
  quantidade,
  nota,
  onAdd,
}: {
  def: CreationItemDef;
  quantidade: number;
  /** De onde veio (itens da Forja): "criação sua", "aprovado na mesa"… */
  nota?: string;
  onAdd: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onAdd}
      className="w-full text-left rounded-lg border border-line bg-surface px-3 py-2.5 hover:border-brand transition-colors"
    >
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-sm font-sans font-semibold text-ink truncate">
          {def.name}
          {quantidade > 0 && (
            <span className="ml-1.5 text-[10px] font-normal text-brand">×{quantidade}</span>
          )}
        </span>
        <span className="text-[9px] font-sans uppercase tracking-wider text-inkSoft shrink-0">
          {CATEGORY_LABEL[def.category]}
        </span>
      </div>
      <p className="text-[10px] font-sans text-inkSoft mt-0.5">
        {def.weight} kg · {def.price}
        {def.damage ? ` · ${def.damage}` : ""}
        {def.defenseBonus ? ` · +${def.defenseBonus} DEF` : ""}
        {def.spaces && def.spaces !== 1 ? ` · ${def.spaces} espaços` : ""}
      </p>
      {nota && <p className="text-[10px] font-sans font-semibold text-brand mt-0.5">Forja · {nota}</p>}
    </button>
  );
}

// ─── Item fora do catálogo ────────────────────────────────────
// Só o que a ficha precisa pra tratá-lo como item de verdade: nome, categoria,
// espaços de carga e peso. Sem dano/defesa de propósito — item que dá bônus
// mecânico é conteúdo de catálogo (senão o motor passa a depender de número
// digitado à mão, e ninguém consegue auditar de onde veio a Defesa).

function CustomItemForm({
  onCancel,
  onCreate,
}: {
  onCancel: () => void;
  onCreate: (def: CreationItemDef) => void;
}) {
  const [nome, setNome] = useState("");
  const [categoria, setCategoria] = useState<ItemCategory>("gear");
  const [espacos, setEspacos] = useState(1);
  const [peso, setPeso] = useState(0);
  const [descricao, setDescricao] = useState("");

  const nomeOk = nome.trim().length > 0;

  function criar() {
    if (!nomeOk) return;
    onCreate({
      name: nome.trim(),
      category: categoria,
      weight: Number.isFinite(peso) ? Math.max(0, peso) : 0,
      price: "—",
      spaces: Math.max(0, Math.round(espacos)),
      equipSlot: "none",
      description: descricao.trim(),
    });
  }

  return (
    <div className="space-y-4">
      <p className="text-[11px] font-sans text-inkSoft leading-relaxed">
        Para o que não está no catálogo — a relíquia que o mestre deu, o item de
        um suplemento que ainda não cadastramos. Ele vale como item de mochila:
        ocupa carga e aparece na ficha, mas não concede bônus. Item com bônus
        se cria na Forja, onde o efeito é montado e conferido antes de valer.
      </p>

      <label className="block">
        <span className="text-[10px] uppercase tracking-widest text-inkSoft font-sans font-semibold">
          Nome
        </span>
        <input
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          placeholder="Amuleto do Corvo"
          className="mt-1 w-full bg-surface border border-line text-ink placeholder-inkSoft rounded-lg px-3 py-2.5 text-base sm:text-sm font-sans focus:border-brand focus:outline-none"
        />
      </label>

      {/* 2/3 pro tipo: em duas colunas iguais, "Equipamento" era cortado no
          375px e o campo virava adivinhação. */}
      <div className="grid grid-cols-3 gap-3">
        <label className="col-span-2 block">
          <span className="text-[10px] uppercase tracking-widest text-inkSoft font-sans font-semibold">
            Tipo
          </span>
          <select
            value={categoria}
            onChange={(e) => setCategoria(e.target.value as ItemCategory)}
            className="mt-1 w-full min-h-11 bg-surface border border-line text-ink rounded-lg px-3 py-2.5 text-base sm:text-sm font-sans focus:border-brand focus:outline-none"
          >
            {CATEGORIAS.map((c) => (
              <option key={c} value={c}>
                {CATEGORY_LABEL[c]}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="text-[10px] uppercase tracking-widest text-inkSoft font-sans font-semibold">
            Espaços
          </span>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            max={20}
            value={espacos}
            onChange={(e) => setEspacos(Number(e.target.value))}
            className="mt-1 w-full bg-surface border border-line text-ink rounded-lg px-3 py-2.5 text-base sm:text-sm font-sans focus:border-brand focus:outline-none"
          />
        </label>
      </div>

      <label className="block">
        <span className="text-[10px] uppercase tracking-widest text-inkSoft font-sans font-semibold">
          Peso (kg)
        </span>
        <input
          type="number"
          inputMode="decimal"
          min={0}
          step={0.1}
          value={peso}
          onChange={(e) => setPeso(Number(e.target.value))}
          className="mt-1 w-full bg-surface border border-line text-ink rounded-lg px-3 py-2.5 text-base sm:text-sm font-sans focus:border-brand focus:outline-none"
        />
      </label>

      <label className="block">
        <span className="text-[10px] uppercase tracking-widest text-inkSoft font-sans font-semibold">
          Descrição (opcional)
        </span>
        <textarea
          value={descricao}
          onChange={(e) => setDescricao(e.target.value)}
          rows={3}
          placeholder="O que ele é, o que faz na mesa…"
          className="mt-1 w-full bg-surface border border-line text-ink placeholder-inkSoft rounded-lg px-3 py-2.5 text-base sm:text-sm font-sans focus:border-brand focus:outline-none"
        />
      </label>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="min-h-11 flex-1 rounded-xl border border-line px-4 text-xs font-sans font-semibold text-inkSoft hover:text-ink hover:border-ink transition-colors"
        >
          Voltar ao catálogo
        </button>
        <button
          type="button"
          onClick={criar}
          disabled={!nomeOk}
          className="min-h-11 flex-1 rounded-xl bg-brand px-4 text-sm font-serif font-bold text-surface transition-all hover:bg-brandDark disabled:opacity-35 disabled:cursor-not-allowed"
        >
          Adicionar
        </button>
      </div>
    </div>
  );
}
