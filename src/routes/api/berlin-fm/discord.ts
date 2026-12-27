import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { gerarCodigoVinculo } from "@/lib/berlin-fm-codigo";

function tokenMatches(received: string, expected: string): boolean {
  const encoder = new TextEncoder();
  const receivedBytes = encoder.encode(received);
  const expectedBytes = encoder.encode(expected);

  if (receivedBytes.length !== expectedBytes.length) return false;

  let difference = 0;
  for (let index = 0; index < receivedBytes.length; index += 1) {
    difference |= receivedBytes[index]! ^ expectedBytes[index]!;
  }
  return difference === 0;
}

function unauthorized(): Response {
  return Response.json(
    { error: "Unauthorized" },
    {
      status: 401,
      headers: {
        "Cache-Control": "no-store",
        "WWW-Authenticate": "Bearer",
      },
    },
  );
}

const pedidoDeCodigo = z.object({
  discord_user_id: z.string().regex(/^\d{5,30}$/),
  discord_username: z.string().trim().min(2).max(100),
});

/** Devolve a resposta de erro quando o token do bot está ausente ou incorreto. */
function verificarBot(request: Request): Response | null {
  const expectedToken = process.env["BERLIN_FM_DISCORD_API_TOKEN"];
  if (!expectedToken) {
    return Response.json(
      { error: "Berlin FM Discord integration is not configured" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
  const authorization = request.headers.get("authorization") ?? "";
  const prefix = "Bearer ";
  if (!authorization.startsWith(prefix)) return unauthorized();
  const receivedToken = authorization.slice(prefix.length).trim();
  if (!receivedToken || !tokenMatches(receivedToken, expectedToken)) return unauthorized();
  return null;
}

function responder(corpo: object, status = 200): Response {
  return Response.json(corpo, { status, headers: { "Cache-Control": "no-store" } });
}

async function criarCodigo(request: Request): Promise<Response> {
  const negado = verificarBot(request);
  if (negado) return negado;

  const pedido = pedidoDeCodigo.safeParse(await request.json().catch(() => null));
  if (!pedido.success) return responder({ error: "Invalid request" }, 400);

  try {
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const { discord_user_id } = pedido.data;

    const existente = await db
      .from("berlin_fm_djs")
      .select("id")
      .eq("discord_user_id", discord_user_id)
      .maybeSingle();
    if (existente.error) throw existente.error;
    if (existente.data) return responder({ error: "already_linked" }, 409);

    // Só o código mais recente de cada conta continua válido.
    const limpeza = await db
      .from("berlin_fm_link_codes")
      .delete()
      .eq("discord_user_id", discord_user_id)
      .is("used_at", null);
    if (limpeza.error) throw limpeza.error;

    const { codigo, hash } = await gerarCodigoVinculo();
    const expira = new Date(Date.now() + 10 * 60_000).toISOString();
    const { error } = await db
      .from("berlin_fm_link_codes")
      .insert({ ...pedido.data, code_hash: hash, expires_at: expira });
    if (error) throw error;

    return responder({ code: codigo, expires_at: expira }, 201);
  } catch (error) {
    console.error("[Berlin FM Discord] Failed to create link code:", error);
    return responder({ error: "Failed to create link code" }, 500);
  }
}

export const Route = createFileRoute("/api/berlin-fm/discord")({
  server: {
    handlers: {
      POST: ({ request }) => criarCodigo(request),
      GET: async ({ request }) => {
        const negado = verificarBot(request);
        if (negado) return negado;

        try {
          // This module is server-only and its service-role key never reaches the browser.
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const db = supabaseAdmin;

          const { data: djRows, error: djsError } = await db
            .from("berlin_fm_djs")
            .select("id, member_id, discord_user_id, discord_username, authorized_at")
            .eq("status", "authorized")
            .not("discord_verified_at", "is", null)
            .not("authorized_by", "is", null)
            .not("authorized_at", "is", null);

          if (djsError) {
            console.error("[Berlin FM Discord] Failed to load DJs:", djsError);
            return Response.json(
              { error: "Failed to load Berlin FM DJs" },
              { status: 500, headers: { "Cache-Control": "no-store" } },
            );
          }

          const memberIds = [...new Set((djRows ?? []).map((dj) => dj.member_id))];

          let memberRows: Array<{
            id: string;
            name: string;
            rank: string | null;
            sector: string | null;
          }> = [];

          if (memberIds.length > 0) {
            const { data, error } = await db
              .from("members")
              .select("id, name, rank, sector")
              .in("id", memberIds);

            if (error) {
              console.error("[Berlin FM Discord] Failed to load members:", error);
              return Response.json(
                { error: "Failed to load Berlin FM member details" },
                { status: 500, headers: { "Cache-Control": "no-store" } },
              );
            }

            memberRows = data ?? [];
          }

          const membersById = new Map(memberRows.map((member) => [member.id, member]));

          const djs = (djRows ?? []).map((dj) => ({
            id: dj.id,
            discord_user_id: dj.discord_user_id,
            discord_username: dj.discord_username,
            authorized_at: dj.authorized_at,
            member: membersById.get(dj.member_id) ?? null,
          }));

          const { data: transmissionRows, error: transmissionsError } = await db
            .from("berlin_fm_transmissions")
            .select("id, dj_id, discord_guild_id, voice_channel_id, started_at")
            .eq("status", "live")
            .is("ended_at", null);

          if (transmissionsError) {
            console.error("[Berlin FM Discord] Failed to load transmissions:", transmissionsError);
            return Response.json(
              { error: "Failed to load Berlin FM transmissions" },
              { status: 500, headers: { "Cache-Control": "no-store" } },
            );
          }

          const djsById = new Map(djs.map((dj) => [dj.id, dj] as const));

          const transmissions = (transmissionRows ?? [])
            .filter((transmission) => djsById.has(transmission.dj_id))
            .map((transmission) => ({
              ...transmission,
              dj: djsById.get(transmission.dj_id),
            }));

          return Response.json(
            {
              ok: true,
              service: "berlin-fm-discord",
              version: 1,
              generated_at: new Date().toISOString(),
              djs,
              transmissions,
            },
            {
              headers: {
                "Cache-Control": "no-store",
              },
            },
          );
        } catch (error) {
          console.error("[Berlin FM Discord] Unexpected API error:", error);
          return Response.json(
            { error: "Berlin FM Discord integration failed" },
            { status: 500, headers: { "Cache-Control": "no-store" } },
          );
        }
      },
    },
  },
});
