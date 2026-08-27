import { describe, it, expect } from "vitest";
import {
  PUBLICACAO_INICIAL,
  descreverPresenca,
  formatarDesde,
  frasePresenca,
  proximaPublicacao,
  resolverPresenca,
  resumirPresenca,
  statusDe,
  type PresenceMeta,
} from "./presence";

const T0 = Date.parse("2026-08-27T12:00:00.000Z");
const min = (n: number) => T0 + n * 60_000;

function meta(over: Partial<PresenceMeta> & { user_id: string }): PresenceMeta {
  return { display_name: "Fulano", status: "online", desde: new Date(T0).toISOString(), ...over };
}

describe("resolverPresenca", () => {
  it("mapeia cada usuário do estado do canal para um status", () => {
    const p = resolverPresenca({
      a: [meta({ user_id: "a" })],
      b: [meta({ user_id: "b", status: "ausente" })],
    });
    expect(p.get("a")?.status).toBe("online");
    expect(p.get("b")?.status).toBe("ausente");
    expect(p.get("a")?.desde).toBe(T0);
  });

  it("com duas abas do mesmo jogador, a que está em foco vence", () => {
    const p = resolverPresenca({
      a: [
        meta({ user_id: "a", status: "ausente", desde: new Date(min(1)).toISOString() }),
        meta({ user_id: "a", status: "online", desde: new Date(min(3)).toISOString() }),
      ],
    });
    expect(p.get("a")?.status).toBe("online");
    expect(p.get("a")?.desde).toBe(min(3));
  });

  it("guarda o `desde` mais antigo do status vencedor — trocar de aba não reinicia o contador", () => {
    const p = resolverPresenca({
      a: [
        meta({ user_id: "a", desde: new Date(min(10)).toISOString() }),
        meta({ user_id: "a", desde: new Date(min(2)).toISOString() }),
      ],
    });
    expect(p.get("a")?.desde).toBe(min(2));
  });

  it("aceita o online_at das abas em build antiga", () => {
    const p = resolverPresenca({
      a: [{ user_id: "a", display_name: "Fulano", online_at: new Date(min(5)).toISOString() }],
    });
    expect(p.get("a")).toEqual({ status: "online", desde: min(5) });
  });

  it("não quebra com estado vazio, meta sem user_id ou timestamp inválido", () => {
    expect(resolverPresenca(null).size).toBe(0);
    expect(resolverPresenca({}).size).toBe(0);
    const p = resolverPresenca({
      x: [{ user_id: "", display_name: "?" }] as PresenceMeta[],
      y: [meta({ user_id: "y", desde: "não é data" })],
    });
    expect(p.size).toBe(1);
    expect(p.get("y")).toEqual({ status: "online", desde: null });
  });
});

describe("statusDe", () => {
  it("quem não está no canal é offline", () => {
    const p = resolverPresenca({ a: [meta({ user_id: "a" })] });
    expect(statusDe(p, "a")).toBe("online");
    expect(statusDe(p, "z")).toBe("offline");
    expect(statusDe(undefined, "a")).toBe("offline");
  });
});

describe("formatarDesde", () => {
  it("escreve o tempo na maior unidade que couber", () => {
    expect(formatarDesde(min(0), min(0.5))).toBe("agora mesmo");
    expect(formatarDesde(min(0), min(7))).toBe("há 7 min");
    expect(formatarDesde(min(0), min(59))).toBe("há 59 min");
    expect(formatarDesde(min(0), min(60))).toBe("há 1 h");
    expect(formatarDesde(min(0), min(60 * 25))).toBe("há 1 d");
  });

  it("cala a boca sem timestamp ou com relógio adiantado do outro cliente", () => {
    expect(formatarDesde(null, T0)).toBeNull();
    expect(formatarDesde(min(5), T0)).toBeNull();
  });
});

