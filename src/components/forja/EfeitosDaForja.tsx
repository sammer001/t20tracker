"use client";

// ============================================================
// EFEITOS DA FORJA — formulário guiado + modo avançado (JSON)
// ============================================================
// A fonte da verdade é a lista crua de grants (`valor`). O formulário mostra
// como campos o que ele reconhece (lib/forja/efeitos.ts) e o resto como
// "efeito avançado"; o modo JSON edita a lista inteira. Não há modelo
// intermediário, então alternar entre os dois nunca perde nada.

import { useState } from "react";
import { Plus, Trash2, Braces } from "lucide-react";
import {
  CONDICOES,
  GRUPOS_DE_ARMA,
  MODOS_DE_DESLOCAMENTO,
  SENTIDOS,
  TIPOS_DE_DANO,
  TIPOS_GUIADOS,
  efeitoNovo,
  gravarEfeitoGuiado,
  lerEfeitoGuiado,
  type CondicaoSimples,
  type EfeitoGuiado,
  type TipoGuiado,
} from "@/lib/forja/efeitos";
import { SKILLS, ATTR_FULL } from "@/lib/constants/skills";
import { PROFICIENCIES } from "@/lib/constants/proficiencies";
import { ALL_SKILLS, type AttrKey, type Grant } from "@/types/grants";
import { campo, campoBase, rotulo } from "./estilos";

const ROTULO_DO_TIPO = Object.fromEntries(TIPOS_GUIADOS.map((t) => [t.tipo, t.rotulo])) as Record<TipoGuiado, string>;
const ATRIBUTOS = Object.entries(ATTR_FULL) as [AttrKey, string][];

function Numero({ valor, onChange, min = -20, max = 100, rotuloAcessivel }: {
  valor: number; onChange: (n: number) => void; min?: number; max?: number; rotuloAcessivel: string;
}) {
  return (
    <input
      type="number"
      inputMode="numeric"
      aria-label={rotuloAcessivel}
      className={`${campoBase} w-20`}
      value={Number.isFinite(valor) ? valor : 0}
      min={min}
      max={max}
      onChange={(e) => onChange(e.target.value === "" ? 0 : Number(e.target.value))}
    />
  );
}

function Opcoes<T extends string>({ valor, opcoes, onChange, rotuloAcessivel }: {
  valor: T; opcoes: { valor: T; rotulo: string }[]; onChange: (v: T) => void; rotuloAcessivel: string;
}) {
  return (
    <select aria-label={rotuloAcessivel} className={`${campoBase} w-auto`} value={valor} onChange={(e) => onChange(e.target.value as T)}>
      {opcoes.map((o) => <option key={o.valor} value={o.valor}>{o.rotulo}</option>)}
    </select>
  );
}

const PERICIAS = SKILLS.map((s) => ({ valor: s.name, rotulo: s.name }));

