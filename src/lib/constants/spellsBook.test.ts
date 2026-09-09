// ============================================================
// Catálogo de magias × Livro Básico — paridade de 1º a 5º círculo
// ============================================================
// A tabela abaixo foi transcrita do capítulo de Magia do Tormenta20 (Jogo do
// Ano), das descrições de magia de 1º a 5º círculo. Cada linha é a linha de
// cabeçalho da magia no livro:
//
//     Abençoar Alimentos → "Divina 1 (Transmutação)"
//
// O livro escreve **Universal** para a magia que consta nas duas listas; no
// catálogo isso é `tradition: "ambas"`.
//
// Por que este teste existe: a tradição de cada magia é o que decide o que um
// conjurador enxerga no grimório (Druida/Clérigo só veem divinas, Bardo só
// arcanas até ganhar Aumentar Repertório etc.). Um erro de uma letra aqui
// libera magia errada para a classe inteira, e nenhum outro teste pega isso —
// os outros conferem a REGRA de acesso, não o DADO da magia.
import { describe, it, expect } from "vitest";
import { SPELLS, SPELLS_LEARNABLE } from "./spells";

type BookRow = [name: string, circle: number, school: string, tradition: string];

const LIVRO: BookRow[] = [

  // ── 1º círculo (53 magias) ──
  ["Abençoar Alimentos", 1, "Transmutação", "divina"],
  ["Acalmar Animal", 1, "Encantamento", "divina"],
  ["Adaga Mental", 1, "Encantamento", "arcana"],
  ["Alarme", 1, "Abjuração", "arcana"],
  ["Amedrontar", 1, "Necromancia", "arcana"],
  ["Arma Espiritual", 1, "Convocação", "divina"],
  ["Arma Mágica", 1, "Transmutação", "ambas"],
  ["Armadura Arcana", 1, "Abjuração", "arcana"],
  ["Armamento da Natureza", 1, "Transmutação", "divina"],
  ["Aviso", 1, "Adivinhação", "ambas"],
  ["Bênção", 1, "Encantamento", "divina"],
  ["Caminhos da Natureza", 1, "Convocação", "divina"],
  ["Comando", 1, "Encantamento", "divina"],
  ["Compreensão", 1, "Adivinhação", "ambas"],
  ["Concentração de Combate", 1, "Adivinhação", "arcana"],
  ["Conjurar Monstro", 1, "Convocação", "arcana"],
  ["Consagrar", 1, "Evocação", "divina"],
  ["Controlar Plantas", 1, "Transmutação", "divina"],
  ["Criar Elementos", 1, "Convocação", "divina"],
  ["Criar Ilusão", 1, "Ilusão", "arcana"],
  ["Curar Ferimentos", 1, "Evocação", "divina"],
  ["Despedaçar", 1, "Evocação", "divina"],
  ["Detectar Ameaças", 1, "Adivinhação", "divina"],
  ["Disfarce Ilusório", 1, "Ilusão", "arcana"],
  ["Enfeitiçar", 1, "Encantamento", "arcana"],
  ["Escudo da Fé", 1, "Abjuração", "divina"],
  ["Escuridão", 1, "Necromancia", "ambas"],
  ["Explosão de Chamas", 1, "Evocação", "arcana"],
  ["Hipnotismo", 1, "Encantamento", "arcana"],
  ["Imagem Espelhada", 1, "Ilusão", "arcana"],
  ["Infligir Ferimentos", 1, "Necromancia", "divina"],
  ["Leque Cromático", 1, "Ilusão", "arcana"],
  ["Luz", 1, "Evocação", "ambas"],
  ["Névoa", 1, "Convocação", "ambas"],
  ["Orientação", 1, "Adivinhação", "divina"],
  ["Perdição", 1, "Necromancia", "divina"],
  ["Primor Atlético", 1, "Transmutação", "arcana"],
  ["Profanar", 1, "Necromancia", "divina"],
  ["Proteção Divina", 1, "Abjuração", "divina"],
  ["Queda Suave", 1, "Transmutação", "arcana"],
  ["Raio do Enfraquecimento", 1, "Necromancia", "arcana"],
  ["Resistência a Energia", 1, "Abjuração", "ambas"],
  ["Santuário", 1, "Abjuração", "divina"],
  ["Seta Infalível de Talude", 1, "Evocação", "arcana"],
  ["Sono", 1, "Encantamento", "arcana"],
  ["Suporte Ambiental", 1, "Abjuração", "divina"],
  ["Teia", 1, "Convocação", "arcana"],
  ["Toque Chocante", 1, "Evocação", "arcana"],
  ["Tranca Arcana", 1, "Abjuração", "arcana"],
  ["Tranquilidade", 1, "Encantamento", "divina"],
  ["Transmutar Objetos", 1, "Transmutação", "arcana"],
  ["Visão Mística", 1, "Adivinhação", "ambas"],
  ["Vitalidade Fantasma", 1, "Necromancia", "arcana"],

  // ── 2º círculo (41 magias) ──
  ["Aliado Animal", 2, "Encantamento", "divina"],
  ["Alterar Tamanho", 2, "Transmutação", "arcana"],
  ["Aparência Perfeita", 2, "Ilusão", "arcana"],
  ["Augúrio", 2, "Adivinhação", "divina"],
  ["Bola de Fogo", 2, "Evocação", "arcana"],
  ["Campo de Força", 2, "Abjuração", "arcana"],
  ["Camuflagem Ilusória", 2, "Ilusão", "arcana"],
  ["Círculo da Justiça", 2, "Abjuração", "divina"],
  ["Condição", 2, "Adivinhação", "divina"],
  ["Conjurar Mortos-Vivos", 2, "Necromancia", "ambas"],
  ["Desespero Esmagador", 2, "Encantamento", "arcana"],
  ["Dissipar Magia", 2, "Abjuração", "ambas"],
  ["Enxame de Pestes", 2, "Convocação", "divina"],
  ["Esculpir Sons", 2, "Ilusão", "arcana"],
  ["Físico Divino", 2, "Transmutação", "divina"],
  ["Flecha Ácida", 2, "Evocação", "arcana"],
  ["Globo da Verdade de Gwen", 2, "Adivinhação", "divina"],
  ["Invisibilidade", 2, "Ilusão", "arcana"],
  ["Ligação Telepática", 2, "Adivinhação", "arcana"],
  ["Localização", 2, "Adivinhação", "arcana"],
  ["Marca da Obediência", 2, "Encantamento", "ambas"],
  ["Mente Divina", 2, "Adivinhação", "divina"],
  ["Metamorfose", 2, "Transmutação", "arcana"],
  ["Miasma Mefítico", 2, "Necromancia", "divina"],
  ["Montaria Arcana", 2, "Convocação", "arcana"],
  ["Oração", 2, "Encantamento", "divina"],
  ["Purificação", 2, "Evocação", "divina"],
  ["Raio Solar", 2, "Evocação", "divina"],
  ["Relâmpago", 2, "Evocação", "arcana"],
  ["Runa de Proteção", 2, "Abjuração", "ambas"],
  ["Salto Dimensional", 2, "Convocação", "arcana"],
  ["Servos Invisíveis", 2, "Convocação", "arcana"],
  ["Silêncio", 2, "Ilusão", "divina"],
  ["Soco de Arsenal", 2, "Convocação", "divina"],
  ["Sopro das Uivantes", 2, "Evocação", "arcana"],
  ["Sussurros Insanos", 2, "Encantamento", "arcana"],
  ["Tempestade Divina", 2, "Evocação", "divina"],
  ["Toque Vampírico", 2, "Necromancia", "arcana"],
  ["Velocidade", 2, "Transmutação", "arcana"],
  ["Vestimenta da Fé", 2, "Abjuração", "divina"],
  ["Voz Divina", 2, "Adivinhação", "divina"],

  // ── 3º círculo (36 magias) ──
  ["Âncora Dimensional", 3, "Abjuração", "arcana"],
  ["Anular a Luz", 3, "Necromancia", "divina"],
  ["Banimento", 3, "Abjuração", "divina"],
  ["Barragem Elemental de Vectorius", 3, "Evocação", "arcana"],
  ["Coluna de Chamas", 3, "Evocação", "divina"],
  ["Comunhão com a Natureza", 3, "Adivinhação", "divina"],
  ["Contato Extraplanar", 3, "Adivinhação", "arcana"],
  ["Controlar Água", 3, "Transmutação", "divina"],
  ["Despertar Consciência", 3, "Encantamento", "divina"],
  ["Dificultar Detecção", 3, "Abjuração", "arcana"],
  ["Dispersar as Trevas", 3, "Evocação", "divina"],
  ["Enxame Rubro de Ichabod", 3, "Convocação", "arcana"],
  ["Erupção Glacial", 3, "Evocação", "arcana"],
  ["Globo de Invulnerabilidade", 3, "Abjuração", "arcana"],
  ["Heroísmo", 3, "Encantamento", "divina"],
  ["Ilusão Lacerante", 3, "Ilusão", "arcana"],
  ["Imobilizar", 3, "Encantamento", "ambas"],
  ["Lança Ígnea de Aleph", 3, "Evocação", "arcana"],
  ["Lendas e Histórias", 3, "Adivinhação", "ambas"],
  ["Manto de Sombras", 3, "Ilusão", "ambas"],
  ["Missão Divina", 3, "Encantamento", "divina"],
  ["Muralha Elemental", 3, "Evocação", "arcana"],
  ["Pele de Pedra", 3, "Transmutação", "ambas"],
  ["Poeira da Podridão", 3, "Necromancia", "divina"],
  ["Potência Divina", 3, "Transmutação", "divina"],
  ["Proteção contra Magia", 3, "Abjuração", "divina"],
  ["Selo de Mana", 3, "Encantamento", "ambas"],
  ["Servo Morto-Vivo", 3, "Necromancia", "ambas"],
  ["Sopro da Salvação", 3, "Evocação", "divina"],
  ["Telecinesia", 3, "Transmutação", "arcana"],
  ["Teletransporte", 3, "Convocação", "arcana"],
  ["Tentáculos de Trevas", 3, "Necromancia", "arcana"],
  ["Transformação de Guerra", 3, "Transmutação", "arcana"],
  ["Viagem Arbórea", 3, "Convocação", "divina"],
  ["Vidência", 3, "Adivinhação", "ambas"],
  ["Voo", 3, "Transmutação", "arcana"],

  // ── 4º círculo (30 magias) ──
  ["Alterar Memória", 4, "Encantamento", "arcana"],
  ["Animar Objetos", 4, "Transmutação", "arcana"],
  ["Assassino Fantasmagórico", 4, "Necromancia", "arcana"],
  ["Campo Antimagia", 4, "Abjuração", "arcana"],
  ["Círculo da Restauração", 4, "Evocação", "divina"],
  ["Cólera de Azgher", 4, "Evocação", "divina"],
  ["Conceder Milagre", 4, "Encantamento", "divina"],
  ["Conjurar Elemental", 4, "Convocação", "arcana"],
  ["Controlar a Gravidade", 4, "Transmutação", "arcana"],
  ["Controlar o Clima", 4, "Transmutação", "divina"],
  ["Cúpula de Repulsão", 4, "Abjuração", "divina"],
  ["Desintegrar", 4, "Transmutação", "arcana"],
  ["Duplicata Ilusória", 4, "Ilusão", "arcana"],
  ["Explosão Caleidoscópica", 4, "Ilusão", "arcana"],
  ["Forma Etérea", 4, "Transmutação", "arcana"],
  ["Guardião Divino", 4, "Convocação", "divina"],
  ["Libertação", 4, "Abjuração", "ambas"],
  ["Ligação Sombria", 4, "Necromancia", "divina"],
  ["Manto do Cruzado", 4, "Evocação", "divina"],
  ["Mão Poderosa de Talude", 4, "Convocação", "arcana"],
  ["Marionete", 4, "Encantamento", "arcana"],
  ["Muralha de Ossos", 4, "Necromancia", "ambas"],
  ["Premonição", 4, "Adivinhação", "divina"],
  ["Raio Polar", 4, "Evocação", "arcana"],
  ["Relâmpago Flamejante de Reynard", 4, "Evocação", "arcana"],
  ["Sonho", 4, "Adivinhação", "arcana"],
  ["Talho Invisível de Edauros", 4, "Evocação", "arcana"],
  ["Terremoto", 4, "Evocação", "divina"],
  ["Viagem Planar", 4, "Convocação", "ambas"],
  ["Visão da Verdade", 4, "Adivinhação", "ambas"],

  // ── 5º círculo (24 magias) ──
  ["Alterar Destino", 5, "Adivinhação", "arcana"],
  ["Aprisionamento", 5, "Abjuração", "arcana"],
  ["Aura Divina", 5, "Abjuração", "divina"],
  ["Buraco Negro", 5, "Convocação", "ambas"],
  ["Chuva de Meteoros", 5, "Convocação", "arcana"],
  ["Controlar o Tempo", 5, "Transmutação", "arcana"],
  ["Deflagração de Mana", 5, "Evocação", "arcana"],
  ["Desejo", 5, "Transmutação", "arcana"],
  ["Engenho de Mana", 5, "Abjuração", "arcana"],
  ["Fúria do Panteão", 5, "Evocação", "divina"],
  ["Intervenção Divina", 5, "Convocação", "divina"],
  ["Invulnerabilidade", 5, "Abjuração", "ambas"],
  ["Lágrimas de Wynna", 5, "Abjuração", "divina"],
  ["Legião", 5, "Encantamento", "arcana"],
  ["Mata-Dragão", 5, "Evocação", "arcana"],
  ["Palavra Primordial", 5, "Encantamento", "ambas"],
  ["Possessão", 5, "Encantamento", "arcana"],
  ["Projetar Consciência", 5, "Adivinhação", "ambas"],
  ["Reanimação Impura", 5, "Necromancia", "divina"],
  ["Réquiem", 5, "Ilusão", "arcana"],
  ["Roubar a Alma", 5, "Necromancia", "ambas"],
  ["Segunda Chance", 5, "Evocação", "divina"],
  ["Semiplano", 5, "Convocação", "arcana"],
  ["Sombra Assassina", 5, "Ilusão", "arcana"],
];

