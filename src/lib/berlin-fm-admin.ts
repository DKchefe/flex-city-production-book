
import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

function createSecretKeyFetch(secretKey: string): typeof fetch {
  return (input, init) => {
    const headers = new Headers(
      typeof Request !== "undefined" && input instanceof Request
        ? input.headers
        : undefined,
    );

    if (init?.headers) {
      new Headers(init.headers).forEach((value, key) => {
        headers.set(key, value);
      });
    }

    if (headers.get("Authorization") === `Bearer ${secretKey}`) {
      headers.delete("Authorization");
    }

    headers.set("apikey", secretKey);

    return fetch(input, { ...init, headers });
  };
}

async function getAdminClient() {
  const url = process.env["BERLIN_FM_SUPABASE_URL"];
  const secretKey = process.env["BERLIN_FM_SUPABASE_SECRET_KEY"];

  if (!url || !secretKey) {
    throw new Error("A integração Berlin FM não está configurada no servidor.");
  }

  return createClient(url, secretKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      fetch: createSecretKeyFetch(secretKey),
    },
  });
}

export const listarDjsBerlinFm = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isAdmin, error: permissionError } =
      await context.supabase.rpc("is_berlin_admin", {
        _user_id: context.userId,
      });

    if (permissionError) {
      console.error("[Berlin FM] listarDjsBerlinFm falhou:", {
        etapa: "verificar permissão (rpc is_berlin_admin)",
        message: permissionError.message,
        code: permissionError.code,
        details: permissionError.details,
      });
    }

    if (permissionError || isAdmin !== true) {
      throw new Error("Acesso restrito à administração Berlin.");
    }

    const db = await getAdminClient();

    const { data: rows, error } = await db
      .from("berlin_fm_djs")
      .select(
        "id,member_id,discord_user_id,discord_username,status,discord_verified_at,authorized_at,authorized_by,created_at",
      )
      .not("discord_verified_at", "is", null)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("[Berlin FM] listarDjsBerlinFm falhou:", {
        etapa: "consultar berlin_fm_djs",
        message: error.message,
        code: error.code,
        details: error.details,
      });
      throw new Error("Não foi possível carregar os DJs vinculados.");
    }

    const memberIds = [
      ...new Set((rows ?? []).map((row) => row.member_id)),
    ];

    let members: Array<{
      id: string;
      name: string;
      rank: string | null;
      sector: string | null;
    }> = [];

    if (memberIds.length) {
      const result = await db
        .from("members")
        .select("id,name,rank,sector")
        .in("id", memberIds);

      if (result.error) {
        console.error("[Berlin FM] listarDjsBerlinFm falhou:", {
          etapa: "consultar members",
          message: result.error.message,
          code: result.error.code,
          details: result.error.details,
        });
        throw new Error("Não foi possível carregar os integrantes.");
      }

      members = result.data ?? [];
    }

    const byId = new Map(
      members.map((member) => [member.id, member]),
    );

    return (rows ?? []).map((dj) => ({
      ...dj,
      member: byId.get(dj.member_id) ?? null,
    }));
  });

export const atualizarStatusDjBerlinFm = createServerFn({
  method: "POST",
})
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      djId: z.string().uuid(),
      status: z.enum(["authorized", "suspended", "removed"]),
    }),
  )
  .handler(async ({ data, context }) => {
    const { data: isAdmin, error: permissionError } =
      await context.supabase.rpc("is_berlin_admin", {
        _user_id: context.userId,
      });

    if (permissionError || isAdmin !== true) {
      throw new Error("Acesso restrito à administração Berlin.");
    }

    const db = await getAdminClient();

    const { data: current, error: readError } = await db
      .from("berlin_fm_djs")
      .select("id,member_id,status,discord_username")
      .eq("id", data.djId)
      .maybeSingle();

    if (readError || !current) {
      throw new Error("DJ não encontrado.");
    }

    const now = new Date().toISOString();

    const update =
      data.status === "authorized"
        ? {
            status: data.status,
            authorized_by: context.userId,
            authorized_at: now,
            updated_at: now,
          }
        : {
            status: data.status,
            updated_at: now,
          };

    const { error } = await db
      .from("berlin_fm_djs")
      .update(update)
      .eq("id", data.djId);

    if (error) {
      throw new Error("Não foi possível atualizar a autorização do DJ.");
    }

    const { error: auditError } = await db
      .from("administrative_audit")
      .insert({
        actor_id: context.userId,
        entity_type: "berlin_fm_dj",
        entity_id: data.djId,
        member_id: current.member_id,
        action:
          data.status === "authorized"
            ? "DJ autorizado"
            : data.status === "suspended"
              ? "DJ suspenso"
              : "Autorização de DJ removida",
        old_values: {
          status: current.status,
          discord_username: current.discord_username,
        },
        new_values: {
          status: data.status,
        },
      });

    if (auditError) {
      console.error(
        "[Berlin FM] Falha ao registrar auditoria:",
        auditError.message,
      );
    }

    return { success: true };
  });

export const verificarAcessoBerlinFm = createServerFn({
  method: "GET",
})
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.rpc(
      "is_berlin_admin",
      {
        _user_id: context.userId,
      },
    );

    if (error) {
      console.error(
        "[Berlin FM] Erro ao verificar acesso:",
        error.message,
      );

      throw new Error("Não foi possível confirmar sua autorização.");
    }

    return {
      autorizado: data === true,
      userId: context.userId,
      mensagem:
        data === true
          ? "Perfil autorizado para acessar o Berlin FM."
          : "Seu perfil não possui autorização para acessar o Berlin FM.",
    };
  });
