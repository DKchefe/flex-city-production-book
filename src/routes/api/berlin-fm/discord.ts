import { createFileRoute } from "@tanstack/react-router";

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

export const Route = createFileRoute("/api/berlin-fm/discord")({
  server: {
    handlers: {
      GET: async ({ request }) => {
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
        if (!receivedToken || !tokenMatches(receivedToken, expectedToken)) {
          return unauthorized();
        }

        try {
          // This module is server-only and its service-role key never reaches the browser.
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          // The Berlin FM tables are not yet present in the generated Database type.
          const db = supabaseAdmin as any;

          const { data: djRows, error: djsError } = await db
            .from("berlin_fm_djs")
            .select(
              "id, member_id, discord_user_id, discord_username, authorized_at",
            )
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

          const memberIds = [
            ...new Set((djRows ?? []).map((dj: { member_id: string }) => dj.member_id)),
          ];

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

          const membersById = new Map(
            memberRows.map((member) => [member.id, member]),
          );

          const djs = (djRows ?? []).map(
            (dj: {
              id: string;
              member_id: string;
              discord_user_id: string;
              discord_username: string;
              authorized_at: string;
            }) => ({
              id: dj.id,
              discord_user_id: dj.discord_user_id,
              discord_username: dj.discord_username,
              authorized_at: dj.authorized_at,
              member: membersById.get(dj.member_id) ?? null,
            }),
          );

          const { data: transmissionRows, error: transmissionsError } = await db
            .from("berlin_fm_transmissions")
            .select(
              "id, dj_id, discord_guild_id, voice_channel_id, started_at",
            )
            .eq("status", "live")
            .is("ended_at", null);

          if (transmissionsError) {
            console.error(
              "[Berlin FM Discord] Failed to load transmissions:",
              transmissionsError,
            );
            return Response.json(
              { error: "Failed to load Berlin FM transmissions" },
              { status: 500, headers: { "Cache-Control": "no-store" } },
            );
          }

          const djsById = new Map(djs.map((dj: any) => [dj.id, dj]));

          const transmissions = (transmissionRows ?? [])
            .filter((transmission: { dj_id: string }) =>
              djsById.has(transmission.dj_id),
            )
            .map(
              (transmission: {
                id: string;
                dj_id: string;
                discord_guild_id: string | null;
                voice_channel_id: string | null;
                started_at: string;
              }) => ({
                ...transmission,
                dj: djsById.get(transmission.dj_id),
              }),
            );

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
