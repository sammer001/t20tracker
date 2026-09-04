"use client";

// ============================================================
// Aba PERÍCIAS — modificadores + rolagens de d20 (Ficha Final)
// ============================================================
// As 29 perícias com seus modificadores (já calculados pelo motor). Cada uma
// tem botão de ROLAR → 1d20 + modificador. Como em T20 ataque (Luta/Pontaria)
// e resistências (Fortitude/Reflexos/Vontade) SÃO perícias, o mesmo botão já
// cobre ataques e testes de resistência — sem sistema separado.
// Destaque de 20/1 natural, bônus situacional opcional somável, histórico curto.
// RNG simples em JS (sem lib externa). Respeita prefers-reduced-motion.

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Dices } from "lucide-react";
import { useSheetReadOnly } from "./sheetMode";
import {
  SKILLS,
  RESISTANCE_SKILLS,
  INITIATIVE_SKILL,
  ATTR_ABBR,
} from "../../lib/constants/skills";
import { ALL_SKILLS, type SkillKey } from "../../types/grants";
import { ofertasVisiveis, somaDasOfertas } from "../../lib/ui/rollOptions";

// Uma rolagem no log. `kind` separa o TESTE (1d20 + modificador) do DADO DE
// DANO/CURA da arma ou magia — os dois dividem o mesmo campo de resultado e o
// mesmo histórico, porque para quem joga é tudo "a última coisa que rolei".
export type RollEntry = D20Roll | DamageRoll;

export interface D20Roll {
  kind: "d20";
  id: string;
  label: string;      // nome da perícia (cobre Luta/Pontaria/resistências)
  d20: number;        // valor cru do dado (1..20)
  modifier: number;   // modificador da perícia (do motor)
  situational: number; // soma dos bônus situacionais marcados
  total: number;
  nat: "crit" | "fail" | null; // 20 / 1 natural
}

export interface DamageRoll {
  kind: "dano";
  id: string;
  label: string;    // nome da arma ou magia
  dice: string;     // notação rolada, ex. "1d8" (versátil vira duas entradas)
  rolls: number[];  // cada dado individual, para mostrar a conta
  flat: number;     // modificador fixo da fórmula ("2d8+2" → 2)
  // Parcelas somadas por fora da notação: Força no corpo a corpo/arremesso e
  // os damageBonus de poder (ver engine/weaponDamage.ts). Magia não tem.
  mods?: { label: string; value: number }[];
  total: number;    // dados + flat + mods
  detail: string;   // tipo de dano/cura, ex. "cort", "fogo", "cura"
}

