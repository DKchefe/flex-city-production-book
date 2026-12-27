import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

function createSecretKeyFetch(secretKey: string): typeof fetch {
  return (input, init) => {
    const headers = new Headers(
      typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined,
    );
    if (init?.headers) {
      new Headers(init.headers).forEach((value, key) => headers.set(key, value));
    }
    // Supabase secret keys are opaque API keys, not JWT bearer tokens.
    if (headers.get("Authorization") === `Bearer ${secretKey}`) {
      headers.delete("Authorization");
    }
    headers.set("apikey", secretKey);
    return fetch(input, { ...init, headers });
  };
}

export const vincularDiscord = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      code: z.string().trim().min(8).max(8).regex(/^[A-Za-z0-9]{8}$/),
    }),
  )
  .handler(async ({ data, context }) => {
    const url = process.env["BERLIN_FM_SUPABASE_URL"];
    const secretKey = process.env["BERLIN_FM_SUPABASE_SECRET_KEY"];

    if (!url || !secretKey) {
      throw new Error("A integração Discord ainda não está configurada no servidor.");
    }

    const code = data.code.trim().toUpperCase();
    const bytes = new TextEncoder().encode(code);
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    const codeHash = Array.from(new Uint8Array(digest))
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");

    const supabase = createClient(url, secretKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
      global: {
        fetch: createSecretKeyFetch(secretKey),
      },
    });

    const { data: result, error } = await supabase.rpc("claim_berlin_fm_link_code", {
      p_code_hash: codeHash,
      p_site_user_id: context.userId,
    });

    if (error) {
      console.error("[Berlin Discord] Falha ao validar código:", error.message);
      throw new Error("Não foi possível validar o código agora. Tente novamente.");
    }

    return result as "success" | "already_linked" | "invalid" | "invalid_or_expired";
  });
