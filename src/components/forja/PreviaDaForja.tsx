"use client";

// ============================================================
// PRÉVIA DA FORJA — antes/depois num herói de verdade
// ============================================================
// O herói escolhido vem de GET /api/characters/[id] (só os do próprio
// usuário); o cálculo roda aqui, no navegador, pelo mesmo motor da ficha
// (lib/forja/previa.ts). Sem herói, vale o de exemplo.

import { useEffect, useMemo, useState } from "react";
import { heroiDeExemplo, previa, type ConteudoDaPrevia, type HeroiParaPrevia } from "@/lib/forja/previa";
import { registrarFalha } from "@/lib/log";
import { campoBase, rotulo } from "./estilos";

const EXEMPLO = "exemplo";

export function PreviaDaForja({
  conteudo,
  herois,
}: {
  /** null = o rascunho ainda tem problemas que impedem a leitura. */
  conteudo: ConteudoDaPrevia | null;
  herois: { id: string; name: string; level: number }[];
}) {
  const [escolhido, setEscolhido] = useState(EXEMPLO);
  const [heroi, setHeroi] = useState<HeroiParaPrevia | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const exemplo = useMemo(() => heroiDeExemplo(), []);

  useEffect(() => {
    if (escolhido === EXEMPLO) return;
    let vivo = true;
    fetch(`/api/characters/${escolhido}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((dados: HeroiParaPrevia) => {
        if (!vivo) return;
        setHeroi(dados);
        setErro(null);
      })
      .catch((e) => {
        if (!vivo) return;
        registrarFalha("forja: herói da prévia", e, { escolhido });
        setErro("Não deu pra carregar esse herói. A prévia segue com o herói de exemplo.");
        setHeroi(null);
      });
    return () => {
      vivo = false;
    };
  }, [escolhido]);

  const base = escolhido === EXEMPLO || !heroi ? exemplo : heroi;
  const carregando = escolhido !== EXEMPLO && !heroi && !erro;

  const resultado = useMemo(() => {
    if (!conteudo) return null;
    try {
      return previa(base, conteudo);
    } catch (e) {
      // O motor não lança com dado ruim; se lançar, é bug nosso — a prévia
      // some, o editor continua funcionando.
      registrarFalha("forja: prévia", e);
      return null;
    }
  }, [base, conteudo]);

  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-serif text-lg font-bold text-ink">Prévia</h2>
        <label className="flex items-center gap-2">
          <span className={rotulo}>em</span>
          <select
            aria-label="Herói da prévia"
            className={`${campoBase} w-auto`}
            value={escolhido}
            onChange={(e) => {
              setHeroi(null);
              setErro(null);
              setEscolhido(e.target.value);
            }}
          >
            <option value={EXEMPLO}>Herói de exemplo (Guerreiro nv 5)</option>
            {herois.map((h) => (
              <option key={h.id} value={h.id}>{h.name} (nv {h.level})</option>
            ))}
          </select>
        </label>
      </div>

      {erro && <p className="text-sm text-alert2">{erro}</p>}

      {!conteudo ? (
        <p className="text-sm text-inkSoft">Corrija os problemas acima para ver o efeito na ficha.</p>
      ) : carregando ? (
        <p className="text-sm text-inkSoft">Carregando o herói…</p>
      ) : !resultado ? (
        <p className="text-sm text-inkSoft">Não foi possível calcular a prévia para este herói.</p>
      ) : resultado.diferencas.length === 0 ? (
        <p className="text-sm text-inkSoft">
          Nenhum número da ficha muda
          {conteudo.kind === "item" ? " com o item equipado" : ""}. Efeitos com condição só aparecem quando a condição vale
          para o herói.
        </p>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide text-inkSoft">
              <th className="py-1 font-semibold"> </th>
              <th className="py-1 font-semibold">Antes</th>
              <th className="py-1 font-semibold">Depois</th>
            </tr>
          </thead>
          <tbody>
            {resultado.diferencas.map((d) => (
              <tr key={d.rotulo} className="border-t border-line">
                <td className="py-1.5 font-medium text-ink">{d.rotulo}</td>
                <td className="py-1.5 text-inkSoft">{d.antes}</td>
                <td className="py-1.5 font-semibold text-brand">{d.depois}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {resultado && resultado.escolhasNovas > 0 && (
        <p className="text-xs text-inkSoft">
          Abre {resultado.escolhasNovas} escolha{resultado.escolhasNovas > 1 ? "s" : ""} nova{resultado.escolhasNovas > 1 ? "s" : ""} na ficha.
        </p>
      )}
      {conteudo?.kind === "item" && conteudo.valor.equipSlot !== "none" && (
        <p className="text-xs text-inkSoft">Na prévia, o item vai equipado no lugar do que o herói estiver usando nesse espaço.</p>
      )}
    </section>
  );
}
