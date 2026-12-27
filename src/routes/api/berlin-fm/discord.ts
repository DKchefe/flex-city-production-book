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

        return Response.json(
          {
            ok: true,
            service: "berlin-fm-discord",
            version: 1,
          },
          {
            headers: {
              "Cache-Control": "no-store",
            },
          },
        );
      },
    },
  },
});