// Campos de um efeito guiado. Cada caso devolve o grant novo inteiro — nada de
// mutação: a lista de efeitos é estado do React.
function CamposDoEfeito({ g, onChange }: { g: Grant; onChange: (g: Grant) => void }) {
  switch (g.type) {
    case "attribute":
      return (
        <>
          <Opcoes rotuloAcessivel="Atributo" valor={g.attr} opcoes={ATRIBUTOS.map(([valor, rotulo]) => ({ valor, rotulo }))} onChange={(attr) => onChange({ ...g, attr })} />
          <Numero rotuloAcessivel="Valor" valor={g.value} min={-5} max={10} onChange={(value) => onChange({ ...g, value })} />
        </>
      );
    case "skillBonus":
      return (
        <>
          <Opcoes
            rotuloAcessivel="Perícia"
            valor={g.skill}
            opcoes={[{ valor: ALL_SKILLS, rotulo: "todas as perícias" }, ...PERICIAS]}
            onChange={(skill) => onChange({ ...g, skill })}
          />
          <Numero rotuloAcessivel="Bônus" valor={typeof g.value === "number" ? g.value : 0} onChange={(value) => onChange({ ...g, value })} />
        </>
      );
    case "skill":
      return <Opcoes rotuloAcessivel="Perícia" valor={g.skill} opcoes={PERICIAS} onChange={(skill) => onChange({ ...g, skill })} />;
    case "defense":
    case "pv":
    case "pm":
      return <Numero rotuloAcessivel="Valor" valor={typeof g.value === "number" ? g.value : 0} onChange={(value) => onChange({ ...g, value })} />;
    case "resistance":
      return (
        <>
          <Opcoes rotuloAcessivel="Tipo de dano" valor={g.damageType} opcoes={TIPOS_DE_DANO} onChange={(damageType) => onChange({ ...g, damageType })} />
          <Numero rotuloAcessivel="Valor" valor={typeof g.value === "number" ? g.value : 0} min={0} onChange={(value) => onChange({ ...g, value })} />
        </>
      );
    case "movement":
      return (
        <>
          <Opcoes rotuloAcessivel="Modo" valor={g.mode} opcoes={MODOS_DE_DESLOCAMENTO} onChange={(mode) => onChange({ ...g, mode })} />
          <Numero rotuloAcessivel="Metros" valor={g.value} min={-30} max={60} onChange={(value) => onChange({ ...g, value })} />
          <span className="text-sm text-inkSoft">m</span>
        </>
      );
    case "attackBonus":
    case "damageBonus": {
      const flat = "flat" in g.source ? g.source.flat : 0;
      return (
        <>
          <Numero rotuloAcessivel="Bônus" valor={flat} onChange={(n) => onChange({ ...g, source: { flat: n } })} />
          <Opcoes
            rotuloAcessivel="Armas"
            valor={g.weaponGroup ?? ""}
            opcoes={GRUPOS_DE_ARMA}
            onChange={(grupo) => {
              const { weaponGroup, ...resto } = g;
              void weaponGroup;
              onChange(grupo ? { ...resto, weaponGroup: grupo } : resto);
            }}
          />
        </>
      );
    }
    case "sense":
      return <Opcoes rotuloAcessivel="Sentido" valor={g.sense} opcoes={SENTIDOS} onChange={(sense) => onChange({ ...g, sense })} />;
    case "proficiency":
      return (
        <Opcoes
          rotuloAcessivel="Proficiência"
          valor={g.proficiencyId}
          opcoes={PROFICIENCIES.map((p) => ({ valor: p.id, rotulo: p.name }))}
          onChange={(proficiencyId) => onChange({ ...g, proficiencyId })}
        />
      );
    default:
      return null;
  }
}

function CampoDaCondicao({ condicao, onChange }: { condicao: CondicaoSimples | null; onChange: (c: CondicaoSimples | null) => void }) {
  const tipo = condicao?.tipo ?? "sempre";
  return (
    <div className="flex flex-wrap items-center gap-2">
      <select
        aria-label="Quando vale"
        className={`${campoBase} w-auto`}
        value={tipo}
        onChange={(e) => {
          const t = e.target.value;
          if (t === "sempre") return onChange(null);
          if (t === "nivel") return onChange({ tipo: "nivel", valor: 5 });
          if (t === "atributo") return onChange({ tipo: "atributo", attr: "str", valor: 2 });
          onChange({ tipo: t as "escudo" | "armadura" | "sem-armadura" });
        }}
      >
        <option value="sempre">sempre</option>
        {CONDICOES.map((c) => <option key={c.tipo} value={c.tipo}>só {c.rotulo}</option>)}
      </select>
      {condicao?.tipo === "nivel" && (
        <Numero rotuloAcessivel="Nível mínimo" valor={condicao.valor} min={1} max={20} onChange={(valor) => onChange({ ...condicao, valor })} />
      )}
      {condicao?.tipo === "atributo" && (
        <>
          <Opcoes rotuloAcessivel="Atributo" valor={condicao.attr} opcoes={ATRIBUTOS.map(([valor, rotulo]) => ({ valor, rotulo }))} onChange={(attr) => onChange({ ...condicao, attr })} />
          <Numero rotuloAcessivel="Mínimo" valor={condicao.valor} min={-5} max={10} onChange={(valor) => onChange({ ...condicao, valor })} />
        </>
      )}
    </div>
  );
}

