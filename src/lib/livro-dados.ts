import { supabase } from "@/integrations/supabase/client";

import {
  PRODUCAO_VAZIA,
  fimDaSemana,
  type Cargo,
  type MembroSemana,
  type MembroValores,
  type Situacao,
} from "./livro";

export type Papel = "admin" | "gerente";

export interface Conta {
  id: string;
  email: string;
  papel: Papel | null;
}

function falhar(erro: { message: string } | null): void {
  if (erro) throw new Error(erro.message);
}

export async function buscarPapel(userId: string): Promise<Papel | null> {
  const { data, error } = await supabase.from("user_roles").select("role").eq("user_id", userId);
  falhar(error);
  const papeis = (data ?? []).map((r) => r.role);
  return papeis.includes("admin") ? "admin" : papeis.includes("gerente") ? "gerente" : null;
}

export async function buscarSemana(semana: string): Promise<MembroSemana[]> {
  const [membros, registros] = await Promise.all([
    supabase
      .from("members")
      .select("id, name, rank, joined_on")
      .lte("joined_on", fimDaSemana(semana))
      .order("name")
      .order("id"),
    supabase
      .from("weekly_records")
      .select("member_id, bucks, gp, deliveries, services, status")
      .eq("week_start", semana),
  ]);
  falhar(membros.error);
  falhar(registros.error);
  const porMembro = new Map((registros.data ?? []).map((r) => [r.member_id, r]));
  return (membros.data ?? []).map((m) => {
    const r = porMembro.get(m.id);
    return {
      id: m.id,
      nome: m.name,
      cargo: m.rank as Cargo,
      entrada: m.joined_on,
      ...(r
        ? {
            bucks: Number(r.bucks),
            gp: r.gp,
            entregas: r.deliveries,
            servicos: r.services,
            situacao: r.status as Situacao,
          }
        : PRODUCAO_VAZIA),
    };
  });
}

export async function salvarMembro(input: {
  id: string | null;
  semana: string;
  entrada: string;
  valores: MembroValores;
}): Promise<void> {
  const { id, semana, entrada, valores } = input;
  let membroId = id;
  if (membroId) {
    const { error } = await supabase
      .from("members")
      .update({ name: valores.nome, rank: valores.cargo })
      .eq("id", membroId);
    falhar(error);
  } else {
    const { data, error } = await supabase
      .from("members")
      .insert({ name: valores.nome, rank: valores.cargo, joined_on: entrada })
      .select("id")
      .single();
    falhar(error);
    membroId = data?.id ?? null;
  }
  if (!membroId) throw new Error("Integrante não encontrado.");
  const { error } = await supabase.from("weekly_records").upsert(
    {
      member_id: membroId,
      week_start: semana,
      bucks: valores.bucks,
      gp: valores.gp,
      deliveries: valores.entregas,
      services: valores.servicos,
      status: valores.situacao,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "member_id,week_start" },
  );
  falhar(error);
}

export async function mudarSituacao(input: {
  id: string;
  semana: string;
  situacao: Situacao;
}): Promise<void> {
  const { error } = await supabase.from("weekly_records").upsert(
    {
      member_id: input.id,
      week_start: input.semana,
      status: input.situacao,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "member_id,week_start" },
  );
  falhar(error);
}

export async function removerMembro(id: string): Promise<void> {
  const { error } = await supabase.from("members").delete().eq("id", id);
  falhar(error);
}

export async function buscarContas(): Promise<Conta[]> {
  const [perfis, papeis] = await Promise.all([
    supabase.from("profiles").select("id, email").order("created_at").order("id"),
    supabase.from("user_roles").select("user_id, role"),
  ]);
  falhar(perfis.error);
  falhar(papeis.error);
  return (perfis.data ?? []).map((p) => {
    const dele = (papeis.data ?? []).filter((r) => r.user_id === p.id).map((r) => r.role);
    return {
      id: p.id,
      email: p.email,
      papel: dele.includes("admin") ? "admin" : dele.includes("gerente") ? "gerente" : null,
    };
  });
}

export async function definirGerente(input: { userId: string; liberar: boolean }): Promise<void> {
  const consulta = input.liberar
    ? supabase.from("user_roles").insert({ user_id: input.userId, role: "gerente" })
    : supabase.from("user_roles").delete().eq("user_id", input.userId).eq("role", "gerente");
  const { error } = await consulta;
  falhar(error);
}
