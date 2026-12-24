import { createFileRoute, redirect } from "@tanstack/react-router";

import { Entrar } from "@/components/livro/Entrar";
import { supabase } from "@/integrations/supabase/client";

const TITULO = "Entrar — Livro de Produção";
const DESCRICAO = "Acesso dos gerentes ao Livro de Produção da organização no Flex City.";

export const Route = createFileRoute("/auth")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    if (data.session) throw redirect({ to: "/livro" });
  },
  head: () => ({
    meta: [
      { title: TITULO },
      { name: "description", content: DESCRICAO },
      { property: "og:title", content: TITULO },
      { property: "og:description", content: DESCRICAO },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Entrar,
});
