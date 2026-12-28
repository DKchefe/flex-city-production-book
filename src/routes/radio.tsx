import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect } from "react";

export const Route = createFileRoute("/radio")({
  head: () => ({ meta: [{ title: "Berlin FM · Ao vivo" }] }),
  component: PlayerRadio,
});

function PlayerRadio() {
  useEffect(() => {
    const script = document.createElement("script");
    script.src = "https://cdn.cloud.caster.fm/widgets/embed.js";
    script.async = true;
    document.body.appendChild(script);

    return () => {
      script.remove();
    };
  }, []);

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center gap-6 px-4 py-10">
      <section className="space-y-6 rounded-2xl border border-gold/40 bg-card p-6 text-center">
        <h1 className="font-display text-4xl font-bold uppercase">
          Berlin FM
        </h1>

        <p className="text-sm text-muted-foreground">
          Player oficial Caster.fm
        </p>

        <div
          data-type="newStreamPlayer"
          data-publicToken="582793a9-d669-4682-9206-75c7924639b7"
          data-theme="light"
          data-color="e81e4d"
          data-channelId=""
          data-rendered="false"
          className="cstrEmbed"
        >
          <a href="https://www.caster.fm">Shoutcast Hosting</a>
          <a href="https://www.caster.fm">Stream Hosting</a>
          <a href="https://www.caster.fm">Radio Server Hosting</a>
        </div>
      </section>

      <Link
        to="/"
        className="text-center text-sm text-muted-foreground underline"
      >
        Ir para o site
      </Link>
    </main>
  );
}