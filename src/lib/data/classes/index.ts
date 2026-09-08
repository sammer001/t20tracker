// ============================================================
// REGISTRO DE CLASSES — fonte da verdade do catálogo (Parte A)
// ============================================================
//
// Indexado pelo slug do nome (mesma convenção de CLASS_ABILITIES /
// CLASS_PROFICIENCIES). Adicionar uma classe = criar um arquivo e
// registrá-lo aqui; nenhum componente precisa mudar.
//
// As 14 classes do livro básico estão registradas. pvBase/pvPerLevel/
// pmPerLevel alimentam deriveCharacter (ver character.ts) — sem entrada
// aqui, pvPerLevel cai para 0 e o PV para de crescer ao subir de nível.
//
// DECISÃO DE CUTOVER (2026-07): este catálogo NÃO será deletado — ele passou a
// ter um papel real (PV/PM por nível). Também NÃO será feito o cutover completo
// agora: a concessão de habilidades/proficiências durante o jogo continua 100%
// no legado (classGrants + CLASS_ABILITIES em character.ts), que funciona e é
// coberto por catalog-parity.test.ts (28/28). Migrar collectGrants para ler
// getClassGrants() daqui é uma refatoração grande sem ganho funcional — fica
// deferida. Ver docs/superpowers/plans/2026-06-10-cutover-catalogo-classe.md.

import type { ClassDef } from "./types";
import type { Grant, AttrKey } from "../../../types/grants";
import { classSlug } from "../../constants/classAbilities";
import { CLERIGO } from "./clerigo";
import { GUERREIRO } from "./guerreiro";
import { ARCANISTA } from "./arcanista";
import { BARDO } from "./bardo";
import { DRUIDA } from "./druida";
import { BARBARO } from "./barbaro";
import { BUCANEIRO } from "./bucaneiro";
import { CACADOR } from "./cacador";
import { CAVALEIRO } from "./cavaleiro";
import { INVENTOR } from "./inventor";
import { LADINO } from "./ladino";
import { LUTADOR } from "./lutador";
import { NOBRE } from "./nobre";
import { PALADINO } from "./paladino";
import { TREINADOR } from "./treinador";
import { ALQUIMISTA_VARIANTE } from "./alquimista-variante";
import { ATLETA_VARIANTE } from "./atleta-variante";
import { BURGUES_VARIANTE } from "./burgues-variante";
import { DUELISTA_VARIANTE } from "./duelista-variante";
import { ERMITAO_VARIANTE } from "./ermitao-variante";
import { INOVADOR_VARIANTE } from "./inovador-variante";
import { MACHADO_PEDRA_VARIANTE } from "./machado-pedra-variante";
import { MAGIMARCIALISTA_VARIANTE } from "./magimarcialista-variante";
import { NECROMANTE_VARIANTE } from "./necromante-variante";
import { SANTO_VARIANTE } from "./santo-variante";
import { SETEIRO_VARIANTE } from "./seteiro-variante";
import { USURPADOR_VARIANTE } from "./usurpador-variante";
import { VASSALO_VARIANTE } from "./vassalo-variante";
import { VENTANISTA_VARIANTE } from "./ventanista-variante";

export type { ClassDef } from "./types";

export const CLASS_DEFS: Record<string, ClassDef> = {
  clerigo: CLERIGO,
  guerreiro: GUERREIRO,
  arcanista: ARCANISTA,
  bardo: BARDO,
  druida: DRUIDA,
  barbaro: BARBARO,
  bucaneiro: BUCANEIRO,
  cacador: CACADOR,
  cavaleiro: CAVALEIRO,
  inventor: INVENTOR,
  ladino: LADINO,
  lutador: LUTADOR,
  nobre: NOBRE,
  paladino: PALADINO,
  // ── Heróis de Arton ──
  // Chaves = classSlug(name) — mesma convenção do resto do registro (nome
  // exibido, não o nome do arquivo/const). "-variante" só existe no arquivo,
  // para não colidir com um eventual arquivo futuro de mesmo nome.
  treinador: TREINADOR,
  alquimista: ALQUIMISTA_VARIANTE,
  atleta: ATLETA_VARIANTE,
  burgues: BURGUES_VARIANTE,
  duelista: DUELISTA_VARIANTE,
  ermitao: ERMITAO_VARIANTE,
  inovador: INOVADOR_VARIANTE,
  "machado de pedra": MACHADO_PEDRA_VARIANTE,
  magimarcialista: MAGIMARCIALISTA_VARIANTE,
  necromante: NECROMANTE_VARIANTE,
  santo: SANTO_VARIANTE,
  seteiro: SETEIRO_VARIANTE,
  usurpador: USURPADOR_VARIANTE,
  vassalo: VASSALO_VARIANTE,
  ventanista: VENTANISTA_VARIANTE,
};

export function getClassDef(className: string | undefined): ClassDef | undefined {
  if (!className) return undefined;
  return CLASS_DEFS[classSlug(className)];
}

// Expressa a ClassDef inteira como Grant[] (level-aware). Proficiências e
// perícias fixas são features de 1º nível, então também viram grants — assim
// o ClassDef fica 100% no contrato e o pipeline as deriva como qualquer fonte.
export function classDefGrants(def: ClassDef, level: number): Grant[] {
  const out: Grant[] = [];
  for (const id of def.proficiencyIds) out.push({ type: "proficiency", proficiencyId: id });
  for (const sk of def.fixedSkills) out.push({ type: "skill", skill: sk });
  for (const [lvlStr, grants] of Object.entries(def.grantsByLevel)) {
    if (Number(lvlStr) <= level) out.push(...grants);
  }
  return out;
}

// Conveniência: grants da classe por nome + nível (undefined → []).
export function getClassGrants(className: string | undefined, level: number): Grant[] {
  const def = getClassDef(className);
  return def ? classDefGrants(def, level) : [];
}

// Modificador que ESTA classe soma ao PM a cada nível (0 na maioria delas).
// `chaveArcana` só é consultada por quem declara "chave" (o Arcanista, cujo
// atributo-chave depende do Caminho). Fora do motor não há Caminho resolvido,
// então o chamador passa a melhor aproximação que tiver.
export function pmAttrModDaClasse(
  className: string | undefined,
  modOf: (attr: AttrKey) => number,
  chaveArcana: AttrKey = "int"
): number {
  const attr = getClassDef(className)?.pmAttributePerLevel ?? null;
  if (!attr) return 0;
  return modOf(attr === "chave" ? chaveArcana : attr);
}
