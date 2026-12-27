import { describe, expect, it } from "vitest";

import { interpretarVinculo } from "@/lib/discord-resultado";

describe("Vínculo do Discord", () => {
  it("reconhece sucesso e erro devolvidos pelo banco", () => {
    expect(interpretarVinculo("SUCESSO: Discord vinculado.")).toEqual({
      ok: true,
      texto: "Discord vinculado.",
    });
    expect(interpretarVinculo("ERRO: este código expirou.")).toEqual({
      ok: false,
      texto: "este código expirou.",
    });
  });
});
