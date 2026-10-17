// ============================================================
// BIBLIOTECA DE PERSONAGENS — lista as fichas salvas do usuário
// ============================================================
// Server component: sessão via Supabase; dados via Prisma (mesma
// query do GET /api/characters). Cada card linka pra /herois/[id],
// que hidrata a store a partir do banco e reabre a ficha completa.

import Link from "next/link";
import { Shield } from "lucide-react";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { DeleteCharacterButton } from "@/components/character-sheet/DeleteCharacterButton";
import { PrecarregarAssistente } from "@/components/character-sheet/CharacterSheetLoader";
import { maxPM } from "@/lib/engine/grants";
import { ORIGIN_BY_ID } from "@/lib/constants/origins";
import type { AttributeKey } from "@/types";
import { CabecalhoDePagina } from "@/components/ui/CabecalhoDePagina";
import { botaoPrimario, pagina, vazio } from "@/components/ui/estilos";

export const dynamic = "force-dynamic"; // sempre por usuário — nunca pré-renderizar

// ─── PM não é uma coluna própria — deriva da mesma fórmula do motor
// (useCharacterStats): Σ pmPorNível×nível de cada classe + mod do atributo
// primário. Usa atributos base + bônus de raça (sem itens: a lista não
// busca equipamento — a ficha completa continua sendo a fonte exata). ───
const BASE_ATTR_FIELD = {
  str: "baseStr", dex: "baseDex", con: "baseCon",
  int: "baseInt", wis: "baseWis", cha: "baseCha",
} as const satisfies Record<AttributeKey, string>;
const RACE_BONUS_FIELD = {
  str: "strBonus", dex: "dexBonus", con: "conBonus",
  int: "intBonus", wis: "wisBonus", cha: "chaBonus",
} as const satisfies Record<AttributeKey, string>;

function dndMod(score: number): number {
  return Math.floor((score - 10) / 2);
}

function computeMaxMana(
  character: Record<string, unknown>,
  race: Record<string, unknown>,
  classes: { classLevel: number; class: { primaryAttribute: string; manaPerLevel: number; initialMana: number } }[]
): number {
  const primary = classes[0]?.class;
  if (!primary) return 0;
  const attr = (primary.primaryAttribute as AttributeKey) ?? "int";
  const base = Number(character[BASE_ATTR_FIELD[attr]] ?? 10);
  const raceBonus = Number(race[RACE_BONUS_FIELD[attr]] ?? 0);
  const mod = dndMod(base + raceBonus);
  return maxPM(
    classes.map((cc) => ({
      pmPerLevel: cc.class.manaPerLevel || cc.class.initialMana,
      level: cc.classLevel,
    })),
    mod
  );
}

// ─── Origem não é coluna própria — vive dentro de creationState (JSON). ───
function getOriginName(creationState: unknown): string | null {
  if (creationState && typeof creationState === "object" && "origin" in creationState) {
    const originId = (creationState as { origin?: unknown }).origin;
    if (typeof originId === "string") return ORIGIN_BY_ID[originId]?.name ?? null;
  }
  return null;
}

export default async function PersonagensPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/herois");

  const characters = await prisma.character.findMany({
    where: { userId: user.id },
    include: { race: true, god: true, classes: { include: { class: true } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <main className={pagina}>
      <CabecalhoDePagina
        sobretitulo="Jogar Agora"
        titulo="Meus Heróis"
        descricao="Suas fichas, salvas na nuvem. Abra uma pra jogar ou leve pra uma mesa."
        acoes={
          // Sem prefetch aqui, de propósito: com personagens na lista, os
          // links das fichas já pré-carregam, e o bundler gera uma cópia do
          // motor+catálogo POR ROTA (~270 KB) — pré-carregar as duas rotas
          // dividia a banda do celular e nenhuma chegava a tempo.
          characters.length > 0 && (
            <Link href="/herois/criar" className={botaoPrimario}>
              + Criar herói
            </Link>
          )
        }
      />

      {characters.length === 0 ? (
        <div className={`${vazio} py-14`}>
          <Shield className="mx-auto h-10 w-10 text-inkSoft" strokeWidth={1.5} aria-hidden />
          <h2 className="mt-3 font-serif text-xl font-bold text-ink">Nenhum herói ainda</h2>
          <p className="mt-1 font-sans text-sm text-inkSoft">Forje o primeiro — Arton não vai se salvar sozinha.</p>
          {/* Lista vazia: este é o único link, então pré-carregar não
              disputa banda com nada — e é o caso do jogador que acabou de
              chegar. */}
          <PrecarregarAssistente />
          <Link href="/herois/criar" prefetch className={`mt-6 ${botaoPrimario}`}>
            Criar meu primeiro herói
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {characters.map((c) => {
            const cls = c.classes[0];
            const origin = getOriginName(c.creationState);
            const maxMana = computeMaxMana(c, c.race, c.classes);

            return (
              <div
                key={c.id}
                className="relative rounded-2xl border border-line bg-surface transition-colors hover:border-brand/50"
              >
                <div className="absolute right-3 top-3 z-10">
                  <DeleteCharacterButton characterId={c.id} characterName={c.name} />
                </div>

                {/* prefetch: baixa a ficha enquanto o jogador olha a lista. Os dados que
                    vêm junto podem envelhecer — a ficha confere e busca os
                    atuais ao abrir (ver lib/character/frescor.ts). */}
                <Link href={`/herois/${c.id}`} prefetch className="flex h-full flex-col p-5">
                  {/* Mesmo cabeçalho da prévia de ficha da landing: inicial no
                      quadrado da marca (avatarUrl existe no modelo, pronto
                      pro upload real no futuro). */}
                  <div className="flex items-center gap-3 pr-9">
                    <span
                      aria-hidden
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand font-serif text-lg font-bold text-insetInk"
                    >
                      {c.name.trim().charAt(0).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <h2 className="truncate font-serif text-lg font-bold leading-tight text-ink">{c.name}</h2>
                      <p className="truncate font-sans text-xs text-inkSoft">
                        {c.race.name} · {cls ? `${cls.class.name} ${cls.classLevel}` : `Nível ${c.level}`}
                      </p>
                    </div>
                  </div>

                  <div className="mb-4 mt-4 flex flex-wrap items-center gap-1.5">
                    <StatPill label="PV" value={`${c.currentHp}/${c.maxHp}`} tone="pv" />
                    <StatPill label="PM" value={`${maxMana}`} tone="pm" />
                    {origin && <StatPill label="Origem" value={origin} tone="neutral" />}
                    {c.god && <StatPill label="Devoção" value={c.god.name} tone="neutral" />}
                  </div>

                  <p className="mt-auto border-t border-line pt-3 font-sans text-[11px] text-inkSoft">
                    Criado em {new Intl.DateTimeFormat("pt-BR").format(c.createdAt)}
                  </p>
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}

// ─── Pill de dado (Origem/PV/PM) — cores seguem os tokens já estabelecidos:
// PV usa a família carmesim, PM a variante escura do ciano (legível sobre
// fundo claro), Origem fica neutra por não ter cor semântica própria. ───
function StatPill({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "neutral" | "pv" | "pm";
}) {
  const toneClass = {
    neutral: "border-line bg-canvas text-inkSoft",
    pv: "border-pv/30 bg-pv/5 text-pv",
    pm: "border-pmInk/30 bg-pmInk/5 text-pmInk",
  }[tone];

  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-sans text-[11px] font-semibold ${toneClass}`}>
      <span className="uppercase tracking-wide opacity-70">{label}</span>
      {value}
    </span>
  );
}
