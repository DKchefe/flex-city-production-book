import { timingSafeEqual, createHash } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";

const page = { limit: z.number().int().min(1).max(100).default(50), after: z.string().uuid().optional() };
const inputSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("list_authorized_djs"), ...page }).strict(),
  z.object({ action: z.literal("list_active_transmissions"), ...page }).strict(),
  z.object({ action: z.literal("check_dj"), discord_user_id: z.string().regex(/^\d{5,30}$/) }).strict(),
]);
const djFields = "id,member_id,discord_user_id,discord_username,status,member:members!inner(id,name,rank)";
const djSelect = `${djFields},discord_verified_at,authorized_by,authorized_at`;

function response(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
}

async function readBody(request: Request): Promise<string> {
  const reader = request.body?.getReader();
  if (!reader) return "";
  const decoder = new TextDecoder();
  let size = 0;
  let text = "";
  try {
    for (;;) {
      const part = await reader.read();
      if (part.done) break;
      size += part.value.byteLength;
      if (size > 4096) { await reader.cancel(); throw new Error("body_limit"); }
      text += decoder.decode(part.value, { stream: true });
    }
    return text + decoder.decode();
  } finally { reader.releaseLock(); }
}

// Dependencies are injected for isolated tests; the route supplies only the main Cloud client.
export async function handleBerlinFmDiscord(request: Request, dependencies: {
  token: string | undefined;
  loadClient: () => Promise<SupabaseClient<Database>>;
}): Promise<Response> {
  if (request.method !== "POST") return response({ error: "Método não permitido." }, 405);
  if (!dependencies.token) return response({ error: "Integração indisponível." }, 503);
  const supplied = /^Bearer ([^\s]+)$/i.exec(request.headers.get("authorization") ?? "")?.[1];
  if (!supplied || !timingSafeEqual(
    createHash("sha256").update(supplied).digest(),
    createHash("sha256").update(dependencies.token).digest(),
  )) return response({ error: "Não autorizado." }, 401);
  if (request.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() !== "application/json") {
    return response({ error: "Envie JSON." }, 415);
  }
  let raw: unknown;
  try { raw = JSON.parse(await readBody(request)); }
  catch (error) { return response({ error: "Requisição inválida." }, error instanceof Error && error.message === "body_limit" ? 413 : 400); }
  const parsed = inputSchema.safeParse(raw);
  if (!parsed.success) return response({ error: "Parâmetros inválidos." }, 400);
  const input = parsed.data;
  try {
    const client = await dependencies.loadClient();
    if (input.action === "check_dj") {
      const { data, error } = await client.from("berlin_fm_djs").select(djSelect)
        .eq("discord_user_id", input.discord_user_id).limit(1).maybeSingle();
      if (error) throw new Error("query_failed");
      if (!data) return response({ data: { authorized: false, dj: null } });
      const { discord_verified_at, authorized_by, authorized_at, ...dj } = data;
      const authorized = data.status === "authorized" && Boolean(discord_verified_at && authorized_by && authorized_at);
      return response({ data: { authorized, dj } });
    }
    if (input.action === "list_authorized_djs") {
      let query = client.from("berlin_fm_djs").select(djFields).eq("status", "authorized")
        .not("discord_verified_at", "is", null).not("authorized_by", "is", null).not("authorized_at", "is", null)
        .order("id").limit(input.limit);
      if (input.after) query = query.gt("id", input.after);
      const { data, error } = await query;
      if (error) throw new Error("query_failed");
      const rows = data ?? [];
      return response({ data: rows, next_cursor: rows.length ? rows[rows.length - 1]?.id ?? null : null });
    }
    let query = client.from("berlin_fm_transmissions")
      .select(`id,dj_id,status,discord_guild_id,voice_channel_id,started_at,ended_at,dj:berlin_fm_djs!inner(${djFields})`)
      .eq("status", "live").is("ended_at", null).eq("dj.status", "authorized")
      .not("dj.discord_verified_at", "is", null).not("dj.authorized_by", "is", null).not("dj.authorized_at", "is", null)
      .order("id").limit(input.limit);
    if (input.after) query = query.gt("id", input.after);
    const { data, error } = await query;
    if (error) throw new Error("query_failed");
    const rows = data ?? [];
    return response({ data: rows, next_cursor: rows.length ? rows[rows.length - 1]?.id ?? null : null });
  } catch {
    return response({ error: "Não foi possível consultar a integração." }, 503);
  }
}
