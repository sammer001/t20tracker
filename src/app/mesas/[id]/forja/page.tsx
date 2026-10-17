"use client";

// ============================================================
// FORJA DA CAMPANHA — propor, aprovar e recusar homebrew na mesa
// ============================================================
// Spec: docs/superpowers/specs/2026-09-30-forja-fase-1-design.md
//
// Todo mundo da mesa vê; o que cada um pode fazer depende do papel:
//   • jogador propõe criações dele e retira as suas;
//   • mestre aprova, recusa, retira qualquer uma — e o que ele mesmo põe na
//     mesa já entra aprovado (forja_propor).
// O gate é o banco (RPCs + RLS); a tela só não oferece o botão que daria erro.

import { use, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Flame, Sparkles, Sword } from "lucide-react";
import { useMesaSala } from "@/components/mesa/MesaSalaProvider";
import { BotaoConfirmar } from "@/components/ui/BotaoConfirmar";
import { carregarForjaDaMesa, decidirNaMesa, proporNaMesa, retirarDaMesa } from "@/lib/forja/api";
import {
  mensagemDoErroDaForja,
  organizarForjaDaMesa,
  paraPropor,
  type CartaoDaForja,
  type ConteudoDaMesa,
  type RelacaoDaMesa,
} from "@/lib/forja/mesa";
import { descreverEfeito } from "@/lib/forja/efeitos";
import { comLimiteDeTempo } from "@/lib/utils/comLimiteDeTempo";
import { registrarFalha } from "@/lib/log";

type Dados = { relacoes: RelacaoDaMesa[]; conteudos: ConteudoDaMesa[]; meus: ConteudoDaMesa[] };

// O que o mestre precisa ler para decidir sem abrir o editor.
function ResumoMecanico({ c }: { c: ConteudoDaMesa }) {
  const p = (c.payload ?? {}) as Record<string, unknown>;
  const efeitos = Array.isArray(p.grants) ? p.grants : [];
  const linhas: string[] = [];
  if (c.kind === "item") {
    if (typeof p.damage === "string" && p.damage) linhas.push(`dano ${p.damage}`);
    if (typeof p.defenseBonus === "number") linhas.push(`+${p.defenseBonus} Defesa`);
    if (typeof p.armorPenalty === "number" && p.armorPenalty) linhas.push(`penalidade ${p.armorPenalty}`);
    if (typeof p.price === "string" && p.price) linhas.push(p.price);
  } else if (p.activation === "active") {
    linhas.push("ativo (liga e desliga na ficha)");
  }
  return (
    <ul className="mt-2 flex flex-wrap gap-1.5">
      {[...linhas, ...efeitos.map(descreverEfeito)].map((t, i) => (
        <li key={i} className="rounded-full border border-line bg-canvas px-2 py-0.5 text-xs text-ink">{t}</li>
      ))}
      {linhas.length + efeitos.length === 0 && <li className="text-xs text-inkSoft">sem efeito mecânico (só texto)</li>}
    </ul>
  );
}

function Cartao({
  cartao,
  ocupado,
  onDecidir,
  onRetirar,
}: {
  cartao: CartaoDaForja;
  ocupado: boolean;
  onDecidir: (aprovar: boolean) => void;
  onRetirar: () => void;
}) {
  const { conteudo: c, relacao: r } = cartao;
  const Icon = c.kind === "poder" ? Sparkles : Sword;
  return (
    <li className="rounded-2xl border border-line bg-surface p-4">
      <div className="flex items-start gap-3">
        <Icon className="mt-1 h-5 w-5 shrink-0 text-brand" strokeWidth={1.5} aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="font-serif text-lg font-bold text-ink">{c.name}</p>
          <p className="text-xs text-inkSoft">
            {c.kind === "poder" ? "Poder" : "Item"} · de {cartao.autor} · versão {c.version}
            {r.status === "aprovado" && r.versaoAprovada !== null && r.versaoAprovada < c.version && ` (aprovada a ${r.versaoAprovada})`}
          </p>
          {cartao.editadoDepoisDeAprovado && (
            <p className="mt-1 text-xs font-semibold text-alert1">
              Editado depois de aprovado — a versão {r.versaoAprovada} continua valendo até o mestre decidir esta.
            </p>
          )}
          {c.description && <p className="mt-2 whitespace-pre-line text-sm text-inkSoft">{c.description}</p>}
          <ResumoMecanico c={c} />
        </div>
      </div>
      {(cartao.podeDecidir || cartao.podeRetirar) && (
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
          {cartao.podeDecidir && r.status !== "aprovado" && (
            <button
              type="button"
              disabled={ocupado}
              onClick={() => onDecidir(true)}
              className="min-h-11 rounded-lg bg-brand px-4 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              Aprovar
            </button>
          )}
          {cartao.podeDecidir && r.status === "proposto" && (
            <button
              type="button"
              disabled={ocupado}
              onClick={() => onDecidir(false)}
              className="min-h-11 rounded-lg border border-line px-4 text-sm text-inkSoft transition-colors hover:border-alert2/40 hover:text-alert2 disabled:opacity-50"
            >
              Recusar
            </button>
          )}
          {cartao.podeRetirar && (
            <BotaoConfirmar
              disabled={ocupado}
              pergunta="Tirar da campanha? Fichas que já usam ficam com a cópia."
              confirmar="Sim, tirar"
              onConfirmar={onRetirar}
              className="min-h-11 rounded-lg px-3 text-sm text-inkSoft transition-colors hover:text-alert2"
            >
              {r.status === "proposto" && !cartao.podeDecidir ? "Retirar proposta" : "Tirar da campanha"}
            </BotaoConfirmar>
          )}
        </div>
      )}
    </li>
  );
}

