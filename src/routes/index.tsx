import { createFileRoute, redirect } from "@tanstack/react-router";

const TITULO = "Berlin — Central de Gerenciamento | Flex City";
const DESCRICAO =
  "Central oficial da organização Berlin no Flex City: Caderno de Produção, metas semanais, desempenho e gestão de integrantes.";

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