// Id de rolagem — só precisa ser único dentro do log da sessão.
export function rollId(label: string): string {
  return `${label}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export interface SituationalOption {
  when: string;   // rótulo da condição (ex.: "vs. mortos-vivos")
  label: string;  // descrição do efeito
  value: number;  // valor numérico somado à rolagem
}

// Oferta de bônus para UMA rolagem, paga em PM (Grant 'rollOption' — Busca
// Interior, Corpo Fechado). Difere do situacional em duas coisas que a UI
// precisa respeitar, senão o poder vira bônus permanente disfarçado:
//   • vale só nas perícias de `skills` (ALL_SKILLS = qualquer uma);
//   • **some depois da rolagem** — é o que faz "em UM teste" ser verdade.
export interface RollOption {
  id: string;
  label: string;
  skills: string[] | SkillKey;
  value: number;
  pmCost?: number;
}


// Fortitude/Reflexos/Vontade + Iniciativa: perícias destacadas no topo.
const HIGHLIGHT: string[] = [...RESISTANCE_SKILLS, INITIATIVE_SKILL];

function fmtMod(n: number): string {
  return n >= 0 ? `+${n}` : `${n}`;
}

// RNG simples — um d20 honesto basta.
function rollD20(): number {
  return 1 + Math.floor(Math.random() * 20);
}

export function SkillsRollPanel({
  skillModifiers,
  trainedSkills,
  situationalOptions,
  rollOptions = [],
  history,
  pushRoll,
  filter,
  restLabel = "Perícias",
  children,
}: {
  skillModifiers: Record<string, number>;
  // Presença = mostra o indicador de treino (bolinha dourada) ao lado da
  // perícia. Ausente/undefined = nenhum indicador (compat com chamadas
  // antigas que não tinham essa info à mão).
  trainedSkills?: Set<string>;
  situationalOptions: SituationalOption[];
  rollOptions?: RollOption[];
  history: RollEntry[];
  pushRoll: (e: RollEntry) => void;
  // Restringe quais perícias aparecem (dock flutuante de rolagem rápida —
  // ex.: só Luta/Pontaria no drawer de ataque). Sem filtro = tudo (aba Perícias).
  filter?: (skillName: string) => boolean;
  // Rótulo da seção das perícias filtradas — no drawer de ataque o que está
  // ali é o teste de acerto, não "perícias" no sentido geral.
  restLabel?: string;
  // Conteúdo extra DENTRO do painel (ex.: as armas no drawer de ataque), para
  // compartilhar o campo de resultado lá de cima. Recebe o bônus situacional
  // ativo: sem isso o ataque com arma ignoraria os chips que o teste genérico
  // de Luta/Pontaria soma, e as duas rolagens discordariam.
  children?: (ctx: { situational: number }) => React.ReactNode;
}) {
  const reduce = useReducedMotion();
  // Mestre consultando ficha alheia não rola os dados do jogador.
  const readOnly = useSheetReadOnly();
  const [activeSit, setActiveSit] = useState<Set<number>>(new Set());
  // Ofertas marcadas, por id. Zeradas a cada rolagem — ver `roll`.
  const [activeOpts, setActiveOpts] = useState<Set<string>>(new Set());

  const sitSum = situationalOptions.reduce(
    (sum, o, i) => (activeSit.has(i) ? sum + o.value : sum),
    0
  );

  // Ofertas que fazem sentido NESTE painel: o drawer de ataque só mostra
  // Luta/Pontaria, e uma oferta que não alcança nenhuma perícia visível ali só
  // teria como resultado o jogador marcá-la e ela não somar nada.
  const visiveis = ofertasVisiveis(rollOptions, filter);

  function toggleOpt(id: string) {
    setActiveOpts((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleSit(i: number) {
    setActiveSit((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  }

  function roll(label: string) {
    if (readOnly) return;
    const modifier = skillModifiers[label] ?? 0;
    // Uma oferta marcada só entra se valer NESTA perícia. Sem este filtro,
    // marcar Corpo Fechado (resistências) e rolar Furtividade somaria a
    // Constituição num teste que o poder não alcança.
    const optSum = somaDasOfertas(visiveis, activeOpts, label);
    const d20 = rollD20();
    // Vai junto do situacional no log: para quem joga, os dois são "o extra
    // que entrou nesta rolagem".
    const situational = sitSum + optSum;
    const total = d20 + modifier + situational;
    const nat = d20 === 20 ? "crit" : d20 === 1 ? "fail" : null;
    pushRoll({ kind: "d20", id: rollId(label), label, d20, modifier, situational, total, nat });
    // O ponto do poder: a oferta valia para UM teste, e o teste aconteceu.
    // Sem isto o chip continuaria somando nas rolagens seguintes e o "gaste 1
    // PM em um teste" viraria um bônus permanente que custou 1 PM uma vez.
    if (activeOpts.size > 0) setActiveOpts(new Set());
  }

  const latest = history[0] ?? null;
  const highlight = filter ? HIGHLIGHT.filter(filter) : HIGHLIGHT;
  const rest = SKILLS
    .filter((s) => !HIGHLIGHT.includes(s.name))
    .filter((s) => !filter || filter(s.name));

  return (
    <div className="space-y-5">
      {/* Resultado em destaque + histórico curto */}
      <div className="grid grid-cols-1 md:grid-cols-[1fr_220px] gap-4">
        <ResultCard latest={latest} reduce={!!reduce} />
        <HistoryList history={history} />
      </div>

      {/* Bônus situacionais (opcional) — somados à PRÓXIMA rolagem */}
      {situationalOptions.length > 0 && (
        <div>
          <SectionLabel>Bônus situacionais (valem enquanto a situação valer)</SectionLabel>
          <div className="flex flex-wrap gap-1.5">
            {situationalOptions.map((o, i) => {
              const on = activeSit.has(i);
              return (
                <button
                  key={`${o.when}-${i}`}
                  type="button"
                  onClick={() => toggleSit(i)}
                  aria-pressed={on}
                  title={o.label}
                  className={`text-[11px] font-sans rounded-full border px-2.5 py-1 transition-colors ${
                    on
                      ? "bg-pmInk/15 border-pmInk text-pmInk font-semibold"
                      : "border-line text-inkSoft hover:text-ink"
                  }`}
                >
                  {o.when} {fmtMod(o.value)}
                </button>
              );
            })}
          </div>
          {sitSum !== 0 && (
            <p className="text-[10px] font-sans text-pmInk mt-1.5">
              Bônus ativo: <span className="font-semibold tabular-nums">{fmtMod(sitSum)}</span> nas rolagens.
            </p>
          )}
        </div>
      )}

      {/* Ofertas de UMA rolagem: custam PM e somem depois de rolar. */}
      {visiveis.length > 0 && (
        <div>
          <SectionLabel>Gastar PM nesta rolagem (vale uma vez)</SectionLabel>
          <div className="flex flex-wrap gap-1.5">
            {visiveis.map((o) => {
              const on = activeOpts.has(o.id);
              const onde = o.skills === ALL_SKILLS
                ? "qualquer perícia"
                : (o.skills as string[]).join(", ");
              return (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => toggleOpt(o.id)}
                  aria-pressed={on}
                  title={`${o.label}: ${fmtMod(o.value)} em ${onde}`}
                  className={`text-[11px] font-sans rounded-full border px-2.5 py-1 transition-colors ${
                    on
                      ? "bg-pmInk/15 border-pmInk text-pmInk font-semibold"
                      : "border-line text-inkSoft hover:text-ink"
                  }`}
                >
                  {o.label} {fmtMod(o.value)}
                  {o.pmCost !== undefined && (
                    <span className="opacity-70"> · {o.pmCost} PM</span>
                  )}
                </button>
              );
            })}
          </div>
          {activeOpts.size > 0 && (
            <p className="text-[10px] font-sans text-pmInk mt-1.5">
              Debite os PM na ficha: o motor mostra a oferta, quem gasta é você.
            </p>
          )}
        </div>
      )}

      {/* Resistências & Iniciativa em destaque (também roláveis) */}
      {highlight.length > 0 && (
        <div>
          <SectionLabel>Resistências &amp; Iniciativa</SectionLabel>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {highlight.map((name) => (
              <HighlightCard
                key={name}
                name={name}
                mod={skillModifiers[name] ?? 0}
                trained={trainedSkills?.has(name) ?? false}
                onRoll={() => roll(name)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Todas as perícias (inclui Luta/Pontaria = ataques, salvo se filtradas) */}
      {rest.length > 0 && (
        <div>
          <SectionLabel>{restLabel}</SectionLabel>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {rest.map((s) => (
              <SkillRow
                key={s.name}
                name={s.name}
                attr={ATTR_ABBR[s.attr]}
                mod={skillModifiers[s.name] ?? 0}
                trained={trainedSkills?.has(s.name) ?? false}
                onRoll={() => roll(s.name)}
              />
            ))}
          </div>
        </div>
      )}

      {children?.({ situational: sitSum })}
    </div>
  );
}

// ─── Resultado da última rolagem (destaque de 20/1 natural) ───
function ResultCard({ latest, reduce }: { latest: RollEntry | null; reduce: boolean }) {
  return (
    <div className="rounded-xl border border-line bg-surface p-4 min-h-[104px] flex flex-col justify-center">
      {!latest ? (
        <p className="text-inkSoft text-sm font-sans italic text-center">
          Role uma perícia para ver o resultado aqui.
        </p>
      ) : (
        <AnimatePresence mode="wait">
          <motion.div
            key={latest.id}
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 6 }}
            animate={reduce ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: reduce ? 0.12 : 0.25, ease: "easeOut" }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-serif font-bold text-ink truncate">{latest.label}</span>
              {/* Ataque com margem alargada (Katana Ancestral, Adaga…) crita
                  abaixo de 20 — o rótulo mostra o dado real, senão um 19 que
                  ameaçou apareceria como "20 natural". */}
              {latest.kind === "d20" && latest.nat === "crit" && (
                <Badge tone="crit">
                  {latest.d20 === 20 ? "20 natural!" : `${latest.d20} — ameaça!`}
                </Badge>
              )}
              {latest.kind === "d20" && latest.nat === "fail" && <Badge tone="fail">1 natural</Badge>}
              {latest.kind === "dano" && (
                <span className="text-[9px] font-sans font-bold uppercase tracking-wider text-pmInk shrink-0">
                  {latest.detail === "cura" ? "cura" : `dano · ${latest.detail}`}
                </span>
              )}
            </div>
            <div className="mt-1 flex items-baseline gap-2 flex-wrap">
              <span
                className={`text-4xl font-bold font-serif tabular-nums leading-none ${
                  latest.kind === "dano"
                    ? "text-pmInk"
                    : latest.nat === "crit"
                    ? "text-ok"
                    : latest.nat === "fail"
                    ? "text-alert2"
                    : "text-brand"
                }`}
              >
                {latest.total}
              </span>
              <span className="text-[11px] font-sans text-inkSoft">
                {latest.kind === "d20" ? (
                  <>
                    d20 <span className="text-ink font-semibold tabular-nums">{latest.d20}</span>{" "}
                    {fmtMod(latest.modifier)} mod
                    {latest.situational !== 0 ? ` ${fmtMod(latest.situational)} sit.` : ""}
                  </>
                ) : (
                  <>
                    {latest.dice}{" "}
                    <span className="text-ink font-semibold tabular-nums">
                      {latest.rolls.join(" + ")}
                    </span>
                    {latest.flat !== 0 ? ` ${fmtMod(latest.flat)}` : ""}
                    {latest.mods?.map((m) => (
                      <span key={m.label} className="text-pmInk">
                        {" "}
                        {fmtMod(m.value)} {m.label}
                      </span>
                    ))}
                  </>
                )}
              </span>
            </div>
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
}

// ─── Histórico curto (últimas ~5) ─────────────────────────────
function HistoryList({ history }: { history: RollEntry[] }) {
  return (
    <div className="rounded-xl border border-line bg-canvas p-3">
      <p className="text-[9px] uppercase tracking-widest text-inkSoft font-sans mb-1.5">
        Últimas rolagens
      </p>
      {history.length === 0 ? (
        <p className="text-[10px] font-sans text-inkSoft italic">Nenhuma ainda.</p>
      ) : (
        <ul className="space-y-1">
          {history.map((h) => (
            <li key={h.id} className="flex items-center justify-between gap-2 text-[10px] font-sans">
              <span className="text-inkSoft truncate">{h.label}</span>
              <span className="tabular-nums shrink-0">
                {h.kind === "d20" ? (
                  <>
                    <span
                      className={
                        h.nat === "crit"
                          ? "text-ok font-bold"
                          : h.nat === "fail"
                          ? "text-alert2 font-bold"
                          : "text-inkSoft"
                      }
                    >
                      {h.d20}
                    </span>
                    <span className="text-inkSoft"> {fmtMod(h.modifier + h.situational)} = </span>
                  </>
                ) : (
                  <span className="text-pmInk">{h.dice} = </span>
                )}
                <span className="text-ink font-semibold">{h.total}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// Bolinha dourada: indicador de perícia treinada. Mesmo elemento nos dois
// layouts (destaque e linha) — só muda de posição.
function TrainedDot() {
  return (
    <span
      className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400 ring-1 ring-amber-500/50"
      title="Treinada"
      aria-label="Treinada"
    />
  );
}

// ─── Card destacado (resistência/iniciativa) com rolagem ──────
function HighlightCard({
  name,
  mod,
  trained,
  onRoll,
}: {
  name: string;
  mod: number;
  trained: boolean;
  onRoll: () => void;
}) {
  return (
    <div className="rounded-lg border border-line bg-surface p-2 text-center">
      <div className="flex items-center justify-center gap-1 text-[9px] uppercase tracking-wider text-inkSoft font-sans truncate">
        {trained && <TrainedDot />}
        {name}
      </div>
      <div className="text-lg font-bold text-ink tabular-nums leading-tight">{fmtMod(mod)}</div>
      <RollButton onClick={onRoll} block />
    </div>
  );
}

// ─── Linha de perícia com rolagem ─────────────────────────────
function SkillRow({
  name,
  attr,
  mod,
  trained,
  onRoll,
}: {
  name: string;
  attr: string;
  mod: number;
  trained: boolean;
  onRoll: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-lg border border-line bg-surface px-3 py-1.5">
      <div className="min-w-0 flex items-center gap-1.5">
        {trained && <TrainedDot />}
        <span className="text-[12px] font-sans text-ink">{name}</span>
        <span className="text-[9px] font-sans text-inkSoft uppercase tracking-wider">{attr}</span>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <span className="text-sm font-bold text-ink tabular-nums w-7 text-right">{fmtMod(mod)}</span>
        <RollButton onClick={onRoll} />
      </div>
    </div>
  );
}

function RollButton({ onClick, block }: { onClick: () => void; block?: boolean }) {
  const readOnly = useSheetReadOnly();
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={readOnly}
      aria-label="Rolar 1d20"
      className={`inline-flex items-center justify-center gap-1 rounded-md border border-brand/40 bg-brand/5 font-sans font-semibold text-brand transition-colors hover:bg-brand hover:text-surface motion-safe:active:scale-95 disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:bg-brand/5 disabled:hover:text-brand ${
        block ? "mt-1 w-full h-11 text-[10px]" : "h-11 w-11 text-[11px]"
      }`}
    >
      <Dices className="h-3 w-3" strokeWidth={2} aria-hidden />
      {block ? "Rolar" : ""}
    </button>
  );
}

function Badge({ tone, children }: { tone: "crit" | "fail"; children: React.ReactNode }) {
  const cls =
    tone === "crit" ? "bg-ok/15 border-ok/40 text-ok" : "bg-alert2/15 border-alert2/40 text-alert2";
  return (
    <span className={`text-[9px] font-sans font-bold uppercase tracking-wider rounded-full border px-2 py-0.5 shrink-0 ${cls}`}>
      {children}
    </span>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-[10px] uppercase tracking-widest text-inkSoft font-sans font-semibold mb-2">
      {children}
    </h3>
  );
}
