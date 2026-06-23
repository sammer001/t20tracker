// ============================================================
// TORMENTA20 — Magias (Grimório)
// Fonte: Tormenta20 Jogo do Ano, Capítulo 4 — Magia
// ============================================================

import type { AttrKey } from "../../types/grants";

export type SpellSchool =
  | "Abjuração"
  | "Adivinhação"
  | "Convocação"
  | "Encantamento"
  | "Evocação"
  | "Ilusão"
  | "Necromancia"
  | "Transmutação";

export const ALL_SCHOOLS: SpellSchool[] = [
  "Abjuração",
  "Adivinhação",
  "Convocação",
  "Encantamento",
  "Evocação",
  "Ilusão",
  "Necromancia",
  "Transmutação",
];

// ─── Paleta de cores por escola (Tailwind literal strings) ────
// Todas as classes são strings completas para garantir a detecção
// pelo scanner do Tailwind JIT — nunca use interpolação de cores.

export interface SchoolColorSet {
  card:     string; // bg + border do card (estado normal)
  selected: string; // bg + border + ring quando a magia está aprendida
  badge:    string; // badge com o nome da escola
  pill:     string; // pill de filtro quando ativo
}

export const SCHOOL_COLORS: Record<SpellSchool, SchoolColorSet> = {
  "Abjuração": {
    card:     "border-amber-200 bg-amber-50 hover:border-amber-400 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:hover:border-amber-600 dark:hover:bg-amber-900/30",
    selected: "border-amber-500 bg-amber-100 ring-1 ring-amber-300 dark:border-amber-500 dark:bg-amber-900/40 dark:ring-amber-600",
    badge:    "bg-amber-100 border-amber-300 text-amber-700 dark:bg-amber-900/40 dark:border-amber-700 dark:text-amber-300",
    pill:     "bg-amber-100 border-amber-400 text-amber-700 dark:bg-amber-900/40 dark:border-amber-600 dark:text-amber-300",
  },
  "Adivinhação": {
    card:     "border-teal-200 bg-teal-50 hover:border-teal-400 hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950/40 dark:hover:border-teal-600 dark:hover:bg-teal-900/30",
    selected: "border-teal-500 bg-teal-100 ring-1 ring-teal-300 dark:border-teal-500 dark:bg-teal-900/40 dark:ring-teal-600",
    badge:    "bg-teal-100 border-teal-300 text-teal-700 dark:bg-teal-900/40 dark:border-teal-700 dark:text-teal-300",
    pill:     "bg-teal-100 border-teal-400 text-teal-700 dark:bg-teal-900/40 dark:border-teal-600 dark:text-teal-300",
  },
  "Convocação": {
    card:     "border-orange-200 bg-orange-50 hover:border-orange-400 hover:bg-orange-100 dark:border-orange-800 dark:bg-orange-950/40 dark:hover:border-orange-600 dark:hover:bg-orange-900/30",
    selected: "border-orange-500 bg-orange-100 ring-1 ring-orange-300 dark:border-orange-500 dark:bg-orange-900/40 dark:ring-orange-600",
    badge:    "bg-orange-100 border-orange-300 text-orange-700 dark:bg-orange-900/40 dark:border-orange-700 dark:text-orange-300",
    pill:     "bg-orange-100 border-orange-400 text-orange-700 dark:bg-orange-900/40 dark:border-orange-600 dark:text-orange-300",
  },
  "Encantamento": {
    card:     "border-pink-200 bg-pink-50 hover:border-pink-400 hover:bg-pink-100 dark:border-pink-800 dark:bg-pink-950/40 dark:hover:border-pink-600 dark:hover:bg-pink-900/30",
    selected: "border-pink-500 bg-pink-100 ring-1 ring-pink-300 dark:border-pink-500 dark:bg-pink-900/40 dark:ring-pink-600",
    badge:    "bg-pink-100 border-pink-300 text-pink-700 dark:bg-pink-900/40 dark:border-pink-700 dark:text-pink-300",
    pill:     "bg-pink-100 border-pink-400 text-pink-700 dark:bg-pink-900/40 dark:border-pink-600 dark:text-pink-300",
  },
  "Evocação": {
    card:     "border-red-200 bg-red-50 hover:border-red-400 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/40 dark:hover:border-red-700 dark:hover:bg-red-900/30",
    selected: "border-red-500 bg-red-100 ring-1 ring-red-300 dark:border-red-600 dark:bg-red-900/40 dark:ring-red-700",
    badge:    "bg-red-100 border-red-300 text-red-700 dark:bg-red-900/40 dark:border-red-700 dark:text-red-300",
    pill:     "bg-red-100 border-red-400 text-red-700 dark:bg-red-900/40 dark:border-red-600 dark:text-red-300",
  },
  "Ilusão": {
    card:     "border-cyan-200 bg-cyan-50 hover:border-cyan-400 hover:bg-cyan-100 dark:border-cyan-800 dark:bg-cyan-950/40 dark:hover:border-cyan-600 dark:hover:bg-cyan-900/30",
    selected: "border-cyan-500 bg-cyan-100 ring-1 ring-cyan-300 dark:border-cyan-500 dark:bg-cyan-900/40 dark:ring-cyan-600",
    badge:    "bg-cyan-100 border-cyan-300 text-cyan-700 dark:bg-cyan-900/40 dark:border-cyan-700 dark:text-cyan-300",
    pill:     "bg-cyan-100 border-cyan-400 text-cyan-700 dark:bg-cyan-900/40 dark:border-cyan-600 dark:text-cyan-300",
  },
  "Necromancia": {
    card:     "border-purple-200 bg-purple-50 hover:border-purple-400 hover:bg-purple-100 dark:border-purple-800 dark:bg-purple-950/40 dark:hover:border-purple-600 dark:hover:bg-purple-900/30",
    selected: "border-purple-500 bg-purple-100 ring-1 ring-purple-300 dark:border-purple-500 dark:bg-purple-900/40 dark:ring-purple-600",
    badge:    "bg-purple-100 border-purple-300 text-purple-700 dark:bg-purple-900/40 dark:border-purple-700 dark:text-purple-300",
    pill:     "bg-purple-100 border-purple-400 text-purple-700 dark:bg-purple-900/40 dark:border-purple-600 dark:text-purple-300",
  },
  "Transmutação": {
    card:     "border-green-200 bg-green-50 hover:border-green-400 hover:bg-green-100 dark:border-green-800 dark:bg-green-950/40 dark:hover:border-green-600 dark:hover:bg-green-900/30",
    selected: "border-green-500 bg-green-100 ring-1 ring-green-300 dark:border-green-500 dark:bg-green-900/40 dark:ring-green-600",
    badge:    "bg-green-100 border-green-300 text-green-700 dark:bg-green-900/40 dark:border-green-700 dark:text-green-300",
    pill:     "bg-green-100 border-green-400 text-green-700 dark:bg-green-900/40 dark:border-green-600 dark:text-green-300",
  },
};

