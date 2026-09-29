// ============================================================
// FATIA: PERÍCIAS TREINADAS
// ============================================================
// Dois blocos, com regras diferentes, e é por isso que são duas listas:
//
//   classTrainedSkills  escolhidas dentre as PERMITIDAS PELA CLASSE. Não
//                       incluem as fixas — essas já vêm treinadas.
//   intTrainedSkills    concedidas pelo modificador de INTELIGÊNCIA, e essas
//                       podem ser QUALQUER perícia, dentro ou fora da classe.
//
// Separar não é capricho de modelagem: os orçamentos são independentes (a
// classe dá N escolhas, a Inteligência dá outras tantas) e a UI mostra os dois
// blocos em separado. Fundir as listas perderia de qual balde cada perícia veio.

import type { CriadorDeFatia } from "./tipos";

export interface FatiaDePericias {
  classTrainedSkills: string[];
  intTrainedSkills: string[];
  toggleClassSkill: (skillName: string) => void;
  // `budget` = modificador de INT final, que só o MOTOR sabe calcular (raça,
  // bônus flexível, poderes, itens). Quem chama é a UI, que já o tem de
  // derived.modifiers.int — mesma disciplina de updatePm(value, max).
  toggleIntSkill: (skillName: string, budget: number) => void;
  clearTrainedSkills: () => void;
  setTrainedSkills: (classSkills: string[], intSkills: string[]) => void;
}

export const criarFatiaDePericias: CriadorDeFatia<FatiaDePericias> = (set) => ({
  classTrainedSkills: [],
  intTrainedSkills: [],

  toggleClassSkill: (skillName) =>
    set((state) => {
      if (!state.character) return;
      const primaryClass = state.character.classes[0]?.class;
      if (!primaryClass) return;

      // Perícias fixas já são treinadas — não entram nas escolhas
      if (primaryClass.fixedSkills.includes(skillName)) return;
      // Só perícias da lista da classe são elegíveis no Bloco 1
      if (!primaryClass.classSkills.includes(skillName)) return;

      const current = state.classTrainedSkills;

      if (current.includes(skillName)) {
        state.classTrainedSkills = current.filter((s) => s !== skillName);
        return;
      }

      // Limite da Classe = escolhas base da classe (independe de INT)
      const budget = Math.max(0, primaryClass.flexibleSkillChoices);
      if (current.length >= budget) return;

      // Integridade anti-duplicação: se a perícia já tinha sido paga com
      // bônus de INT, promove-a para a classe (libera o slot de INT) para
      // que ela nunca apareça duas vezes em allTrainedSkills.
      state.intTrainedSkills = state.intTrainedSkills.filter((s) => s !== skillName);
      state.classTrainedSkills = [...current, skillName];
    }),

  // ── Bloco 2: perícias bônus pelo MODIFICADOR DE INTELIGÊNCIA ─
  toggleIntSkill: (skillName, budget) =>
    set((state) => {
      if (!state.character) return;
      const primaryClass = state.character.classes[0]?.class;
      if (!primaryClass) return;

      const current = state.intTrainedSkills;

      if (current.includes(skillName)) {
        state.intTrainedSkills = current.filter((s) => s !== skillName);
        return;
      }

      // ─── REGRA DE OURO ───────────────────────────────────────
      // Não se gasta um bônus de INT numa perícia que a classe já cobre:
      // seja fixa, seja já escolhida como perícia de classe (Bloco 1).
      if (primaryClass.fixedSkills.includes(skillName)) return;
      if (state.classTrainedSkills.includes(skillName)) return;

      // Limite = modificador de INT final, vindo do motor pela UI. Já houve
      // uma conta paralela aqui (baseInt + coluna intBonus da raça + bônus
      // flexível) que ignorava grants: com um poder de +1 INT a tela
      // oferecia a vaga e a store a recusava em silêncio.
      if (current.length >= Math.max(0, budget)) return;

      state.intTrainedSkills = [...current, skillName];
    }),

  clearTrainedSkills: () =>
    set((state) => {
      state.classTrainedSkills = [];
      state.intTrainedSkills = [];
    }),

  // Atribuição direta, sem passar pelos orçamentos de toggleClassSkill/
  // toggleIntSkill — uso: restaurar um snapshot exato (ex.: cancelar uma
  // edição de perícias na ficha já salva, ver EditTrainedSkillsPanel).
  setTrainedSkills: (classSkills, intSkills) =>
    set((state) => {
      state.classTrainedSkills = classSkills;
      state.intTrainedSkills = intSkills;
    }),
});
