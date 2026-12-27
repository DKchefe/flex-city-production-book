import { supabase } from "@/integrations/supabase/client";

import {
  PRODUCAO_VAZIA,
  fimDaSemana,
  type Cargo,
  type HistoricoSemana,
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

export interface ResponsavelOpcao {
  userId: string;
  rotulo: string;
  cargo: string;
}

function falhar(erro: { message: string } | null): void {
  if (erro) throw new Error(erro.message);
}

export async function buscarPapel(userId: string): Promise<Papel | null> {
  const { data, error } = await supabase.from("user_roles").select("role").eq("user_id", userId);
  falhar(error);
  const papeis = (data ?? []).map((r) => r.role);
  return papeis.includes("admin") || papeis.includes("bigode") || papeis.includes("raul")
    ? "admin"
    : papeis.includes("gerente")
      ? "gerente"
      : null;
}

export async function buscarSemana(semana: string): Promise<MembroSemana[]> {
  const [membros, registros] = await Promise.all([
    supabase
      .from("members")
      .select("id, name, rank, joined_on, sector, responsible_user_id")
      .lte("joined_on", fimDaSemana(semana))
      // Perfil secundário mantido para login/vínculo, mas oculto do Caderno.
      .neq("name", "DK00 2º")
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
      setor: m.sector ?? "",
      responsavelId: m.responsible_user_id ?? null,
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

export async function buscarHistoricoMembro(memberId: string): Promise<HistoricoSemana[]> {
  const { data, error } = await supabase
    .from("weekly_records")
    .select("week_start, bucks, gp, deliveries, services, status, updated_at")
    .eq("member_id", memberId)
    .order("week_start", { ascending: false })
    .limit(24);
  falhar(error);
  return (data ?? []).map((r) => ({
    semana: r.week_start,
    bucks: Number(r.bucks),
    gp: r.gp,
    entregas: r.deliveries,
    servicos: r.services,
    situacao: r.status as Situacao,
    atualizadoEm: r.updated_at,
  }));
}

export async function buscarMembroVinculado(memberId: string): Promise<{
  id: string;
  nome: string;
  cargo: Cargo;
  entrada: string;
  setor: string;
  responsavelId: string | null;
} | null> {
  const { data, error } = await supabase
    .from("members")
    .select("id, name, rank, joined_on, sector, responsible_user_id")
    .eq("id", memberId)
    .maybeSingle();
  falhar(error);
  if (!data) return null;
  return {
    id: data.id,
    nome: data.name,
    cargo: data.rank as Cargo,
    entrada: data.joined_on,
    setor: data.sector ?? "",
    responsavelId: data.responsible_user_id ?? null,
  };
}

export async function buscarResponsaveis(): Promise<ResponsavelOpcao[]> {
  const [vinculos, perfis, papeis] = await Promise.all([
    supabase.from("member_links").select("user_id, members(name, rank)").order("user_id"),
    supabase.from("profiles").select("id, email").order("created_at"),
    supabase.from("user_roles").select("user_id, role"),
  ]);
  falhar(vinculos.error);
  falhar(perfis.error);
  falhar(papeis.error);

  const cargoPorUser = new Map<string, string>();
  for (const r of papeis.data ?? []) {
    if (["admin", "bigode", "raul", "gerente"].includes(r.role)) {
      const atual = cargoPorUser.get(r.user_id);
      if (!atual || r.role === "admin" || r.role === "bigode" || r.role === "raul") {
        cargoPorUser.set(r.user_id, r.role);
      }
    }
  }

  const emailPorUser = new Map((perfis.data ?? []).map((p) => [p.id, p.email]));
  const nomePorUser = new Map<string, { nome: string; cargo: string }>();
  for (const v of vinculos.data ?? []) {
    const membro = v.members as { name: string; rank: string } | null;
    if (membro) {
      nomePorUser.set(v.user_id, { nome: membro.name, cargo: membro.rank });
    }
  }

  const opcoes: ResponsavelOpcao[] = [];
  for (const [userId, role] of cargoPorUser.entries()) {
    const vinculado = nomePorUser.get(userId);
    const email = emailPorUser.get(userId) ?? "";
    opcoes.push({
      userId,
      rotulo: vinculado ? vinculado.nome : email || userId.slice(0, 8),
      cargo: vinculado ? vinculado.cargo : role === "admin" ? "Administrador" : role,
    });
  }
  return opcoes.sort((a, b) => a.rotulo.localeCompare(b.rotulo, "pt-BR"));
}

/**
 * Gravação atômica via RPC `save_book_member` (SECURITY INVOKER):
 * respeita RLS (`is_berlin_admin`, `can_edit_member`), trigger `guard_member_metadata`
 * e grava automaticamente em `administrative_audit`.
 */
export async function salvarMembro(input: {
  id: string | null;
  semana: string;
  entrada: string;
  valores: MembroValores;
  incluirMetadados?: boolean;
}): Promise<string> {
  const { id, semana, entrada, valores, incluirMetadados = true } = input;
  const payload: Record<string, string | number | null> = {
    nome: valores.nome,
    cargo: valores.cargo,
    bucks: valores.bucks,
    gp: valores.gp,
    entregas: valores.entregas,
    servicos: valores.servicos,
    situacao: valores.situacao,
  };
  if (incluirMetadados) {
    payload["setor"] = (valores.setor ?? "").trim();
    payload["responsavel"] = valores.responsavelId ?? "";
  }
  const { data, error } = await supabase.rpc("save_book_member", {
    _member_id: (id ?? null) as unknown as string,
    _week: semana,
    _joined: entrada,
    _values: payload,
  });
  falhar(error);
  if (!data) throw new Error("Integrante não encontrado ou sem permissão.");
  return data;
}

/**
 * Atualização atômica de situação via RPC `set_book_status` (SECURITY INVOKER):
 * respeita RLS e gera registro automático em `administrative_audit`.
 */
export async function mudarSituacao(input: {
  id: string;
  semana: string;
  situacao: Situacao;
}): Promise<void> {
  const { error } = await supabase.rpc("set_book_status", {
    _member_id: input.id,
    _week: input.semana,
    _status: input.situacao,
  });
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
      papel:
        dele.includes("admin") || dele.includes("bigode") || dele.includes("raul")
          ? "admin"
          : dele.includes("gerente")
            ? "gerente"
            : null,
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