describe("catálogo de magias × Livro Básico (1º–5º círculo)", () => {
  const porNome = new Map(SPELLS.map((s) => [s.name, s]));

  it.each(LIVRO)("%s (%iº) confere com o livro", (name, circle, school, tradition) => {
    const magia = porNome.get(name);
    expect(magia, `magia "${name}" não existe no catálogo`).toBeDefined();
    expect({
      circle: magia!.circle,
      school: magia!.school,
      tradition: magia!.tradition,
    }).toEqual({ circle, school, tradition });
  });

  it("não tem magia aprendível fora do livro", () => {
    const doLivro = new Set(LIVRO.map(([name]) => name));
    const sobrando = SPELLS_LEARNABLE.filter(
      (s) => s.circle >= 1 && s.circle <= 5 && !doLivro.has(s.name)
    ).map((s) => `${s.name} (${s.circle}º)`);
    expect(sobrando).toEqual([]);
  });

  it("Raio Arcano fica no catálogo, mas só como concessão", () => {
    // Poder de classe do Arcanista cadastrado como magia para aparecer na
    // ficha e no dock de rolagem — não é magia do capítulo de Magia e não
    // pode virar opção de escolha em lugar nenhum.
    const raio = porNome.get("Raio Arcano");
    expect(raio?.grantedOnly).toBe(true);
    expect(SPELLS_LEARNABLE.some((s) => s.id === "raio-arcano")).toBe(false);
  });
});
