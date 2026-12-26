import { z } from "zod";

export const acessoSchema = z.object({
  admin: z.boolean(),
  can_view: z.boolean(),
  user_id: z.string().uuid(),
  member_id: z.string().uuid().nullable(),
  role: z.string().nullable(),
  editable_ids: z.array(z.string().uuid()),
});
export type AcessoLivro = z.infer<typeof acessoSchema>;

export function podeEditarIntegrante(acesso: AcessoLivro, id: string): boolean {
  return acesso.can_view && (acesso.admin || acesso.editable_ids.includes(id));
}

export function podeGerenciarCadastro(acesso: AcessoLivro): boolean {
  return acesso.can_view && acesso.admin;
}

export function ehLeituraApenas(acesso: AcessoLivro): boolean {
  return !acesso.admin && acesso.editable_ids.length === 0;
}

export function rotuloPapel(role: string | null, admin: boolean): string {
  switch (role) {
    case "admin":
      return "Administrador";
    case "bigode":
      return "Bigode";
    case "raul":
      return "Raul";
    case "gerente":
      return "Gerente";
    case "laranja":
      return "Laranja";
    case "novato":
      return "Novato";
    default:
      return admin ? "Administrador" : "Sem cargo";
  }
}

export function validarNick(nick: string): string {
  const limpo = nick.trim();
  if (!limpo || limpo.length > 60) throw new Error("Informe um nick de até 60 caracteres.");
  return limpo;
}
