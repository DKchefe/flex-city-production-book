import { describe, expect, it } from "vitest";
import {
  ehLeituraApenas,
  podeEditarIntegrante,
  podeGerenciarCadastro,
  rotuloPapel,
  validarNick,
  type AcessoLivro,
} from "@/lib/acesso";

const acesso: AcessoLivro = {
  admin: false,
  can_view: true,
  user_id: "00000000-0000-4000-8000-000000000001",
  member_id: null,
  role: "novato",
  editable_ids: [],
};
describe("acesso de integrantes", () => {
  it("Laranjas e Novatos não editam produção", () => {
    for (const role of ["laranja", "novato"]) {
      const atual = { ...acesso, role };
      expect(podeEditarIntegrante(atual, "membro")).toBe(false);
      expect(ehLeituraApenas(atual)).toBe(true);
      expect(podeGerenciarCadastro(atual)).toBe(false);
    }
  });
  it("Gerentes editam apenas os integrantes autorizados", () => {
    const gerente = { ...acesso, role: "gerente", editable_ids: ["responsavel"] };
    expect(podeEditarIntegrante(gerente, "responsavel")).toBe(true);
    expect(podeEditarIntegrante(gerente, "outro")).toBe(false);
    expect(ehLeituraApenas(gerente)).toBe(false);
    expect(podeGerenciarCadastro(gerente)).toBe(false);
  });
  it("administradores podem editar todos os integrantes e gerenciar cadastro", () => {
    const admin = { ...acesso, admin: true, role: "bigode" };
    expect(podeEditarIntegrante(admin, "membro")).toBe(true);
    expect(podeGerenciarCadastro(admin)).toBe(true);
    expect(ehLeituraApenas(admin)).toBe(false);
  });
  it("sem acesso ao livro não há edição", () => {
    expect(
      podeEditarIntegrante({ ...acesso, can_view: false, editable_ids: ["membro"] }, "membro"),
    ).toBe(false);
    expect(podeGerenciarCadastro({ ...acesso, can_view: false, admin: true })).toBe(false);
  });
  it("exibe rótulos de cargo corretamente", () => {
    expect(rotuloPapel("bigode", true)).toBe("Bigode");
    expect(rotuloPapel("raul", true)).toBe("Raul");
    expect(rotuloPapel("gerente", false)).toBe("Gerente");
    expect(rotuloPapel("laranja", false)).toBe("Laranja");
    expect(rotuloPapel("novato", false)).toBe("Novato");
    expect(rotuloPapel(null, true)).toBe("Administrador");
  });
  it("solicitação exige nick e remove espaços externos", () => {
    expect(validarNick(" Jogador ")).toBe("Jogador");
    expect(() => validarNick("   ")).toThrow();
    expect(() => validarNick("a".repeat(61))).toThrow();
  });
});
