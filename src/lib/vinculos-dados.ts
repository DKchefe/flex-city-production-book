import { supabase } from "@/integrations/supabase/client";
import { acessoSchema, validarNick } from "./acesso";

export async function buscarAcesso() {
  const { data, error } = await supabase.rpc("current_book_access");
  if (error) throw error;
  return acessoSchema.parse(data);
}

export async function buscarSolicitacoes() {
  const { data, error } = await supabase
    .from("member_link_requests")
    .select("id,user_id,requested_nick,status,review_note,created_at,profiles(email)")
    .order("created_at", { ascending: false })
    .order("id")
    .limit(50);
  if (error) throw error;
  return data;
}

export async function solicitarVinculo(nick: string) {
  const { error } = await supabase.rpc("request_member_link", { _nick: validarNick(nick) });
  if (error) throw error;
}

export async function buscarIntegrantesParaVinculo() {
  const { data, error } = await supabase
    .from("members")
    .select("id,name,rank")
    .order("name")
    .order("id")
    .limit(100);
  if (error) throw error;
  return data;
}

export async function buscarVinculos() {
  const { data, error } = await supabase
    .from("member_links")
    .select("user_id,member_id,profiles(email),members(name,rank)")
    .order("user_id")
    .limit(100);
  if (error) throw error;
  return data;
}

export async function analisarVinculo(input: {
  requestId: string;
  memberId: string | null;
  aprovar: boolean;
  nota: string;
}) {
  const { error } = await supabase.rpc("review_member_link", {
    _request_id: input.requestId,
    _member_id: input.memberId!,
    _approve: input.aprovar,
    _note: input.nota,
  });
  if (error) throw error;
}

export async function retirarVinculo(userId: string) {
  const { error } = await supabase.rpc("revoke_member_link", { _user_id: userId });
  if (error) throw error;
}

export async function buscarAuditoria() {
  const { data, error } = await supabase
    .from("administrative_audit")
    .select("id,actor_id,entity_type,member_id,action,old_values,new_values,created_at")
    .order("created_at", { ascending: false })
    .order("id")
    .limit(50);
  if (error) throw error;
  return data;
}
