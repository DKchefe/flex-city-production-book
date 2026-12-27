import type { SupabaseClient } from "@supabase/supabase-js";

import { supabase } from "@/integrations/supabase/client";

import type { CategoriaMeta, MetaIndividual, MetricaSincronizada } from "./metas";

/**
 * Cliente Supabase do site.
 * Tipagem solta exclusivamente para as tabelas/RPCs da expansão Berlin que
 * aguardam aplicação da migration pelo Lovable e regeneração de `types.ts`.
 */
const db = supabase as unknown as SupabaseClient;

export function ehTabelaPendente(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const e = error as { code?: string; message?: string; details?: string };
  const msg = `${e.message ?? ""} ${e.details ?? ""}`;
  return (
    e.code === "PGRST205" ||
    e.code === "42P01" ||
    e.code === "PGRST202" ||
    msg.includes("Could not find the table") ||
    msg.includes("Could not find the function") ||
    msg.includes("does not exist")
  );
}

function falhar(error: { message: string } | null): void {
  if (error) throw error;
}

/* ===========================
 * METAS INDIVIDUAIS
 * =========================== */
export async function buscarMetasSemana(
  semana: string,
  memberId?: string | null,
): Promise<MetaIndividual[]> {
  let query = db
    .from("member_goals")
    .select(
      "id,member_id,week_start,title,category,metric_key,target_value,current_value,weight,required,validated_by,validated_at",
    )
    .eq("week_start", semana)
    .order("created_at", { ascending: true });
  if (memberId) query = query.eq("member_id", memberId);
  const { data, error } = await query;
  falhar(error);
  return (data ?? []).map((r) => ({
    ...r,
    weight: Number(r.weight),
    target_value: Number(r.target_value),
    current_value: Number(r.current_value),
  })) as MetaIndividual[];
}

export async function salvarMetaIndividual(input: {
  id?: string | null;
  member_id: string;
  week_start: string;
  title: string;
  category: CategoriaMeta;
  metric_key: MetricaSincronizada | null;
  target_value: number;
  current_value: number;
  weight: number;
  required: boolean;
  created_by: string;
}): Promise<void> {
  const payload = {
    member_id: input.member_id,
    week_start: input.week_start,
    title: input.title.trim(),
    category: input.category,
    metric_key: input.metric_key,
    target_value: input.target_value,
    current_value: input.current_value,
    weight: input.weight,
    required: input.required,
    updated_at: new Date().toISOString(),
  };
  const { error } = input.id
    ? await db.from("member_goals").update(payload).eq("id", input.id)
    : await db.from("member_goals").insert({ ...payload, created_by: input.created_by });
  falhar(error);
}

