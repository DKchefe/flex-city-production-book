import { describe, expect, it } from "vitest";

import { lerPerfil, prepararAvatar } from "@/lib/perfil";

describe("Perfil", () => {
  it("ignora avatar que não seja uma imagem gerada pelo site", () => {
    expect(lerPerfil({ perfil_avatar: "https://exemplo.com/x.png" }).avatar).toBe("");
    expect(lerPerfil(undefined)).toEqual({ nome: "", avatar: "" });
  });

  it("recusa arquivo que não é imagem", async () => {
    await expect(prepararAvatar(new File(["a"], "a.txt", { type: "text/plain" }))).rejects.toThrow(
      "JPG",
    );
  });
});