// ─── Orçamento de magias iniciais por classe ──────────────────
const CLASS_SPELL_BUDGET: Record<string, number> = {
  "Arcanista":  3,
  "Bardo":      2,
  "Clérigo":    3,
  "Druida":     2,
};

export function getSpellBudget(className: string): number {
  return CLASS_SPELL_BUDGET[className] ?? 0;
}

export function isSpellcaster(className: string): boolean {
  return getSpellBudget(className) > 0;
}

// ─── Tipo de magia (catálogo — Parte A) ───────────────────────
// O motor concede ACESSO (grant `spell` por id); este é o catálogo do QUE é
// acessado. Mantemos os nomes de campo já existentes (live data) e ADICIONAMOS
// os campos do catálogo completo como OPCIONAIS — superset não-regressivo.
// Mapa p/ a spec (PT → existente): nome→name, circulo→circle, escola→school,
// custoPm→cost, execucao→execution, descricao→description, resistencia→save,
// aprimoramentos→enhancements.

export type Circulo = 0 | 1 | 2 | 3 | 4 | 5; // 0 = truque
export type Escola = SpellSchool;

// Aprimoramento: efeito ampliado por gasto extra de PM (magias e habilidades).
export interface Aprimoramento {
  custoPm: number;
  descricao: string; // TODO: conteúdo do livro
  prereq?: string;
  repetivel?: boolean;
}

