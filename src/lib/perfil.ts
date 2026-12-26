import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";

// O avatar vai nos metadados da conta, que viajam no token de login: precisa ser pequeno.
const LIMITE_AVATAR = 4000;

/** Os metadados são editáveis pelo usuário: nunca use para permissões. */
export function lerPerfil(metadados: Record<string, unknown> | undefined) {
  const nome = metadados?.["perfil_nome"];
  const avatar = metadados?.["perfil_avatar"];
  return {
    nome: typeof nome === "string" ? nome : "",
    avatar: typeof avatar === "string" && avatar.startsWith("data:image/jpeg;") ? avatar : "",
  };
}

export function useMeuPerfil(userId: string) {
  return useQuery({
    queryKey: ["meu-perfil", userId],
    queryFn: async () => {
      const { data, error } = await supabase.auth.getUser();
      if (error) throw error;
      return lerPerfil(data.user.user_metadata);
    },
  });
}

export async function salvarPerfil(input: { nome: string; avatar: string }): Promise<void> {
  const { error } = await supabase.auth.updateUser({
    data: { perfil_nome: input.nome.trim().slice(0, 32), perfil_avatar: input.avatar },
  });
  if (error) throw error;
}

/** Recorta o centro da imagem em um quadrado de 96 px e comprime em JPEG. */
export async function prepararAvatar(arquivo: File): Promise<string> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(arquivo.type)) {
    throw new Error("Escolha uma imagem JPG, PNG ou WEBP.");
  }
  if (arquivo.size > 5 * 1024 * 1024) throw new Error("A imagem deve ter até 5 MB.");

  const imagem = await createImageBitmap(arquivo);
  const tela = document.createElement("canvas");
  tela.width = tela.height = 96;
  const contexto = tela.getContext("2d");
  if (!contexto) throw new Error("Seu navegador não conseguiu processar a imagem.");
  const lado = Math.min(imagem.width, imagem.height);
  contexto.fillStyle = "#fff";
  contexto.fillRect(0, 0, 96, 96);
  contexto.drawImage(
    imagem,
    (imagem.width - lado) / 2,
    (imagem.height - lado) / 2,
    lado,
    lado,
    0,
    0,
    96,
    96,
  );
  imagem.close();

  for (const qualidade of [0.8, 0.65, 0.5, 0.35, 0.2]) {
    const resultado = tela.toDataURL("image/jpeg", qualidade);
    if (resultado.length <= LIMITE_AVATAR) return resultado;
  }
  throw new Error("Imagem detalhada demais. Escolha outra.");
}
