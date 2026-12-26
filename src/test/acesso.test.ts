import { describe, expect, it } from "vitest";
import { podeEditarIntegrante, validarNick, type AcessoLivro } from "@/lib/acesso";

const acesso: AcessoLivro = { admin: false, can_view: true, user_id: "00000000-0000-4000-8000-000000000001", member_id: null, role: "novato", editable_ids: [] };
describe("acesso de integrantes", () => {
  it("Laranjas e Novatos não editam produção", () => {
    for (const role of ["laranja", "novato"]) expect(podeEditarIntegrante({ ...acesso, role }, "membro")).toBe(false);
  });
  it("Gerentes editam apenas os integrantes autorizados", () => {
    const gerente = { ...acesso, role: "gerente", editable_ids: ["responsavel"] };
    expect(podeEditarIntegrante(gerente, "responsavel")).toBe(true);
    expect(podeEditarIntegrante(gerente, "outro")).toBe(false);
  });
  it("administradores podem editar todos os integrantes", () => {
    expect(podeEditarIntegrante({ ...acesso, admin: true }, "membro")).toBe(true);
  });
  it("sem acesso ao livro não há edição", () => {
    expect(podeEditarIntegrante({ ...acesso, can_view: false, editable_ids: ["membro"] }, "membro")).toBe(false);
  });
  it("solicitação exige nick e remove espaços externos", () => {
    expect(validarNick(" Jogador ")).toBe("Jogador");
    expect(() => validarNick("   ")).toThrow();
    expect(() => validarNick("a".repeat(61))).toThrow();
  });
});