export interface Componente {
  tipo: "verbal" | "somatico" | "material" | "foco" | "item";
  descricao: string; // detalhes do componente material, se houver
  quantidade?: number; // para componentes materiais, quantos são necessários
  consumido?: boolean; // se o componente material é consumido ou não
  tempo?: number; // tempo para manipular o componente durante a execução da magia (em segundos)
}

export interface SpellDef {
  id: string;
  name: string;
  circle: Circulo;          // agora inclui 0 (truques)
  school: SpellSchool;
  // Tradição da magia no Livro Básico. "ambas" = consta nas duas listas.
  // Lado do conjurador usa SpellTradition (types/grants) — "ambas" casa com qualquer.
  tradition: "arcana" | "divina" | "ambas";
  // Duas descrições (Parte 1): a resumida vai SEMPRE no card; a completa abre
  // sob demanda (hover/tap/teclado). `description` permanece como FALLBACK
  // não-regressivo das entradas já populadas (= descricaoCompleta legada).
  descricaoResumida?: string;
  descricaoCompleta?: string;
  description?: string;       // legado/fallback — TODO: migrar p/ resumida+completa
  execution: string;
  cost: number; // custo em PM
  // ── Campos do catálogo completo (Parte A) — OPCIONAIS p/ não quebrar as
  //    entradas existentes; preenchidos conforme o conteúdo do livro entra. ──
  // `divina` força atributo-chave = Sabedoria e CD (10 + ½nível + SAB).
  type?: "arcana" | "divina" | "universal";
  range?: string;    // alcance
  target?: string;   // alvo
  area?: string;     // área
  duration?: string; // duração
  save?: { skill: "Fortitude" | "Reflexos" | "Vontade"; effect: string } | null;
  enhancements?: Aprimoramento[];
  components?: Componente[];
}

export type SpellTraditionTag = SpellDef["tradition"];

// Atributo-chave da magia para a CD (10 + ½nível + atributo): magia `divina`
// força Sabedoria independentemente da classe; senão usa a chave da classe.
// O consumidor faz: derived.cd(spellKeyAttribute(spell, classKeyAttr)).
export function spellKeyAttribute(
  spell: Pick<SpellDef, "type">,
  classKeyAttr: AttrKey
): AttrKey {
  return spell.type === "divina" ? "wis" : classKeyAttr;
}

// ─── Leitura das descrições (Parte 1) ─────────────────────────
// Ponto único que resolve resumida/completa com fallback para `description`.
type SpellDesc = Pick<SpellDef, "descricaoResumida" | "descricaoCompleta" | "description">;
export function spellSummary(s: SpellDesc): string {
  return s.descricaoResumida ?? s.description ?? "";
}
export function spellFull(s: SpellDesc): string {
  return s.descricaoCompleta ?? s.description ?? s.descricaoResumida ?? "";
}
// Há detalhe completo a mais para mostrar sob demanda? (texto distinto da
// resumida, ou resumida longa o bastante para ser truncada no card).
export function spellHasMore(s: SpellDesc): boolean {
  const full = spellFull(s);
  return full.length > 0 && (full !== spellSummary(s) || spellSummary(s).length > 100);
}

// ─── Lista de magias ──────────────────────────────────────────

