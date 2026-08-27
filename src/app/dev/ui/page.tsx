"use client";

// ============================================================
// Playground dos primitivos de seleção (apenas DEV)
// ============================================================
// Renderiza todos os ESTADOS de OptionCard/ChoiceList/SelectionDrawer e o
// SelectionStepLayout em tela cheia, sem precisar dirigir o wizard inteiro.
// O drawer é alimentado pela função real `buildPickerOptions`, então também
// valida a pipeline PendingChoice → OptionVM.
//
// Rota: /dev/ui — pode ser apagada quando não precisar mais.

import { useState } from "react";
import { OptionCard } from "../../../components/ui/OptionCard";
import { ChoiceList, type ChoiceListItem } from "../../../components/ui/ChoiceList";
import { SelectionDrawer } from "../../../components/ui/SelectionDrawer";
import { SelectionStepLayout } from "../../../components/character-sheet/SelectionStepLayout";
import { buildPickerOptions, type OptionVM } from "../../../lib/ui/pickerOptions";
import type { QueryCatalogs } from "../../../lib/engine/queryResolver";
import type { PendingChoice } from "../../../types/grants";

// ─── Fixtures ────────────────────────────────────────────────
const ORIGINS_DEMO: ChoiceListItem[] = [
  { id: "acolito", title: "Acólito", subtitle: "Cresceu num templo, servindo a um deus." },
  { id: "batedor", title: "Batedor", subtitle: "Vivia nas matas, sobrevivendo de caça." },
  { id: "campones", title: "Camponês", subtitle: "Trabalhou a terra a vida toda." },
  { id: "charlatao", title: "Charlatão", subtitle: "Vivia de golpes e lábia." },
  { id: "criminoso", title: "Criminoso", subtitle: "Conhece o submundo das cidades." },
  { id: "gladiador", title: "Gladiador", subtitle: "Lutava pelo entretenimento das massas." },
];

const GALLERY: OptionVM[] = [
  { id: "g1", title: "Furtividade", description: "Treinada nesta perícia.", typeTag: { label: "Perícia · DES", tone: "skill" }, state: "available" },
  { id: "g2", title: "Furtividade", description: "Treinada nesta perícia.", typeTag: { label: "Perícia · DES", tone: "skill" }, state: "selected" },
  { id: "g3", title: "Sobrevivência", typeTag: { label: "Perícia · SAB", tone: "skill" }, state: "lockedLimit", reason: "limite 2/2 atingido" },
  { id: "g4", title: "Adestramento", typeTag: { label: "Perícia", tone: "skill" }, state: "alreadyOwned", reason: "já treinada pela classe" },
  { id: "g5", title: "Patrono", description: "Um contato influente lhe deve favores.", typeTag: { label: "Poder", tone: "power" }, state: "available" },
  { id: "g6", title: "Espada Longa", description: "2d6 · corte", typeTag: { label: "Item", tone: "item" }, state: "available" },
];

// PendingChoice estática para dirigir o drawer via buildPickerOptions.
const DRAWER_CHOICE: PendingChoice = {
  choiceId: "demo:pericia",
  pick: 1,
  remaining: 1,
  options: [
    { type: "skill", skill: "Furtividade" },
    { type: "skill", skill: "Sobrevivência" },
    { type: "skill", skill: "Acrobacia" },
  ],
  collidingSkills: ["Adestramento"],
};
const EMPTY_CATALOGS: QueryCatalogs = { items: {}, powers: [] };

const STEP_BENEFITS: { id: string; title: string; tag: NonNullable<OptionVM["typeTag"]> }[] = [
  { id: "furtividade", title: "Furtividade", tag: { label: "Perícia · DES", tone: "skill" } },
  { id: "sobrevivencia", title: "Sobrevivência", tag: { label: "Perícia · SAB", tone: "skill" } },
  { id: "patrono", title: "Patrono", tag: { label: "Poder", tone: "power" } },
];