export function EfeitosDaForja({ valor, onChange }: { valor: unknown[]; onChange: (grants: unknown[]) => void }) {
  const [modoJson, setModoJson] = useState(false);
  const [texto, setTexto] = useState("");
  const [erroJson, setErroJson] = useState<string | null>(null);
  const [novo, setNovo] = useState<TipoGuiado>("skillBonus");

  function abrirJson() {
    setTexto(JSON.stringify(valor, null, 2));
    setErroJson(null);
    setModoJson(true);
  }

  function editarJson(t: string) {
    setTexto(t);
    try {
      const lido: unknown = JSON.parse(t);
      if (!Array.isArray(lido)) {
        setErroJson("O JSON precisa ser uma lista: [ {…}, {…} ].");
        return;
      }
      setErroJson(null);
      onChange(lido);
    } catch (e) {
      setErroJson(`JSON inválido: ${(e as Error).message}`);
    }
  }

  const trocar = (i: number, g: unknown) => onChange(valor.map((x, j) => (j === i ? g : x)));
  const remover = (i: number) => onChange(valor.filter((_, j) => j !== i));

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-serif text-lg font-bold text-ink">Efeitos</h2>
        <button
          type="button"
          onClick={() => (modoJson ? setModoJson(false) : abrirJson())}
          className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-xs font-semibold text-inkSoft transition-colors hover:border-brand/40 hover:text-brand"
        >
          <Braces className="h-3.5 w-3.5" aria-hidden />
          {modoJson ? "Voltar ao formulário" : "Modo avançado (JSON)"}
        </button>
      </div>

      {modoJson ? (
        <div className="flex flex-col gap-2">
          <p className="text-xs text-inkSoft">
            A lista de efeitos no formato do motor. Tudo o que o motor entende pode ser escrito aqui — escala por nível,
            por atributo, condições compostas. Os erros aparecem abaixo, com o caminho.
          </p>
          <textarea
            aria-label="Efeitos em JSON"
            spellCheck={false}
            className={`${campo} min-h-64 font-mono text-xs`}
            value={texto}
            onChange={(e) => editarJson(e.target.value)}
          />
          {erroJson && <p className="text-sm text-alert2">{erroJson}</p>}
        </div>
      ) : (
        <>
          {valor.length === 0 && (
            <p className="rounded-lg border border-dashed border-line p-3 text-sm text-inkSoft">
              Nenhum efeito ainda. Um poder sem efeito ainda vale como texto na ficha — mas o motor não calcula nada.
            </p>
          )}
          <ul className="flex flex-col gap-2">
            {valor.map((g, i) => {
              const guiado = lerEfeitoGuiado(g);
              return (
                <li key={i} className="flex flex-col gap-2 rounded-xl border border-line bg-canvas p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-inkSoft">
                      {guiado ? ROTULO_DO_TIPO[guiado.grant.type as TipoGuiado] : "Efeito avançado"}
                    </span>
                    <button
                      type="button"
                      aria-label="Remover efeito"
                      onClick={() => remover(i)}
                      className="rounded p-1 text-inkSoft transition-colors hover:text-alert2"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden />
                    </button>
                  </div>
                  {guiado ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <CamposDoEfeito
                        g={guiado.grant}
                        onChange={(grant) => trocar(i, gravarEfeitoGuiado({ ...guiado, grant } satisfies EfeitoGuiado))}
                      />
                      <CampoDaCondicao
                        condicao={guiado.condicao}
                        onChange={(condicao) => trocar(i, gravarEfeitoGuiado({ ...guiado, condicao }))}
                      />
                    </div>
                  ) : (
                    <pre className="overflow-x-auto whitespace-pre-wrap break-all font-mono text-xs text-ink">
                      {JSON.stringify(g)}
                    </pre>
                  )}
                </li>
              );
            })}
          </ul>
          <div className="flex flex-wrap items-center gap-2">
            <label className={rotulo} htmlFor="forja-novo-efeito">Adicionar</label>
            <select id="forja-novo-efeito" className={`${campoBase} w-auto`} value={novo} onChange={(e) => setNovo(e.target.value as TipoGuiado)}>
              {TIPOS_GUIADOS.map((t) => <option key={t.tipo} value={t.tipo}>{t.rotulo}</option>)}
            </select>
            <button
              type="button"
              onClick={() => onChange([...valor, efeitoNovo(novo)])}
              className="inline-flex items-center gap-1 rounded-lg bg-brand px-3 py-2 text-sm font-semibold text-insetInk transition-opacity hover:opacity-90"
            >
              <Plus className="h-4 w-4" aria-hidden /> Efeito
            </button>
          </div>
        </>
      )}
    </section>
  );
}
