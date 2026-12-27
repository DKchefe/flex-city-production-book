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
  kind: string;
  title: string;
  body: string;
  read_at: string | null;
  created_at: string;
}

export async function buscarNotificacoes(): Promise<Notificacao[]> {
  const { data, error } = await db
    .from("notifications")
    .select("id,kind,title,body,read_at,created_at")
    .order("created_at", { ascending: false })
    .limit(30);
  falhar(error);
  return (data ?? []) as Notificacao[];
}

export async function marcarNotificacaoLida(id: string): Promise<void> {
  const { error } = await db
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", id);
  falhar(error);
}

/* ===========================
 * EVENTOS E PRESENÇA
 * =========================== */
export type StatusPresenca = "Confirmado" | "Talvez" | "Recusado";

export interface EventoBerlin {
  id: string;
  title: string;
  description: string;
  starts_at: string;
  ends_at: string | null;
  location: string;
  created_by: string;
  created_at: string;
}

export interface PresencaEvento {
  event_id: string;
  user_id: string;
  member_id: string | null;
  status: StatusPresenca;
  updated_at: string;
}

export async function buscarEventos(): Promise<{
  eventos: EventoBerlin[];
  presencas: PresencaEvento[];
}> {
  const [ev, rsvp] = await Promise.all([
    db
      .from("events")
      .select("id,title,description,starts_at,ends_at,location,created_by,created_at")
      .order("starts_at", { ascending: true })
      .limit(100),
    db.from("event_rsvps").select("event_id,user_id,member_id,status,updated_at"),
  ]);
  falhar(ev.error);
  falhar(rsvp.error);
  return {
    eventos: (ev.data ?? []) as EventoBerlin[],
    presencas: (rsvp.data ?? []) as PresencaEvento[],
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
    ? await db.from("events").update(payload).eq("id", input.id)
    : await db.from("events").insert({ ...payload, created_by: input.created_by });
  falhar(error);
}

export async function removerEvento(id: string): Promise<void> {
  const { error } = await db.from("events").delete().eq("id", id);
  falhar(error);
}

export async function confirmarPresenca(input: {
  event_id: string;
  user_id: string;
  member_id: string | null;
  status: StatusPresenca;
}): Promise<void> {
  const { error } = await db.from("event_rsvps").upsert(
    {
      event_id: input.event_id,
      user_id: input.user_id,
      member_id: input.member_id,
      status: input.status,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "event_id,user_id" },
  );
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
  const [cats, posts] = await Promise.all([
    db
      .from("forum_categories")
      .select("id,slug,name,description,sort_order")
      .order("sort_order", { ascending: true }),
    db
      .from("forum_posts")
      .select("id,category_id,author_id,title,body,pinned,locked,created_at")
      .order("pinned", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(100),
  ]);
  falhar(cats.error);
  falhar(posts.error);
  return {
    categorias: (cats.data ?? []) as CategoriaForum[],
    posts: (posts.data ?? []) as PostForum[],
  };
}

export async function buscarComentarios(postId: string): Promise<ComentarioForum[]> {
  const { data, error } = await db
    .from("forum_comments")
    .select("id,post_id,parent_id,author_id,body,created_at")
    .eq("post_id", postId)
    .order("created_at", { ascending: true });
  falhar(error);
  return (data ?? []) as ComentarioForum[];
}

export async function criarPostForum(input: {
  category_id: string;
  author_id: string;
  title: string;
  body: string;
  pinned?: boolean;
}): Promise<void> {
  const { error } = await db.from("forum_posts").insert({
    category_id: input.category_id,
    author_id: input.author_id,
    title: input.title.trim(),
    body: input.body.trim(),
    pinned: Boolean(input.pinned),
  });
  falhar(error);
}

export async function moderarPostForum(input: {
  id: string;
  pinned?: boolean;
  locked?: boolean;
}): Promise<void> {
  const { error } = await db
    .from("forum_posts")
    .update({
      ...(input.pinned !== undefined ? { pinned: input.pinned } : {}),
      ...(input.locked !== undefined ? { locked: input.locked } : {}),
      updated_at: new Date().toISOString(),
    })
    .eq("id", input.id);
  falhar(error);
}

export async function removerPostForum(id: string): Promise<void> {
  const { error } = await db.from("forum_posts").delete().eq("id", id);
  falhar(error);
}

export async function criarComentarioForum(input: {
  post_id: string;
  parent_id: string | null;
  author_id: string;
  body: string;
}): Promise<void> {
  const { error } = await db.from("forum_comments").insert({
    post_id: input.post_id,
    parent_id: input.parent_id,
    author_id: input.author_id,
    body: input.body.trim(),
  });
  falhar(error);
}

export async function removerComentarioForum(id: string): Promise<void> {
  const { error } = await db.from("forum_comments").delete().eq("id", id);
  falhar(error);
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
