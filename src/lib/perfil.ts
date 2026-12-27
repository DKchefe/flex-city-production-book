
import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";

const BUCKET_FOTOS = "berlin-profile-photos";

export function lerPerfil(metadados: Record<string, unknown> | undefined) {
  const nome = metadados?.["perfil_nome"];

  return {
    nome: typeof nome === "string" ? nome : "",
    avatar: "",
  };
}

export function useMeuPerfil(userId: string, memberId?: string | null) {
  return useQuery({
    queryKey: ["meu-perfil", userId, memberId],
    queryFn: async () => {
      const { data, error } = await supabase.auth.getUser();
      if (error) throw error;

      const perfil = lerPerfil(data.user.user_metadata);
      let avatar = "";

      if (memberId) {
        const { data: foto, error: erroFoto } = await supabase
          .from("member_profile_photos")
          .select("storage_path, updated_at")
          .eq("member_id", memberId)
          .maybeSingle();

        if (erroFoto) throw erroFoto;

        if (foto?.storage_path) {
          const { data: url } = supabase.storage
            .from(BUCKET_FOTOS)
            .getPublicUrl(foto.storage_path);

          avatar = `${url.publicUrl}?v=${encodeURIComponent(foto.updated_at)}`;
        }
      }

      return { ...perfil, avatar };
    },
    enabled: Boolean(userId),
  });
}

/** Busca as fotos de perfil de vários membros pelo ID de suas contas. */
export async function buscarAvataresPorUsuario(
  userIds: string[],
): Promise<Record<string, string>> {
  const ids = [...new Set(userIds.filter(Boolean))];

  if (ids.length === 0) return {};

  const { data, error } = await supabase
    .from("member_profile_photos")
    .select("user_id, storage_path, updated_at")
    .in("user_id", ids);

  if (error) throw error;

  const avatares: Record<string, string> = {};

  for (const foto of data ?? []) {
    const { data: url } = supabase.storage
      .from(BUCKET_FOTOS)
      .getPublicUrl(foto.storage_path);

    avatares[foto.user_id] =
      `${url.publicUrl}?v=${encodeURIComponent(foto.updated_at)}`;
  }

  return avatares;
}

export async function salvarPerfil(input: {
  nome: string;
  memberId: string;
  avatar?: File | null;
}): Promise<void> {
  const { data: sessao, error: erroSessao } = await supabase.auth.getUser();
  if (erroSessao) throw erroSessao;

  const usuario = sessao.user;

  if (!usuario) {
    throw new Error("Você precisa estar conectado.");
  }

  const { error: erroNome } = await supabase.auth.updateUser({
    data: {
      perfil_nome: input.nome.trim().slice(0, 32),
    },
  });

  if (erroNome) throw erroNome;

  if (input.avatar === undefined) return;

  const { data: fotoAtual, error: erroBusca } = await supabase
    .from("member_profile_photos")
    .select("storage_path")
    .eq("member_id", input.memberId)
    .maybeSingle();

  if (erroBusca) throw erroBusca;

  if (input.avatar === null) {
    if (fotoAtual?.storage_path) {
      const { error: erroRemocao } = await supabase.storage
        .from(BUCKET_FOTOS)
        .remove([fotoAtual.storage_path]);

      if (erroRemocao) throw erroRemocao;

      const { error: erroTabela } = await supabase
        .from("member_profile_photos")
        .delete()
        .eq("member_id", input.memberId);

      if (erroTabela) throw erroTabela;
    }

    return;
  }

  const caminho = `${usuario.id}/${input.memberId}/${crypto.randomUUID()}.jpg`;

  const { error: erroUpload } = await supabase.storage
    .from(BUCKET_FOTOS)
    .upload(caminho, input.avatar, {
      contentType: "image/jpeg",
      upsert: false,
    });

  if (erroUpload) throw erroUpload;

  const { error: erroRegistro } = await supabase
    .from("member_profile_photos")
    .upsert(
      {
        member_id: input.memberId,
        user_id: usuario.id,
        storage_path: caminho,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "member_id" },
    );

  if (erroRegistro) {
    await supabase.storage.from(BUCKET_FOTOS).remove([caminho]);
    throw erroRegistro;
  }

  if (fotoAtual?.storage_path) {
    await supabase.storage
      .from(BUCKET_FOTOS)
      .remove([fotoAtual.storage_path]);
  }
}

/** Redimensiona e comprime a foto em JPEG. */
export async function prepararAvatar(arquivo: File): Promise<File> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(arquivo.type)) {
    throw new Error("Escolha uma imagem JPG, PNG ou WEBP.");
  }

  if (arquivo.size > 5 * 1024 * 1024) {
    throw new Error("A imagem deve ter até 5 MB.");
  }

  const imagem = await createImageBitmap(arquivo);
  const tela = document.createElement("canvas");

  tela.width = 96;
  tela.height = 96;

  const contexto = tela.getContext("2d");

  if (!contexto) {
    imagem.close();
    throw new Error("Seu navegador não conseguiu processar a imagem.");
  }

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

  const blob = await new Promise<Blob>((resolve, reject) => {
    tela.toBlob(
      (resultado) => {
        if (resultado) resolve(resultado);
        else reject(new Error("Não foi possível preparar a imagem."));
      },
      "image/jpeg",
      0.8,
    );
  });

  return new File([blob], "avatar.jpg", { type: "image/jpeg" });
}