export async function atualizarProgressoMeta(input: {
  id: string;
  current_value: number;
  validated_by: string;
}): Promise<void> {
  const { error } = await db
    .from("member_goals")
    .update({
      current_value: Math.max(0, input.current_value),
      validated_by: input.validated_by,
      validated_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", input.id);
  falhar(error);
}

export async function removerMetaIndividual(id: string): Promise<void> {
  const { error } = await db.from("member_goals").delete().eq("id", id);
  falhar(error);
}

/* ===========================
 * COMUNICADOS E NOTIFICAÇÕES
 * =========================== */
export interface Comunicado {
  id: string;
  title: string;
  body: string;
  pinned: boolean;
  author_id: string;
  created_at: string;
}

export async function buscarComunicados(limite = 10): Promise<Comunicado[]> {
  const { data, error } = await db
    .from("announcements")
    .select("id,title,body,pinned,author_id,created_at")
    .order("pinned", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limite);
  falhar(error);
  return (data ?? []) as Comunicado[];
}

export async function criarComunicado(input: {
  title: string;
  body: string;
  pinned: boolean;
  author_id: string;
}): Promise<void> {
  const { error } = await db.from("announcements").insert({
    title: input.title.trim(),
    body: input.body.trim(),
    pinned: input.pinned,
    author_id: input.author_id,
  });
  falhar(error);
}

export async function removerComunicado(id: string): Promise<void> {
  const { error } = await db.from("announcements").delete().eq("id", id);
  falhar(error);
}

export interface Notificacao {
  id: string;
  notification_type: string;
  title: string;
  body: string;
  read_at: string | null;
  created_at: string;
}
export async function buscarNotificacoes(userId: string): Promise<Notificacao[]> {
  const { data, error } = await db
    .from("notifications")
    .select("id,notification_type,title,body,read_at,created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(30);

  falhar(error);
  return (data ?? []) as Notificacao[];
}

export async function marcarNotificacaoLida(
  id: string,
  userId: string
): Promise<void> {
  const { error } = await db
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", userId);

  falhar(error);
}

/* ===========================
 * EVENTOS BERLIN
 * =========================== */

export interface EventoBerlin {
  id: string;
  title: string;
  description: string;
  starts_at: string;
  ends_at: string | null;
  location: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export async function buscarEventos(): Promise<{
  eventos: EventoBerlin[];
  presencas: [];
}> {
  const { data, error } = await db
    .from("berlin_events")
    .select(
      "id,title,description,starts_at,ends_at,location,created_by,created_at,updated_at",
    )
    .order("starts_at", { ascending: true })
    .limit(100);

  falhar(error);

  return {
    eventos: (data ?? []) as EventoBerlin[],
    presencas: [],
  };
}

export async function salvarEvento(input: {
  id?: string | null;
  title: string;
  description: string;
  starts_at: string;
  ends_at: string | null;
  location: string;
  created_by: string;
}): Promise<void> {
  const payload = {
    title: input.title.trim(),
    description: input.description.trim(),
    starts_at: input.starts_at,
    ends_at: input.ends_at,
    location: input.location.trim(),
    updated_at: new Date().toISOString(),
  };

  const { error } = input.id
    ? await db
        .from("berlin_events")
        .update(payload)
        .eq("id", input.id)
    : await db
        .from("berlin_events")
        .insert({
          ...payload,
          created_by: input.created_by,
        });

  falhar(error);
}

export async function removerEvento(id: string): Promise<void> {
  const { error } = await db
    .from("berlin_events")
    .delete()
    .eq("id", id);

  falhar(error);
}


/* ===========================
 * FÓRUM E MODERAÇÃO
 * =========================== */

export interface CategoriaForum {
  id: string;
  slug: string;
  name: string;
  description: string;
  sort_order: number;
}

export interface PostForum {
  id: string;
  category_id: string;
  author_id: string;
  title: string;
  body: string;
  pinned: boolean;
  locked: boolean;
  created_at: string;
}

export interface ComentarioForum {
  id: string;
  post_id: string;
  parent_id: string | null;
  author_id: string;
  body: string;
  created_at: string;
}

export async function buscarForum(): Promise<{
  categorias: CategoriaForum[];
  posts: PostForum[];
}> {
  const { data, error } = await db
    .from("forum_topics")
    .select("id,user_id,title,content,category,locked,created_at")
    .order("created_at", { ascending: false })
    .limit(100);

  falhar(error);

  const categoriasUnicas = [
    ...new Set((data ?? []).map((item) => item.category)),
  ];

  const categorias: CategoriaForum[] = categoriasUnicas.map(
    (categoria, index) => ({
      id: categoria,
      slug: categoria.toLowerCase().replace(/\s+/g, "-"),
      name: categoria,
      description: "",
      sort_order: index,
    }),
  );

  const posts: PostForum[] = (data ?? []).map((item) => ({
    id: item.id,
    category_id: item.category,
    author_id: item.user_id,
    title: item.title,
    body: item.content,
    pinned: false,
    locked: item.locked,
    created_at: item.created_at,
  }));

  return { categorias, posts };
}

export async function buscarComentarios(
  postId: string,
): Promise<ComentarioForum[]> {
  const { data, error } = await db
    .from("forum_posts")
    .select("id,topic_id,user_id,content,created_at")
    .eq("topic_id", postId)
    .order("created_at", { ascending: true });

  falhar(error);

  return (data ?? []).map((item) => ({
    id: item.id,
    post_id: item.topic_id,
    parent_id: null,
    author_id: item.user_id,
    body: item.content,
    created_at: item.created_at,
  }));
}

export async function criarPostForum(input: {
  category_id: string;
  author_id: string;
  title: string;
  body: string;
  pinned?: boolean;
}): Promise<void> {
  const { error } = await db.from("forum_topics").insert({
    user_id: input.author_id,
    title: input.title.trim(),
    content: input.body.trim(),
    category: input.category_id,
  });

  falhar(error);
}

export async function moderarPostForum(input: {
  id: string;
  pinned?: boolean;
  locked?: boolean;
}): Promise<void> {
  if (input.locked === undefined) {
    throw new Error("Nenhuma alteração de moderação foi informada.");
  }

  const { error } = await db
    .from("forum_topics")
    .update({
      locked: input.locked,
      updated_at: new Date().toISOString(),
    })
    .eq("id", input.id);

  falhar(error);
}

export async function removerPostForum(id: string): Promise<void> {
  const { error } = await db
    .from("forum_topics")
    .delete()
    .eq("id", id);

  falhar(error);
}

export async function criarComentarioForum(input: {
  post_id: string;
  parent_id: string | null;
  author_id: string;
  body: string;
}): Promise<void> {
  const { error } = await db.from("forum_posts").insert({
    topic_id: input.post_id,
    user_id: input.author_id,
    content: input.body.trim(),
  });

  falhar(error);
}

export async function removerComentarioForum(id: string): Promise<void> {
  const { error } = await db
    .from("forum_posts")
    .delete()
    .eq("id", id);

  falhar(error);
}


/* ===========================
 * ANEXOS DO FÓRUM
 * =========================== */

export interface AnexoForum {
  id: string;
  topic_id: string | null;
  post_id: string | null;
  uploaded_by: string;
  file_name: string;
  storage_path: string;
  mime_type: string;
  file_size: number;
  created_at: string;
  url?: string;
}

const BUCKET_FORUM = "berlin-forum-files";
const LIMITE_ANEXO = 25 * 1024 * 1024;

const FORMATOS_FORUM = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "text/plain",
  "text/csv",
  "application/zip",
  "audio/mpeg",
  "audio/wav",
  "audio/ogg",
  "audio/mp4",
  "audio/webm",
  "audio/x-m4a",
]);

export async function enviarAnexoForum(input: {
  arquivo: File;
  topic_id?: string;
  post_id?: string;
}): Promise<void> {
  const { data: authData, error: authError } = await db.auth.getUser();

  if (authError) throw authError;
  if (!authData.user) throw new Error("Usuário não autenticado.");

  if (!!input.topic_id === !!input.post_id) {
    throw new Error("Informe um tópico ou comentário para anexar o arquivo.");
  }

  const arquivo = input.arquivo;
  const tipo = arquivo.type;

  if (!FORMATOS_FORUM.has(tipo)) {
    throw new Error("Formato de arquivo não permitido.");
  }

  if (arquivo.size <= 0 || arquivo.size > LIMITE_ANEXO) {
    throw new Error("O arquivo deve ter até 25 MB.");
  }

  const usuarioId = authData.user.id;
  const nomeSeguro = arquivo.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const pasta = input.topic_id
    ? `topicos/${input.topic_id}`
    : `comentarios/${input.post_id}`;

  const caminho = `${usuarioId}/${pasta}/${crypto.randomUUID()}-${nomeSeguro}`;

  const { error: uploadError } = await db.storage
    .from(BUCKET_FORUM)
    .upload(caminho, arquivo, {
      contentType: tipo,
      upsert: false,
    });

  if (uploadError) throw uploadError;

  const { error: registroError } = await db
    .from("forum_attachments")
    .insert({
      topic_id: input.topic_id ?? null,
      post_id: input.post_id ?? null,
      uploaded_by: usuarioId,
      file_name: arquivo.name,
      storage_path: caminho,
      mime_type: tipo,
      file_size: arquivo.size,
    });

  if (registroError) {
    await db.storage.from(BUCKET_FORUM).remove([caminho]);
    throw registroError;
  }
}

export async function buscarAnexosForum(input: {
  topic_id?: string;
  post_id?: string;
}): Promise<AnexoForum[]> {
  if (!!input.topic_id === !!input.post_id) {
    throw new Error("Informe um tópico ou comentário.");
  }

  let query = db
    .from("forum_attachments")
    .select(
      "id,topic_id,post_id,uploaded_by,file_name,storage_path,mime_type,file_size,created_at",
    )
    .order("created_at", { ascending: true });

  if (input.topic_id) {
    query = query.eq("topic_id", input.topic_id);
  } else if (input.post_id) {
    query = query.eq("post_id", input.post_id);
  }

  const { data, error } = await query;
  if (error) throw error;

  const anexos = (data ?? []) as AnexoForum[];

  return Promise.all(
    anexos.map(async (anexo) => {
      const { data: signed, error: signedError } = await db.storage
        .from(BUCKET_FORUM)
        .createSignedUrl(anexo.storage_path, 3600);

      if (signedError) throw signedError;

      return {
        ...anexo,
        url: signed.signedUrl,
      };
    }),
  );
}

export async function removerAnexoForum(id: string): Promise<void> {
  const { data: anexo, error: buscaError } = await db
    .from("forum_attachments")
    .select("id,storage_path")
    .eq("id", id)
    .single();

  if (buscaError) throw buscaError;

  const { error: storageError } = await db.storage
    .from(BUCKET_FORUM)
    .remove([anexo.storage_path]);

  if (storageError) throw storageError;

  const { error: deleteError } = await db
    .from("forum_attachments")
    .delete()
    .eq("id", id);

  if (deleteError) throw deleteError;
}


/* ===========================
 * CHAT PRIVADO
 * =========================== */

export interface ConversaResumo {
  id: string;
  last_message_at: string;
  outroUserId: string;
  last_read_at: string | null;
  naoLida: boolean;
}

export interface MensagemChat {
  id: string;
  sender_id: string;
  recipient_user_id: string | null;
  content: string;
  created_at: string;
  edited_at: string | null;
}

async function obterMeuUserId(): Promise<string> {
  const { data, error } = await db.auth.getUser();

  if (error) throw error;
  if (!data.user) throw new Error("Usuário não autenticado.");

  return data.user.id;
}

export async function buscarConversas(
  meuUserId: string,
): Promise<ConversaResumo[]> {
  const { data, error } = await db
    .from("chat_messages")
    .select("id,sender_id,recipient_user_id,created_at")
    .or(`sender_id.eq.${meuUserId},recipient_user_id.eq.${meuUserId}`)
    .not("recipient_user_id", "is", null)
    .order("created_at", { ascending: false });

  falhar(error);

  const conversas = new Map<string, ConversaResumo>();

  for (const mensagem of data ?? []) {
    const outroUserId =
      mensagem.sender_id === meuUserId
        ? mensagem.recipient_user_id
        : mensagem.sender_id;

    if (!outroUserId || conversas.has(outroUserId)) continue;

    conversas.set(outroUserId, {
      id: outroUserId,
      last_message_at: mensagem.created_at,
      outroUserId,
      last_read_at: null,
      naoLida: false,
    });
  }

  return Array.from(conversas.values());
}

export async function buscarMensagens(
  outroUserId: string,
): Promise<MensagemChat[]> {
  const meuUserId = await obterMeuUserId();

  const { data, error } = await db
    .from("chat_messages")
    .select(
      "id,sender_id,recipient_user_id,content,created_at,edited_at",
    )
    .or(
      `and(sender_id.eq.${meuUserId},recipient_user_id.eq.${outroUserId}),and(sender_id.eq.${outroUserId},recipient_user_id.eq.${meuUserId})`,
    )
    .order("created_at", { ascending: true })
    .limit(200);

  falhar(error);

  return (data ?? []) as MensagemChat[];
}

export async function iniciarConversa(
  outroUserId: string,
): Promise<string> {
  if (!outroUserId) {
    throw new Error("Selecione um integrante para iniciar a conversa.");
  }

  const meuUserId = await obterMeuUserId();

  if (outroUserId === meuUserId) {
    throw new Error("Você não pode iniciar uma conversa consigo mesmo.");
  }

  // A conversa é identificada pelo ID do outro participante.
  // Não é criada uma linha até que a primeira mensagem seja enviada.
  return outroUserId;
}

export async function enviarMensagem(input: {
  conversation_id: string;
  sender_id: string;
  body: string;
}): Promise<void> {
  const conteudo = input.body.trim();

  if (!conteudo) {
    throw new Error("Digite uma mensagem.");
  }

  const meuUserId = await obterMeuUserId();

  if (input.sender_id !== meuUserId) {
    throw new Error("Não foi possível validar o remetente.");
  }

  if (input.conversation_id === meuUserId) {
    throw new Error("Destinatário inválido.");
  }

  const { error } = await db.from("chat_messages").insert({
    sender_id: meuUserId,
    recipient_user_id: input.conversation_id,
    content: conteudo,
  });

  falhar(error);
}

export async function marcarConversaLida(
  _conversationId: string,
  _userId: string,
): Promise<void> {
  // A tabela atual não possui campo para registrar leitura.
  // Esta função fica temporariamente sem operação.
}

/* ===========================
 * AUTO-PROMOÇÃO
 * =========================== */
export interface SolicitacaoPromocao {
  id: string;
  member_id: string;
  user_id: string;
  current_rank: string;
  requested_rank: string | null;
  justification: string;
  status: "Pendente" | "Aprovado" | "Recusado";
  reviewed_by: string | null;
  review_note: string;
  created_at: string;
  reviewed_at: string | null;
}

export async function buscarPromocoes(): Promise<SolicitacaoPromocao[]> {
  const { data, error } = await db
    .from("promotion_requests")
    .select(
      "id,member_id,user_id,current_rank,requested_rank,justification,status,reviewed_by,review_note,created_at,reviewed_at",
    )
    .order("created_at", { ascending: false })
    .limit(100);
  falhar(error);
  return (data ?? []) as SolicitacaoPromocao[];
}

export async function solicitarPromocao(input: {
  member_id: string;
  user_id: string;
  current_rank: string;
  requested_rank: string;
  justification: string;
}): Promise<void> {
  const { error } = await db.from("promotion_requests").insert({
    member_id: input.member_id,
    user_id: input.user_id,
    current_rank: input.current_rank,
    requested_rank: input.requested_rank,
    justification: input.justification.trim(),
  });
  falhar(error);
}

export async function analisarPromocao(input: {
  request_id: string;
  approve: boolean;
  note: string;
}): Promise<void> {
  const { error } = await db.rpc("review_promotion_request", {
    _request_id: input.request_id,
    _approve: input.approve,
    _note: input.note.trim(),
  });
  falhar(error);
}

/* ===========================
 * CONSULTA DE JOGADORES E BANIMENTOS
 * =========================== */
export type StatusJogador = "Ativo" | "Ex-membro" | "Banido";

export interface RegistroJogador {
  id: string;
  nick: string;
  status: StatusJogador;
  current_member_id: string | null;
  previous_ranks: string[];
  reason: string;
  recorded_at: string;
  updated_at: string;
}

export interface EventoHistoricoJogador {
  id: string;
  player_id: string;
  event_type: string;
  details: string;
  old_rank: string | null;
  new_rank: string | null;
  created_at: string;
}

export async function buscarRegistroJogadores(termo = ""): Promise<RegistroJogador[]> {
  let query = db
    .from("player_registry")
    .select("id,nick,status,current_member_id,previous_ranks,reason,recorded_at,updated_at")
    .order("updated_at", { ascending: false })
    .limit(150);
  const limpo = termo.trim().toLowerCase();
  if (limpo) {
    query = query.ilike("nick_normalized", `%${limpo}%`);
  }
  const { data, error } = await query;
  falhar(error);
  return (data ?? []) as RegistroJogador[];
}

export async function buscarHistoricoJogador(playerId: string): Promise<EventoHistoricoJogador[]> {
  const { data, error } = await db
    .from("player_history_events")
    .select("id,player_id,event_type,details,old_rank,new_rank,created_at")
    .eq("player_id", playerId)
    .order("created_at", { ascending: false });
  falhar(error);
  return (data ?? []) as EventoHistoricoJogador[];
}

export async function salvarRegistroJogador(input: {
  id?: string | null;
  nick: string;
  status: StatusJogador;
  previous_ranks: string[];
  reason: string;
  recorded_by: string;
}): Promise<void> {
  const payload = {
    nick: input.nick.trim(),
    status: input.status,
    previous_ranks: input.previous_ranks,
    reason: input.reason.trim(),
    updated_at: new Date().toISOString(),
  };
  const { error } = input.id
    ? await db.from("player_registry").update(payload).eq("id", input.id)
    : await db.from("player_registry").insert({ ...payload, recorded_by: input.recorded_by });
  falhar(error);
}
