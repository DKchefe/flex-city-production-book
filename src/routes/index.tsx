import { createFileRoute, redirect } from "@tanstack/react-router";

const TITULO = "Livro de Produção — Flex City";
const DESCRICAO =
  "Controle semanal da organização: integrantes, bucks, GP, entregas, serviços, metas e ranking dos mais produtivos.";

// The app has no public page: / sends everyone to the book, whose gate asks for sign-in.
export const Route = createFileRoute("/")({
  beforeLoad: () => {
    throw redirect({ to: "/livro" });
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
});
