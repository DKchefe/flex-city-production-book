import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";

import { gerarCodigoVinculo } from "@/lib/berlin-fm-codigo";

describe("Código de vínculo", () => {
  it("tem 8 caracteres e o hash que o banco calcula", async () => {
    const { codigo, hash } = await gerarCodigoVinculo();
    expect(codigo).toMatch(/^[A-Z2-9]{8}$/);
    expect(hash).toBe(createHash("sha256").update(codigo).digest("hex"));
  });
});