describe("descreverPresenca", () => {
  it("descreve online, ausente e offline", () => {
    expect(descreverPresenca("Arus", "online", min(0), min(7))).toBe("Arus está on-line há 7 min");
    expect(descreverPresenca("Arus", "ausente", min(0), min(7))).toBe("Arus está ausente há 7 min");
    expect(descreverPresenca("Arus", "offline", min(0), min(7))).toBe("Arus está off-line");
  });

  it("evita 'está on-line agora mesmo' virar frase torta no recém-ausente", () => {
    expect(descreverPresenca("Arus", "ausente", min(0), min(0.2))).toBe("Arus ficou ausente agora mesmo");
    expect(descreverPresenca("Arus", "online", min(0), min(0.2))).toBe("Arus está on-line agora mesmo");
  });

  it("sem timestamp confiável, fica só no status", () => {
    expect(descreverPresenca("Arus", "online", null, T0)).toBe("Arus está on-line");
  });
});

describe("resumirPresenca / frasePresenca", () => {
  const presencas = resolverPresenca({
    a: [meta({ user_id: "a" })],
    b: [meta({ user_id: "b", status: "ausente" })],
    c: [meta({ user_id: "c" })],
  });

  it("conta cada status dentro do roster", () => {
    expect(resumirPresenca(["a", "b", "c", "d"], presencas)).toEqual({
      online: 2,
      ausente: 1,
      offline: 1,
      total: 4,
    });
  });

  it("ignora quem está no canal mas não é da mesa", () => {
    expect(resumirPresenca(["a"], presencas)).toEqual({ online: 1, ausente: 0, offline: 0, total: 1 });
  });

  it("escreve o resumo do cabeçalho", () => {
    expect(frasePresenca(resumirPresenca(["a", "b", "c", "d"], presencas))).toBe(
      "2 de 4 on-line · 1 ausente"
    );
    expect(frasePresenca(resumirPresenca(["a", "c"], presencas))).toBe("2 de 2 on-line");
    expect(frasePresenca(resumirPresenca([], presencas))).toBe("Ninguém na mesa ainda");
  });

  it("pluraliza ausentes", () => {
    const p = resolverPresenca({
      a: [meta({ user_id: "a", status: "ausente" })],
      b: [meta({ user_id: "b", status: "ausente" })],
    });
    expect(frasePresenca(resumirPresenca(["a", "b"], p))).toBe("0 de 2 on-line · 2 ausentes");
  });
});

describe("proximaPublicacao", () => {
  const base = { userId: "a", nome: "Arus" };
  const t = (n: number) => new Date(min(n)).toISOString();

  it("anuncia o primeiro status ao entrar no canal", () => {
    const r = proximaPublicacao(PUBLICACAO_INICIAL, { ...base, status: "online", agora: t(0) });
    expect(r?.estado).toEqual({ status: "online", desde: t(0) });
    expect(r?.meta).toEqual({
      user_id: "a",
      display_name: "Arus",
      status: "online",
      desde: t(0),
      online_at: t(0),
    });
  });

  it("não republica o mesmo status — track é broadcast pra sala inteira", () => {
    const atual = { status: "online" as const, desde: t(0) };
    expect(proximaPublicacao(atual, { ...base, status: "online", agora: t(9) })).toBeNull();
  });

  it("reinicia o cronômetro quando o jogador muda de status", () => {
    const atual = { status: "online" as const, desde: t(0) };
    const r = proximaPublicacao(atual, { ...base, status: "ausente", agora: t(9) });
    expect(r?.estado).toEqual({ status: "ausente", desde: t(9) });
  });

  it("republica sem mexer no `desde` quando o nome chega depois", () => {
    const atual = { status: "online" as const, desde: t(0) };
    const r = proximaPublicacao(atual, {
      ...base,
      nome: "Arus, o Caçador",
      status: "online",
      agora: t(9),
      forcar: true,
    });
    expect(r?.meta.display_name).toBe("Arus, o Caçador");
    expect(r?.estado.desde).toBe(t(0));
  });

  it("reconexão reanuncia o estado antigo — não vira 'entrou agora'", () => {
    // Depois de cair, o canal novo começa sem meta nenhum: precisa republicar
    // mesmo com o status igual, mas quem estava on-line há 40 min continua
    // on-line há 40 min.
    const atual = { status: "online" as const, desde: t(0) };
    const r = proximaPublicacao(atual, { ...base, status: "online", agora: t(40), forcar: true });
    expect(r?.estado).toEqual({ status: "online", desde: t(0) });
  });

  it("sem usuário logado não publica nada", () => {
    expect(
      proximaPublicacao(PUBLICACAO_INICIAL, { ...base, userId: "", status: "online", agora: t(0) })
    ).toBeNull();
  });
});
