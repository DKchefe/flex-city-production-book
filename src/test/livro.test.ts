import { describe, expect, it } from "vitest";

import { ehNovo, ranking, resumo, semanaDe, type MembroSemana } from "@/lib/livro";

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
});
