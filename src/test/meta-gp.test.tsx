import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { MetaGpLaranja } from "@/components/berlin/MetaGpLaranja";
import { buscarMetasSemana } from "@/lib/berlin-modulos";
import { PRODUCAO_VAZIA } from "@/lib/livro";

vi.mock("@/lib/berlin-modulos", () => ({
  buscarMetasSemana: vi.fn(),
  ehTabelaPendente: () => false,
}));

const registro = (gp: number) => ({
  ...PRODUCAO_VAZIA,
  id: "laranja-1",
  nome: "Teste",
  cargo: "Laranja" as const,
  entrada: "2026-12-01",
  setor: "",
  responsavelId: null,
  gp,
});

function mostrar(gp: number) {
  vi.mocked(buscarMetasSemana).mockResolvedValue([
    { metric_key: "gp", target_value: 200 } as never,
  ]);
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MetaGpLaranja registro={registro(gp)} semana="2026-12-21" />
    </QueryClientProvider>,
  );
}

afterEach(cleanup);

describe("Meta de GP do Laranja", () => {
  it("mostra o progresso pendente e busca só a meta do próprio integrante", async () => {
    mostrar(50);
    expect(await screen.findByText("Pendente")).toBeTruthy();
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("25");
    expect(buscarMetasSemana).toHaveBeenCalledWith("2026-12-21", "laranja-1");
  });

  it("indica meta cumprida e limita a barra em 100%", async () => {
    mostrar(300);
    expect(await screen.findByText("Meta cumprida")).toBeTruthy();
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("100");
  });
});
