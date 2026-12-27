import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { interpretarVinculo } from "@/lib/discord-resultado";

export const vincularDiscord = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      code: z
        .string()
        .trim()
        .regex(/^[A-Za-z0-9]{8}$/),
    }),
  )
  .handler(async ({ data, context }) => {
    // Chamada com a sessão do usuário: a função do banco identifica a conta por auth.uid().
    const { data: mensagem, error } = await context.supabase.rpc("claim_berlin_fm_link_code", {
      p_code: data.code.toUpperCase(),
    });

    if (error) {
      console.error("[Berlin Discord] Falha ao validar código:", {
        message: error.message,
        code: error.code,
        details: error.details,
      });
      throw new Error("Não foi possível validar o código agora. Tente novamente.");
    }

    return interpretarVinculo(mensagem);
  });
