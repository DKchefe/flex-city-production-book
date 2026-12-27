import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Pause, Play, Radio } from "lucide-react";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { consultarRadio } from "@/lib/radio";
import type { EstadoRadio } from "@/lib/radio-status";

export const Route = createFileRoute("/radio")({
  head: () => ({ meta: [{ title: "Berlin FM · Ao vivo" }] }),
  component: PlayerRadio,
});

function PlayerRadio() {
  const radio = useQuery({
    queryKey: ["radio"],
    queryFn: () => consultarRadio(),
    refetchInterval: 10_000,
  });
  const audio = useRef<HTMLAudioElement>(null);
  const querOuvir = useRef(false);
  const [tocando, setTocando] = useState(false);
  const [aviso, setAviso] = useState("");
  const [volume, setVolume] = useState(0.8);

  const dados = radio.data as EstadoRadio | undefined;
  const noAr = dados?.estado === "ao_vivo" ? dados : null;
  const url = dados && "url" in dados ? dados.url : "";

  function tocar() {
    const el = audio.current;
    if (!el || !url) return;
    querOuvir.current = true;
    setAviso("Conectando…");
    el.volume = volume;
    el.src = `${url}?t=${Date.now()}`; // evita ouvir um trecho antigo em cache
    el.play().catch(() => setAviso("Não foi possível reproduzir. Tente novamente."));
  }

  function pausar() {
    querOuvir.current = false;
    audio.current?.pause();
    audio.current?.removeAttribute("src");
    audio.current?.load();
    setTocando(false);
    setAviso("");
  }

  function reconectar() {
    setTocando(false);
    if (!querOuvir.current) return;
    setAviso("Reconectando…");
    window.setTimeout(() => {
      if (querOuvir.current) tocar();
    }, 3000);
  }

  const situacao = radio.isPending
    ? "Consultando a rádio…"
    : radio.isError || dados?.estado === "indisponivel"
      ? "Servidor de áudio indisponível"
      : dados?.estado === "nao_configurada"
        ? "Rádio ainda não configurada"
        : noAr
          ? "AO VIVO"
          : "Rádio offline";

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-4 px-4 py-10">
      <section className="space-y-5 rounded-2xl border border-gold/40 bg-card p-6 text-center">
        <Radio className="mx-auto size-16 text-gold" />
        <h1 className="font-display text-4xl font-bold uppercase">Berlin FM</h1>
        <p
          role="status"
          className={noAr ? "font-bold text-primary" : "text-sm text-muted-foreground"}
        >
          {noAr && (
            <span className="mr-2 inline-block size-2 animate-pulse rounded-full bg-primary" />
          )}
          {situacao}
        </p>
        {noAr && (
          <div className="space-y-1">
            <p className="text-xl font-semibold">{noAr.musica || "Música não informada"}</p>
            {noAr.artista && <p className="text-muted-foreground">{noAr.artista}</p>}
            <p className="text-sm">{[noAr.dj, noAr.programa].filter(Boolean).join(" · ")}</p>
            <p className="text-xs text-muted-foreground">Ouvintes: {noAr.ouvintes}</p>
          </div>
        )}
        <Button
          size="lg"
          disabled={!tocando && !aviso && !noAr}
          onClick={tocando || aviso ? pausar : tocar}
        >
          {tocando || aviso ? <Pause className="size-5" /> : <Play className="size-5" />}
          {tocando || aviso ? "Pausar" : "Ouvir"}
        </Button>
        <p aria-live="polite" className="text-sm text-muted-foreground">
          {aviso}
        </p>
        <label className="flex items-center gap-3 text-sm">
          Volume
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={volume}
            className="w-full accent-primary"
            onChange={(e) => {
              setVolume(Number(e.target.value));
              if (audio.current) audio.current.volume = Number(e.target.value);
            }}
          />
        </label>
        <audio
          ref={audio}
          preload="none"
          onPlaying={() => {
            setTocando(true);
            setAviso("");
          }}
          onError={reconectar}
          onEnded={reconectar}
        />
      </section>
      <Link to="/" className="text-center text-sm text-muted-foreground underline">
        Ir para o site
      </Link>
    </main>
  );
}
