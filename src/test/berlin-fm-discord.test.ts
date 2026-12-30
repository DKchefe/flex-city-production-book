import { describe, expect, it, vi } from "vitest";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { handleBerlinFmDiscord } from "@/lib/berlin-fm-discord.server";

// Synthetic credential used only by these isolated tests, never a saved secret.
const fixtureToken = "isolated-test-credential";
function setup(body: unknown, rows: unknown = [], authorization: string | null = `Bearer ${fixtureToken}`) {
  const urls: URL[] = [];
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    expect(init?.method ?? "GET").toBe("GET");
    urls.push(new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url));
    return Response.json(rows);
  });
  const client = createClient<Database>("https://example.test", "synthetic-public-key", {
    auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: fetchMock },
  });
  const loadClient = vi.fn(async () => client);
  const headers = new Headers({ "Content-Type": "application/json" });
  if (authorization) headers.set("Authorization", authorization);
  const request = new Request("https://example.test/api/public/berlin-fm-discord", { method: "POST", headers, body: JSON.stringify(body) });
  return { request, deps: { token: fixtureToken, loadClient }, urls, fetchMock };
}
describe("Berlin FM: consultas autenticadas", () => {
  it.each([null, "Bearer wrong", "Basic wrong"])("nega credencial inválida antes de acessar o banco (%s)", async (auth) => {
    const s = setup({ action: "list_authorized_djs" }, [], auth);
    expect((await handleBerlinFmDiscord(s.request, s.deps)).status).toBe(401);
    expect(s.deps.loadClient).not.toHaveBeenCalled();
  });
  it("falha fechada quando o segredo não está configurado", async () => {
    const s = setup({ action: "list_authorized_djs" });
    expect((await handleBerlinFmDiscord(s.request, { ...s.deps, token: undefined })).status).toBe(503);
    expect(s.deps.loadClient).not.toHaveBeenCalled();
  });
  it.each([{ action: "register_announcement" }, { action: "list_authorized_djs", limit: 101 }, { action: "list_authorized_djs", table: "profiles" }])("rejeita operações de escrita e entradas não permitidas", async (body) => {
    const s = setup(body);
    expect((await handleBerlinFmDiscord(s.request, s.deps)).status).toBe(400);
    expect(s.deps.loadClient).not.toHaveBeenCalled();
  });
  it("limita o corpo mesmo sem Content-Length", async () => {
    const s = setup({ action: "check_dj", extra: "x".repeat(5000) });
    expect((await handleBerlinFmDiscord(s.request, s.deps)).status).toBe(413);
    expect(s.deps.loadClient).not.toHaveBeenCalled();
  });
  it("consulta somente DJs autorizados e verificados com paginação por ID", async () => {
    const s = setup({ action: "list_authorized_djs", limit: 2, after: "00000000-0000-4000-8000-000000000001" });
    const response = await handleBerlinFmDiscord(s.request, s.deps);
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({ data: [], next_cursor: null });
    const params = s.urls[0]!.searchParams;
    expect(params.get("status")).toBe("eq.authorized");
    for (const field of ["discord_verified_at", "authorized_by", "authorized_at"]) expect(params.get(field)).toBe("not.is.null");
    expect(params.get("limit")).toBe("2");
    expect(params.get("id")).toBe("gt.00000000-0000-4000-8000-000000000001");
    expect(params.get("select")).toContain("members!inner");
  });
  it("consulta apenas transmissões live de DJs ainda autorizados", async () => {
    const s = setup({ action: "list_active_transmissions" });
    expect((await handleBerlinFmDiscord(s.request, s.deps)).status).toBe(200);
    const params = s.urls[0]!.searchParams;
    expect(params.get("status")).toBe("eq.live");
    expect(params.get("ended_at")).toBe("is.null");
    expect(params.get("dj.status")).toBe("eq.authorized");
    for (const field of ["discord_verified_at", "authorized_by", "authorized_at"]) expect(params.get(`dj.${field}`)).toBe("not.is.null");
  });
  it.each([
    { status: "authorized", discord_verified_at: "date", authorized_by: "admin", authorized_at: "date", expected: true },
    { status: "suspended", discord_verified_at: "date", authorized_by: "admin", authorized_at: "date", expected: false },
    { status: "authorized", discord_verified_at: null, authorized_by: "admin", authorized_at: "date", expected: false },
  ])("confere autorização sem expor campos administrativos", async ({ expected, ...fields }) => {
    const s = setup({ action: "check_dj", discord_user_id: "1234567890" }, [{ id: "dj", member: { id: "member", name: "Nick", rank: "Laranja" }, ...fields }]);
    const response = await handleBerlinFmDiscord(s.request, s.deps);
    const payload = await response.json();
    expect(payload.data.authorized).toBe(expected);
    expect(payload.data.dj).not.toHaveProperty("authorized_by");
    expect(payload.data.dj).not.toHaveProperty("discord_verified_at");
    expect(s.urls[0]!.searchParams.get("discord_user_id")).toBe("eq.1234567890");
  });
});