export const SPELLS: SpellDef[] = [

  // ── STUB (Dahllan · Amiga das Plantas) — PREENCHER do livro ──
  // Campos REVISAR são chute válido só p/ compilar; confira tudo no livro.
  {
    id: "controlar-plantas",
    name: "Controlar Plantas",
    circle: 2,                // REVISAR(livro)
    school: "Transmutação",   // REVISAR(livro)
    tradition: "divina",      // REVISAR(livro)
    type: "divina",           // força atributo-chave = Sabedoria (CD com SAB)
    descricaoResumida: "TODO: preencher do livro.",
    descricaoCompleta: "TODO: preencher do livro.",
    execution: "Ação Padrão", // REVISAR(livro)
    cost: 2,                  // REVISAR(livro)
  },

  // ── 1º Círculo — Abjuração ────────────────────────────────
  {
    id: "armadura-arcana",
    name: "Armadura Arcana",
    circle: 1,
    school: "Abjuração",
    tradition: "arcana",
    type: "arcana",
    descricaoResumida:"Aumenta sua Defesa.",
    descricaoCompleta:"Esta magia cria uma pelicula protetora invisivel, mas tangivel, fornecendo +5 na defesa. Esse bônus é cumulativo com outras magias, mas não com bonus fornecido por armaduras.",
    range: "Pessoal",
    target: "Você",
    duration:"Cena",
    execution: "Ação Padrão",
    cost: 1,
    enhancements: [
      {custoPm: 1,descricao:"Muda execução para reação. Em vez do normal, você cria um escudo mágico que concede +5 de bônus na Defesa contra o próximo ataque que sofrer (cumulativo com outras magias, mas não com bônus fornecidos por armaduras).",},
      {custoPm: 2, descricao:"Aumenta o bônus na Defesa em +1."},
      {custoPm: 2, descricao:"Muda a duração para 1 dia."}
    ],
  },
  {
    id: "alarme",
    name: "Alarme",
    circle: 1,
    school: "Abjuração",
    tradition: "arcana", // REVISAR(livro): tradição a confirmar
    type: "arcana",
    descricaoResumida:"Avisa quando alguém invadir uma área protegida.",
    descricaoCompleta:"Você cria uma barreira invisivel que detecta qualquer criatura que tocar ou entrar na área protegida. Ao lançar a magia, você pode escolher quais criaturas podem entrar na área sem ativar seus efeitos. Alarme pode emitir um aviso telepático ou sonoro, decidido quando a magia é lançada. Um aviso telepático alerta apenas você, inclusive acordando-o se estiver dormindo, mas apenas se estiver a até 1km da área protegida. Um aviso sonoro alerta todas as criaturas em alcance longo.",
    range: "Curto",
    target: "Esfera com 9m de raio",
    duration: "1 dia",
    execution: "Ação Padrão",
    cost: 1,
    enhancements: [
      {custoPm: 2,descricao:"Muda o alcance para pessoal. A área é emanada de você."},
      {custoPm: 5,descricao:"Além do normal, você também percebe qualquer efeito de adivinhação que seja usado dentro da área ou atravesse a área. Você pode fazer um teste oposto de Misticismo contra quem usou o efeito; Se passar, tem um vislumbre de seu rosto e uma ideia aproximada de sua localização (três dias de viagem ao norte, por exemplo).",},
      {custoPm: 9,descricao:"Muda a duração para um dia ou até ser descarregada e a resistência para Vontade anula. Quando um intruso entra na área, você pode descarregar a magia. Se o intruso falhar na resistência, ficará paralisado por 1d4 rodadas. Além disso, pelas próximas 24 horas você e as criaturas escolhidas ganham +10 em testes de sobrevivência para rastrear o intruso.",},
    ]
  },
  {
    id: "resistencia-energia",
    name: "Resistência a Energia",
    circle: 1,
    school: "Abjuração",
    tradition: "ambas", // REVISAR(livro): tradição a confirmar
    type: "arcana",
    descricaoResumida:
      "Fornece resistência contra um tipo de dano a sua escolha.",
    descricaoCompleta:
      "Ao lançar esta magia, escolha entre ácido, eletricidade, fogo, frio, luz ou trevas. O alvo recebe redução de dano 10 contra o tipo de dano escolhido.",
    execution: "Ação Padrão",
    range: "Toque",
    target: "Uma criatura",
    duration: "Cena",
    cost: 1,
    enhancements: [
      {custoPm: 2,descricao:"Aumenta a redução de dano em +5."},
      {custoPm: 2,descricao:"Muda a duração para 1 dia.",prereq:"2º círculo"},
      {custoPm: 5,descricao:"Muda o alcance para curto e o alvo para criaturas escolhidas.",prereq:"3º círculo",},
      {custoPm: 5,descricao:"Muda o efeito para redução de todos os tipos listados na magia.",prereq:"3º círculo",},
      {custoPm: 9,descricao:"Muda o efeito para imunidade a um tipo listado na magia",prereq:"4º círculo."}
    ]
  },

  {
    id: "tranca-arcana",
    name: "Tranca Arcana",
    circle: 1,
    school: "Abjuração",
    tradition: "arcana",
    type: "arcana",
    descricaoResumida:"Tranca um item que possa ser aberto ou fechado.",
    descricaoCompleta:"Esta magia tranca uma porta ou outro item que possa ser aberto ou fechado (como baú, caixa, etc), aumentando a CD de testes de Força ou Ladinagem para abri-lo em +10. Você pode abrir livremente sua própria tranca sem problemas.",
    execution: "Ação Padrão",
    range: "Toque",
    target:"Um objeto Grande ou menor",
    duration: "Permanente",
    components:[
      {
        tipo: "material",
        descricao: "Chave de Bronze no valor de T$ 25.",
        quantidade: 1,
        consumido: true
      },
    ],
    cost: 1,
    enhancements: [
      {custoPm: 1,descricao:"Muda o alcance para curto e a duração para instantânea. Em vez do normal, a magia abre portas, baús e janelas trancadas"},
      {custoPm: 5,descricao:"Muda a duração para 1 semana."},
      {custoPm: 9,descricao:"Muda a duração para permanente."}
    ]
  },


  // ── 1º Círculo — Adivinhação ──────────────────────────────
  {
    id: "aviso",
    name: "Aviso",
    circle: 1,
    school: "Adivinhação",
    tradition: "divina", // REVISAR(livro): tradição a confirmar
    type: "arcana",
    descricaoResumida:"Envia um alerta telepático para uma criatura.",
    descricaoCompleta:"",
    execution: "Ação Padrão",
    cost: 1,
  },
  {
    id: "compreensao",
    name: "Compreensão",
    circle: 1,
    school: "Adivinhação",
    tradition: "ambas", // REVISAR(livro): tradição a confirmar
    type: "arcana",
    descricaoResumida:
      "Você entende qualquer coisa escrita ou falada e pode ouvir pensamentos.",
    execution: "1 minuto",
    cost: 1,
  },
  {
    id: "concentracao-combate",
    name: "Concentração de Combate",
    circle: 1,
    school: "Adivinhação",
    tradition: "divina", // REVISAR(livro): tradição a confirmar
    descricaoResumida:
      "Ao atacar, você pode rolar dois dados e ficar com o melhor.",
    execution: "1 minuto",
    cost: 1,
  },
  {
    id: "visao-mistica",
    name: "Visão Mística",
    circle: 1,
    school: "Adivinhação",
    tradition: "ambas", // REVISAR(livro): tradição a confirmar
    descricaoResumida:
      "Você pode ver auras mágicas.",
    execution: "1 minuto",
    cost: 1,
  },

  // ── 1º Círculo — Convocação ───────────────────────────────
  {
    id: "conjurar-monstro",
    name: "Conjurar Monstro",
    circle: 1,
    school: "Convocação",
    tradition: "arcana",
    descricaoResumida:
      "Convoc um monstro sob seu comando.",
    execution: "1 rodada",
    cost: 2,
  },
  {
    id: "area-escorregadia",
    name: "Área Escorregadia",
    circle: 1,
    school: "Convocação",
    tradition: "arcana",
    descricaoResumida:
      "Criaturas na área podem cair ou objeto afetado pode ser derrubado.",
    execution: "1 rodada",
    cost: 1,
  },
  {
    id: "nevoa",
    name: "Névoa",
    circle: 1,
    school: "Convocação",
    tradition: "arcana", // REVISAR(livro): tradição a confirmar
    descricaoResumida:
      "Cria uma névoa que oferece camuflagem.",
    execution: "1 rodada",
    cost: 1,
  },
    {
    id: "teia",
    name: "Teia",
    circle: 1,
    school: "Convocação",
    tradition: "arcana",
    descricaoResumida:
      "Criaturas na área ficam enredadas.",
    execution: "1 rodada",
    cost: 1,
  },
  // ── 1º Círculo — Encantamento ─────────────────────────────
  {
    id: "sono",
    name: "Sono",
    circle: 1,
    school: "Encantamento",
    tradition: "arcana",
    descricaoResumida:
      "Alvo fica fatigado ou cai em um sono profundo.",
    execution: "Ação padrão",
    cost: 1,
  },
    {
    id: "adaga-mental",
    name: "Adaga Mental",
    circle: 1,
    school: "Encantamento",
    tradition: "arcana",
    descricaoResumida:
      "Alvo sofre dano mental e pode ficar pasmo.",
    execution: "Ação padrão",
    cost: 1,
  },
    {
    id: "enfeiticar",
    name: "Enfeitiçar",
    circle: 1,
    school: "Encantamento",
    tradition: "arcana",
    descricaoResumida:
      "Alvo se torna prestativo e pode realizar um pedido seu.",
    execution: "Ação padrão",
    cost: 1,
  },
    {
    id: "hipnotismo",
    name: "Hipnotismo",
    circle: 1,
    school: "Encantamento",
    tradition: "arcana", // REVISAR(livro): tradição a confirmar
    descricaoResumida:
      "Alvos ficam fascinados.",
    execution: "Ação padrão",
    cost: 1,
  },

  // ── 1º Círculo — Evocação ─────────────────────────────────
  {
    id: "explosao-chamas",
    name: "Explosão de Chamas",
    circle: 1,
    school: "Evocação",
    tradition: "arcana",
    descricaoResumida:
      "Cone causa dano de fogo.",
    execution: "Ação padrão",
    cost: 1,
  },
  {
    id: "luz",
    name: "Luz",
    circle: 1,
    school: "Evocação",
    tradition: "ambas",
    descricaoResumida:
      "Objeto ilumina como uma tocha.",
    execution: "Ação padrão",
    cost: 1,
  },
    {
    id: "seta-infalivel",
    name: "Seta Infalível de Talude",
    circle: 1,
    school: "Evocação",
    tradition: "arcana",
    descricaoResumida:
      "Dispara setas de energia que acertam automaticamente.",
    execution: "Ação padrão",
    cost: 1,
  },
    {
    id: "toque-chocante",
    name: "Toque Chocante",
    circle: 1,
    school: "Evocação",
    tradition: "arcana",
    descricaoResumida:
      "Toque causa dano de eletricidade.",
    execution: "Ação padrão",
    cost: 1,
  },

  // ── 1º Círculo — Ilusão ───────────────────────────────────
  {
    id: "criar-ilusao",
    name: "Criar Ilusão",
    circle: 1,
    school: "Ilusão",
    tradition: "arcana",
    descricaoResumida:
      "Cria uma ilusão visual ou sonora.",
    execution: "Ação padrão",
    cost: 1,
  },
    {
      id: "disfarce-ilusorio",
      name: "Disfarce Ilusório",
      circle: 1,
      school: "Ilusão",
      tradition: "arcana",
      descricaoResumida: "Muda a aparência de uma ou mais criaturas.",
      execution: "Ação padrão",
      cost: 1,
    },
    {
      id: "imagem-espelhada",
      name: "Imagem Espelhada",
      circle: 1,
      school: "Ilusão",
      tradition: "arcana",
      descricaoResumida: " Cria duplicatas para confundir os inimigos, oferecendo bônus na Defesa.",
      execution: "Ação padrão",
      cost: 1,
    },
    {
      id: "leque-cromatico",
      name: "Leque Cromático",
      circle: 1,
      school: "Ilusão",
      tradition: "arcana",
      descricaoResumida: "Criaturas na área ficam ofuscadas ou atordoadas.",
      execution: "Ação padrão",
      cost: 1,
    },

  // ── 1º Círculo — Necromancia ──────────────────────────────
  {
    id: "amedrontar",
    name: "Amedrontar",
    circle: 1,
    school: "Necromancia",
    tradition: "arcana", // REVISAR(livro): tradição a confirmar
    descricaoResumida:
      "O alvo fica abalado ou apavorado.",
    execution: "Ação padrão",
    cost: 1,
  },
  {
    id: "escuridao",
    name: "Escuridão",
    circle: 1,
    school: "Necromancia",
    tradition: "ambas", // REVISAR(livro): tradição a confirmar
    descricaoResumida:
      "Objeto emana uma área de escuridão.",
    execution: "Ação padrão",
    cost: 1,
  },
  {
    id: "raio-enfraquecimento",
    name:"Raio do Enfraquecimento",
    circle: 1,
    school: "Necromancia",
    tradition: "arcana",
    descricaoResumida: "O alvo fica fatigado ou vulnerável.",
    execution: "Ação padrão",
    cost: 1,
  }
  ,
    {
    id: "vitalidade-fantasma",
    name:"Vitalidade Fantasma",
    circle: 1,
    school: "Necromancia",
    tradition: "arcana", // REVISAR(livro): tradição a confirmar
    descricaoResumida: "Você recebe pontos de vida temporários.",
    execution: "Ação padrão",
    cost: 1,
  },

  // ── 1º Círculo — Transmutação ─────────────────────────────
  {
    id: "arma-magica",
    name: "Arma Mágica",
    circle: 1,
    school: "Transmutação",
    tradition: "ambas", // REVISAR(livro): tradição a confirmar
    descricaoResumida:
      " Arma recebe bônus ou poderes mágicos.",
    execution: "Ação padrão",
    cost: 1,
  },
  {
    id: "primor-atletico",
    name: "Primor Atlético",
    circle: 1,
    school: "Transmutação",
    tradition: "ambas", // REVISAR(livro): tradição a confirmar
    descricaoResumida:
      "Alvo recebe bônus no deslocamento e em testes de Atletismo.",
    execution: "Ação padrão",
    cost: 2,
  },
  {
    id: "queda-suave",
    name: "Queda Suave",
    circle: 1,
    school: "Transmutação",
    tradition: "arcana",
    descricaoResumida:
      "Alvo cai lentamente.",
    execution: "Ação padrão",
    cost: 2,
  },
  {
    id: "transmutar-objetos",
    name: "Transmutar Objetos",
    circle: 1,
    school: "Transmutação",
    tradition: "arcana",
    descricaoResumida:
      "Pode consertar ou fabricar um objeto temporário.",
    execution: "Ação padrão",
    cost: 2,
  },

  // ── 2º Círculo ────────────────────────────────────────────
  {
    id: "resistencia-elementos",
    name: "Resistência a Elementos",
    circle: 2,
    school: "Abjuração",
    tradition: "ambas", // REVISAR(livro): tradição a confirmar
    descricaoResumida:
      "O alvo ganha resistência 10 contra um tipo de dano elemental escolhido (fogo, frio, elétrico, ácido ou sônico) por 10 minutos.",
    execution: "Ação padrão",
    cost: 2,
  },
  {
    id: "teia",
    name: "Teia",
    circle: 2,
    school: "Convocação",
    tradition: "arcana",
    descricaoResumida:
      "Preenche uma área de 6m de raio com teias mágicas. Criaturas na área ficam imobilizadas (Fortitude CD escapa com ação padrão).",
    execution: "Ação padrão",
    cost: 2,
  },
  {
    id: "sugestao",
    name: "Sugestão",
    circle: 2,
    school: "Encantamento",
    tradition: "arcana",
    descricaoResumida:
      "Você dá uma sugestão razoável a uma criatura que pode ouvi-lo. Ela obedece por 1 hora (Vontade CD nega).",
    execution: "Ação padrão",
    cost: 2,
  },
  {
    id: "invisibilidade",
    name: "Invisibilidade",
    circle: 2,
    school: "Ilusão",
    tradition: "arcana",
    descricaoResumida:
      "O alvo tocado torna-se invisível por 1 minuto ou até realizar um ataque. Concede +20 em Furtividade enquanto ativo.",
    execution: "Ação padrão",
    cost: 2,
  },
  {
    id: "silencio",
    name: "Silêncio",
    circle: 2,
    school: "Ilusão",
    tradition: "ambas", // REVISAR(livro): tradição a confirmar
    descricaoResumida:
      "Uma esfera de 6m de raio em ponto à escolha bloqueia qualquer som por 1 minuto. Criaturas dentro não podem conjurar magias verbais.",
    execution: "Ação padrão",
    cost: 2,
  },
  {
    id: "drenagem-de-energia",
    name: "Drenagem de Energia",
    circle: 2,
    school: "Necromancia",
    tradition: "arcana",
    descricaoResumida:
      "Toque que causa 1 nível negativo à criatura por 1 hora (Fortitude CD nega). Enquanto ativo, você ganha +1 em ataques e perícias.",
    execution: "Ação padrão",
    cost: 2,
  },
  {
    id: "levitar",
    name: "Levitar",
    circle: 2,
    school: "Transmutação",
    tradition: "arcana",
    descricaoResumida:
      "Uma criatura ou objeto de até 300kg sobe ou desce verticalmente até 6m por rodada pelo conjurador, por 1 minuto por nível.",
    execution: "Ação padrão",
    cost: 2,
  },

  // ── 3º Círculo ────────────────────────────────────────────
  {
    id: "bola-de-fogo",
    name: "Bola de Fogo",
    circle: 3,
    school: "Evocação",
    tradition: "arcana",
    descricaoResumida:
      "Uma esfera ígnea explode em ponto escolhido, causando 5d6 de dano de fogo em 6m de raio. Reflexos CD reduz à metade.",
    execution: "Ação padrão",
    cost: 3,
  },
  {
    id: "relampago",
    name: "Relâmpago",
    circle: 3,
    school: "Evocação",
    tradition: "arcana",
    descricaoResumida:
      "Um raio de 18m de comprimento e 1,5m de largura causa 5d6 de dano elétrico a todos em sua trajetória. Reflexos CD reduz à metade.",
    execution: "Ação padrão",
    cost: 3,
  },
  {
    id: "animacao-de-mortos",
    name: "Animação de Mortos",
    circle: 3,
    school: "Necromancia",
    tradition: "ambas", // REVISAR(livro): tradição a confirmar
    descricaoResumida:
      "Reanima até dois cadáveres em alcance médio como zumbis ou esqueletos que obedecem suas ordens por 1 dia por nível.",
    execution: "Ação padrão",
    cost: 3,
  },
  {
    id: "voo",
    name: "Voo",
    circle: 3,
    school: "Transmutação",
    tradition: "arcana",
    descricaoResumida:
      "Uma criatura tocada ganha deslocamento de voo de 12m (manobralidade boa) por 1 minuto por nível.",
    execution: "Ação padrão",
    cost: 3,
  },

  // ── 4º Círculo ────────────────────────────────────────────
  {
    id: "muro-de-fogo",
    name: "Muro de Fogo",
    circle: 4,
    school: "Evocação",
    tradition: "arcana", // REVISAR(livro): tradição a confirmar
    descricaoResumida:
      "Cria um muro de chamas de até 6m de comprimento e 4m de altura. Criaturas que atravessam sofrem 4d8+caster de dano de fogo.",
    execution: "Ação padrão",
    cost: 4,
  },
  {
    id: "fantasma-devorador",
    name: "Fantasma Devorador",
    circle: 4,
    school: "Necromancia",
    tradition: "arcana",
    descricaoResumida:
      "Invoca um fantasma que persegue e ataca um alvo por 1 hora. O fantasma causa 1d8 de dano por rodada e só pode ser ferido por magia.",
    execution: "Ação padrão",
    cost: 4,
  },

  // ── 5º Círculo ────────────────────────────────────────────
  {
    id: "meteorito",
    name: "Chuva de Meteoros",
    circle: 5,
    school: "Evocação",
    tradition: "arcana",
    descricaoResumida:
      "Quatro meteoritos caem em pontos à sua escolha em alcance longo. Cada um causa 6d6 de dano de fogo e contusão em 3m de raio.",
    execution: "Ação padrão",
    cost: 6,
  },
  {
    id: "parar-o-tempo",
    name: "Parar o Tempo",
    circle: 5,
    school: "Transmutação",
    tradition: "arcana",
    descricaoResumida:
      "Você congela o fluxo do tempo por 1d4+1 rodadas exclusivamente para você. Outras criaturas ficam paralisadas durante esse período.",
    execution: "Ação padrão",
    cost: 6,
  },
];

export const SPELLS_BY_ID: Record<string, SpellDef> = Object.fromEntries(
  SPELLS.map((s) => [s.id, s])
);
