import { describe, expect, it } from "vitest";

import {
  ehNovo,
  filtrarMembros,
  normalizarAba,
  ranking,
  resumo,
  semanaDe,
  setoresUnicos,
  type MembroSemana,
} from "@/lib/livro";

const membro = (nome: string, extra: Partial<MembroSemana> = {}): MembroSemana => ({
  id: nome,
  nome,
  cargo: "Laranja",
  entrada: "2026-01-05",
  bucks: 0,
  gp: 0,
  entregas: 0,
  servicos: 0,
  situacao: "Pendente",
  ...extra,
});

describe("livro de produção", () => {
  it("a semana começa na segunda-feira", () => {
    expect(semanaDe(new Date(2026, 11, 24))).toBe("2026-12-21");
    expect(semanaDe(new Date(2026, 11, 27))).toBe("2026-12-21");
    expect(semanaDe(new Date(2026, 11, 28))).toBe("2026-12-28");
  });

  it("o ranking ordena do mais produtivo para o menos e ignora inativos e quem não produziu", () => {
    const lista = [
      membro("A", { bucks: 100 }),
      membro("B", { bucks: 900 }),
      membro("C", { bucks: 5000, situacao: "Inativo" }),
      membro("D"),
      membro("E", { bucks: 300, gp: 50 }),
    ];
    expect(ranking(lista, "bucks").map((m) => m.nome)).toEqual(["B", "E", "A"]);
    expect(ranking(lista, "gp").map((m) => m.nome)).toEqual(["E"]);
  });

  it("conta metas cumpridas e integrantes novos da semana", () => {
    const lista = [
      membro("A", { situacao: "Meta cumprida", bucks: 10 }),
      membro("B", { entrada: "2026-12-23", bucks: 5 }),
      membro("C", { situacao: "Inativo" }),
    ];
    expect(resumo(lista, "2026-12-21")).toMatchObject({
      total: 3,
      novos: 1,
      ativos: 2,
      metas: 1,
      bucks: 15,
    });
    expect(ehNovo("2026-12-28", "2026-12-21")).toBe(false);
  });

  it("filtra por nick, cargo, situação, setor e responsável", () => {
    const lista = [
      membro("Carlos", {
        cargo: "Gerente",
        setor: "Finanças",
        responsavelId: "u1",
        situacao: "Meta cumprida",
      }),
      membro("Ana", {
        cargo: "Laranja",
        setor: "Rotas",
        responsavelId: "u1",
        situacao: "Pendente",
      }),
      membro("Beto", { cargo: "Novato", setor: "", responsavelId: null, situacao: "Pendente" }),
    ];
    expect(setoresUnicos(lista)).toEqual(["Finanças", "Rotas"]);
    expect(
      filtrarMembros(lista, {
        busca: "",
        cargo: "Laranja",
        situacao: "Todos",
        setor: "Todos",
        responsavelId: "Todos",
      }).map((m) => m.nome),
    ).toEqual(["Ana"]);
    expect(
      filtrarMembros(lista, {
        busca: "car",
        cargo: "Todos",
        situacao: "Meta cumprida",
        setor: "Finanças",
        responsavelId: "u1",
      }).map((m) => m.nome),
    ).toEqual(["Carlos"]);
    expect(
      filtrarMembros(lista, {
        busca: "",
        cargo: "Todos",
        situacao: "Todos",
        setor: "__sem_setor__",
        responsavelId: "__sem_responsavel__",
      }).map((m) => m.nome),
    ).toEqual(["Beto"]);
  });

  it("restringe a aba admin apenas para administradores e aceita as novas abas", () => {
    expect(normalizarAba("admin", false)).toBe("inicio");
    expect(normalizarAba("admin", true)).toBe("admin");
    expect(normalizarAba("caderno", false)).toBe("caderno");
    expect(normalizarAba("eventos", false)).toBe("eventos");
    expect(normalizarAba("forum", false)).toBe("forum");
    expect(normalizarAba("chat", false)).toBe("chat");
    expect(normalizarAba("promocao", false)).toBe("promocao");
    expect(normalizarAba("consulta", false)).toBe("consulta");
    expect(normalizarAba("perfil", false)).toBe("perfil");
    expect(normalizarAba("invalida", true)).toBe("inicio");
  });
});