function Secao({ titulo, vazio, children, quantos }: { titulo: string; vazio?: string; quantos: number; children: React.ReactNode }) {
  if (quantos === 0 && !vazio) return null;
  return (
    <section className="mt-8">
      <h2 className="font-serif text-xl font-bold text-ink">
        {titulo} {quantos > 0 && <span className="text-sm font-normal text-inkSoft">({quantos})</span>}
      </h2>
      {quantos === 0 ? <p className="mt-2 text-sm text-inkSoft">{vazio}</p> : <ul className="mt-3 flex flex-col gap-3">{children}</ul>}
    </section>
  );
}

export default function ForjaDaCampanhaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { mesaId, isMestre, meuUserId, roster, mesa } = useMesaSala();
  const pronta = mesaId === id;
  const arquivada = mesa.status === "archived";

  const [dados, setDados] = useState<Dados | null>(null);
  const [erroAoCarregar, setErroAoCarregar] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [escolhido, setEscolhido] = useState("");

  // Limite de tempo como nas outras telas da mesa: com o Supabase fora do ar
  // a chamada pode não resolver nunca.
  const carregar = useCallback(() => {
    if (!pronta) return;
    setErroAoCarregar(false);
    comLimiteDeTempo(carregarForjaDaMesa(id), 10_000)
      .then(setDados)
      .catch((e) => {
        registrarFalha("mesa/forja: carregar", e, { mesaId: id });
        setErroAoCarregar(true);
      });
  }, [id, pronta]);

  // Busca ao montar e ao trocar de mesa. O setState síncrono é o
  // `setErroAoCarregar(false)` de recomeço — mesmo padrão das notas da mesa.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    carregar();
  }, [carregar]);

  const nomes = useMemo(() => new Map(roster.map((r) => [r.user_id, r.display_name])), [roster]);
  const forja = useMemo(
    () => (dados ? organizarForjaDaMesa({ relacoes: dados.relacoes, conteudos: dados.conteudos, nomes, meuUserId, isMestre }) : null),
    [dados, nomes, meuUserId, isMestre]
  );
  const proponiveis = useMemo(() => (dados ? paraPropor(dados.meus, dados.relacoes) : []), [dados]);

  async function agir(acao: () => Promise<unknown>, sucesso: string) {
    setOcupado(true);
    setAviso(null);
    try {
      await acao();
      setAviso({ tipo: "ok", texto: sucesso });
      carregar();
    } catch (e) {
      registrarFalha("mesa/forja: ação", e, { mesaId: id });
      setAviso({ tipo: "erro", texto: mensagemDoErroDaForja(e) });
    } finally {
      setOcupado(false);
    }
  }

  const escolhidoValido = proponiveis.some((c) => c.id === escolhido) ? escolhido : proponiveis[0]?.id ?? "";

  if (!pronta) {
    return (
      <main className="mx-auto max-w-3xl p-8">
        <p className="rounded-lg border border-line bg-surface2 px-3 py-2 text-sm text-inkSoft">Carregando a mesa…</p>
      </main>
    );
  }

  const cartoes = (lista: CartaoDaForja[]) =>
    lista.map((c) => (
      <Cartao
        key={c.conteudo.id}
        cartao={c}
        ocupado={ocupado}
        onDecidir={(aprovar) =>
          agir(() => decidirNaMesa(id, c.conteudo.id, aprovar), aprovar ? `${c.conteudo.name} aprovado na campanha.` : `${c.conteudo.name} recusado.`)
        }
        onRetirar={() => agir(() => retirarDaMesa(id, c.conteudo.id), `${c.conteudo.name} saiu da campanha.`)}
      />
    ));

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <Link href={`/mesas/${id}`} className="text-sm font-medium text-brand hover:underline">← Voltar pra sala</Link>
      <div className="mt-3 flex items-center gap-3">
        <Flame className="h-7 w-7 text-brand" strokeWidth={1.5} aria-hidden />
        <div>
          <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">{mesa.nome ?? "Campanha"}</p>
          <h1 className="font-serif text-3xl font-bold text-ink">Forja da campanha</h1>
        </div>
      </div>
      <p className="mt-2 text-sm text-inkSoft">
        {isMestre
          ? "Poderes e itens homebrew que valem nesta mesa. Os jogadores propõem, você decide — o que você mesmo adiciona já entra aprovado."
          : "Poderes e itens homebrew que valem nesta mesa. Proponha suas criações; o que o mestre aprovar aparece em “Da Forja” na ficha de todo mundo."}
      </p>

      {aviso && (
        <p
          role="status"
          className={`mt-4 rounded-lg border px-3 py-2 text-sm ${aviso.tipo === "ok" ? "border-ok/30 bg-ok/10 text-ok" : "border-alert2/30 bg-alert2/10 text-alert2"}`}
        >
          {aviso.texto}
        </p>
      )}

      {erroAoCarregar ? (
        <p className="mt-6 rounded-lg border border-alert2/30 bg-alert2/10 px-3 py-2 text-sm text-alert2">
          Não deu pra carregar a Forja da campanha.{" "}
          <button type="button" onClick={carregar} className="font-semibold underline">Tentar de novo</button>
        </p>
      ) : !forja ? (
        <p className="mt-6 text-sm text-inkSoft">Carregando a Forja da campanha…</p>
      ) : (
        <>
          <Secao
            titulo={isMestre ? "Esperando sua decisão" : "Esperando o mestre"}
            quantos={forja.pendentes.length}
            vazio={isMestre ? "Nenhuma proposta pendente." : undefined}
          >
            {cartoes(forja.pendentes)}
          </Secao>

          <Secao titulo="Aprovados na campanha" quantos={forja.aprovados.length} vazio="Nada aprovado ainda.">
            {cartoes(forja.aprovados)}
          </Secao>

          <Secao titulo="Recusados" quantos={forja.recusados.length}>
            {cartoes(forja.recusados)}
          </Secao>

          <section className="mt-10 rounded-2xl border border-dashed border-line p-4">
            <h2 className="font-serif text-lg font-bold text-ink">{isMestre ? "Adicionar da sua Forja" : "Propor da sua Forja"}</h2>
            {arquivada ? (
              <p className="mt-2 text-sm text-inkSoft">Esta mesa está arquivada — não recebe conteúdo novo.</p>
            ) : proponiveis.length === 0 ? (
              <p className="mt-2 text-sm text-inkSoft">
                {dados && dados.meus.length > 0 ? "Tudo o que você forjou já está nesta mesa. " : "Você ainda não forjou nada. "}
                <Link href="/forja/criar" className="font-semibold text-brand hover:underline">Forjar conteúdo</Link>
              </p>
            ) : (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <select
                  aria-label="Criação para propor"
                  className="min-h-11 rounded-lg border border-line bg-canvas px-3 text-sm text-ink"
                  value={escolhidoValido}
                  onChange={(e) => setEscolhido(e.target.value)}
                >
                  {proponiveis.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.kind === "poder" ? "poder" : "item"}, v{c.version})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={ocupado || !escolhidoValido}
                  onClick={() => {
                    const c = proponiveis.find((x) => x.id === escolhidoValido);
                    if (!c) return;
                    agir(
                      () => proporNaMesa(id, c.id),
                      isMestre ? `${c.name} adicionado à campanha.` : `${c.name} proposto — agora é com o mestre.`
                    );
                  }}
                  className="min-h-11 rounded-lg bg-brand px-4 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                >
                  {isMestre ? "Adicionar à campanha" : "Propor ao mestre"}
                </button>
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}
