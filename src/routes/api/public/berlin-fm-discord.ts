import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/berlin-fm-discord")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { handleBerlinFmDiscord } = await import("@/lib/berlin-fm-discord.server");
        return handleBerlinFmDiscord(request, {
          token: process.env["BERLIN_FM_DISCORD_API_TOKEN"],
          loadClient: async () => {
            const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
            return supabaseAdmin;
          },
        });
      },
    },
  },
});
