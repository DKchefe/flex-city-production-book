import { describe, expect, it } from "vitest";

import { interpretarStatus } from "@/lib/radio-status";

const url = "https://radio.exemplo.com/live";

describe("Estado da rádio", () => {
  it("fica offline sem fonte e indisponível com resposta inválida", () => {
    expect(interpretarStatus({ icestats: {} }, url).estado).toBe("offline");
    expect(interpretarStatus(null, url).estado).toBe("indisponivel");
  });

  it("só considera ao vivo o mount configurado", () => {
    const fonte = { listenurl: "http://x:8000/live", title: "Artista - Faixa", listeners: 3 };
    expect(interpretarStatus({ icestats: { source: fonte } }, url)).toMatchObject({
      estado: "ao_vivo",
      artista: "Artista",
      musica: "Faixa",
      ouvintes: 3,
    });
    const outra = { listenurl: "http://x:8000/teste" };
    expect(interpretarStatus({ icestats: { source: [outra] } }, url).estado).toBe("offline");
  });
});