// ─── Página ──────────────────────────────────────────────────
export default function UIPlaygroundPage() {
  const [listSel, setListSel] = useState<string | null>("batedor");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerSel, setDrawerSel] = useState<string[]>([]);
  const [stepOpen, setStepOpen] = useState(false);

  const drawerVms = buildPickerOptions(DRAWER_CHOICE, EMPTY_CATALOGS, drawerSel);

  function toggleDrawer(id: string) {
    setDrawerSel((cur) =>
      cur.includes(id) ? cur.filter((x) => x !== id) : cur.length >= DRAWER_CHOICE.pick ? cur : [...cur, id]
    );
  }

  return (
    <div className="min-h-screen bg-canvas text-ink font-serif px-6 py-10">
      <div className="max-w-5xl mx-auto space-y-12">
        <header>
          <p className="text-[10px] uppercase tracking-widest text-inkSoft font-sans mb-1">DEV · /dev/ui</p>
          <h1 className="text-3xl font-bold text-brand">Playground dos primitivos de seleção</h1>
          <p className="text-sm font-sans text-inkSoft mt-1">
            Estados de OptionCard, ChoiceList, SelectionDrawer e SelectionStepLayout — sem dirigir o wizard.
          </p>
        </header>

        {/* OptionCard — galeria de estados */}
        <Section title="OptionCard · estados × tons">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {GALLERY.map((vm) => (
              <div key={vm.id}>
                <p className="text-[10px] font-sans text-inkSoft mb-1">{vm.state}</p>
                <OptionCard vm={vm} onClick={() => alert(`click: ${vm.title}`)} />
              </div>
            ))}
          </div>
        </Section>

        {/* ChoiceList — busca + seleção ao vivo */}
        <Section title="ChoiceList · busca + single-select">
          <div className="h-[340px] max-w-xs border border-line rounded-xl p-3 bg-canvas">
            <ChoiceList
              items={ORIGINS_DEMO}
              selectedId={listSel}
              onSelect={setListSel}
              searchPlaceholder="buscar origem…"
              emptyHint="Nenhuma origem encontrada."
            />
          </div>
          <p className="text-xs font-sans text-inkSoft mt-2">Selecionado: <span className="text-brand">{listSel ?? "—"}</span></p>
        </Section>

        {/* SelectionDrawer — alimentado por buildPickerOptions */}
        <Section title="SelectionDrawer · via buildPickerOptions (pick 1)">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="py-2.5 px-5 bg-brand text-surface font-bold rounded-xl font-serif text-sm hover:bg-brandDark transition-colors"
          >
            Abrir drawer
          </button>
          <p className="text-xs font-sans text-inkSoft mt-2">
            Esc / clique no backdrop fecham · selecionar 1 trava as demais · &quot;Adestramento&quot; entra como já-treinada.
          </p>
          <SelectionDrawer
            open={drawerOpen}
            onClose={() => setDrawerOpen(false)}
            title="Escolha 1 perícia"
            footer={
              <button
                type="button"
                disabled={drawerSel.length !== DRAWER_CHOICE.pick}
                onClick={() => setDrawerOpen(false)}
                className="w-full py-2.5 bg-brand text-surface font-bold rounded-xl font-serif text-sm disabled:opacity-35 disabled:cursor-not-allowed hover:bg-brandDark transition-all"
              >
                {drawerSel.length === DRAWER_CHOICE.pick ? "Confirmar" : `Faltam ${DRAWER_CHOICE.pick - drawerSel.length}`}
              </button>
            }
          >
            <div className="space-y-2">
              {drawerVms.map((vm) => (
                <OptionCard key={vm.id} vm={vm} onClick={() => toggleDrawer(vm.id)} />
              ))}
            </div>
          </SelectionDrawer>
        </Section>

        {/* SelectionStepLayout — tela cheia */}
        <Section title="SelectionStepLayout · passo completo (tela cheia)">
          <button
            type="button"
            onClick={() => setStepOpen(true)}
            className="py-2.5 px-5 bg-brand text-surface font-bold rounded-xl font-serif text-sm hover:bg-brandDark transition-colors"
          >
            Abrir em tela cheia
          </button>
        </Section>
      </div>

      {stepOpen && (
        <div className="fixed inset-0 z-50">
          <StepDemo />
          <button
            type="button"
            onClick={() => setStepOpen(false)}
            aria-label="Fechar demo"
            className="fixed top-4 right-4 z-[51] rounded-lg border border-line bg-surface/90 backdrop-blur px-3 py-1.5 text-xs font-sans font-semibold text-ink shadow-lg hover:border-brand hover:text-brand transition-colors"
          >
            ✕ Fechar
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Demo do passo completo (compõe os primitivos) ───────────
function StepDemo() {
  const [origin, setOrigin] = useState<string | null>("batedor");
  const [chosen, setChosen] = useState<string[]>(["furtividade"]);
  const MAX = 2;

  function toggle(id: string) {
    setChosen((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : cur.length >= MAX ? cur : [...cur, id]));
  }

  const counter = (
    <div className="flex items-center gap-2">
      <span className="text-[10px] uppercase tracking-widest text-inkSoft font-sans font-semibold">Benefícios</span>
      <span className={`text-xl font-bold font-serif ${chosen.length === MAX ? "text-ok" : "text-brand"}`}>{chosen.length}</span>
      <span className="text-inkSoft font-sans text-sm">/ {MAX}</span>
    </div>
  );

  return (
    <SelectionStepLayout
      stageLabel="DEMO · Etapa 5 de 6"
      title="Escolha sua Origem"
      characterSummary="Talude · Humano · Guerreiro"
      counter={counter}
      confirm={{
        label: "Confirmar Origem →",
        disabled: chosen.length !== MAX,
        onConfirm: () => alert("confirmado"),
        helper: `Escolha mais ${MAX - chosen.length} benefício(s)`,
      }}
      list={
        <ChoiceList items={ORIGINS_DEMO} selectedId={origin} onSelect={setOrigin} searchPlaceholder="buscar origem…" />
      }
      detail={
        <div className="space-y-5">
          <div className="bg-canvas border border-line rounded-xl p-5">
            <h3 className="text-xl font-bold text-brand mb-2">Batedor</h3>
            <p className="text-sm font-sans text-inkSoft leading-relaxed">
              Cresceu nas matas, movendo-se em silêncio entre as árvores e sobrevivendo de caça.
            </p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-widest text-inkSoft font-sans font-semibold mb-3">Escolha 2 Benefícios</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {STEP_BENEFITS.map((b) => {
                const selected = chosen.includes(b.id);
                const vm: OptionVM = {
                  id: b.id,
                  title: b.title,
                  typeTag: b.tag,
                  state: selected ? "selected" : chosen.length >= MAX ? "lockedLimit" : "available",
                  reason: !selected && chosen.length >= MAX ? `limite ${MAX}/${MAX} atingido` : undefined,
                };
                return <OptionCard key={b.id} vm={vm} onClick={() => toggle(b.id)} />;
              })}
            </div>
          </div>
        </div>
      }
    />
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-xs uppercase tracking-widest text-inkSoft font-sans font-semibold border-b border-line pb-1 mb-4">
        {title}
      </h2>
      {children}
    </section>
  );
}
