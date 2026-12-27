export type EstadoRadio =
  | { estado: "nao_configurada" }
  | { estado: "indisponivel" | "offline"; url: string }
  | {
      estado: "ao_vivo";
      url: string;
      dj: string;
      programa: string;
      musica: string;
      artista: string;
      ouvintes: number;
    };

type Fonte = Record<string, unknown>;

const texto = (v: unknown) => (typeof v === "string" ? v.trim() : "");

/** Lê o status-json.xsl do Icecast. Só há "ao vivo" se existir fonte no mesmo mount. */
export function interpretarStatus(json: unknown, url: string): EstadoRadio {
  const stats = (json as { icestats?: { source?: Fonte | Fonte[] } } | null)?.icestats;
  if (!stats) return { estado: "indisponivel", url };
  const mount = new URL(url).pathname;
  const fonte = [stats.source ?? []].flat().find((f) => {
    const endereco = texto(f["listenurl"]);
    return URL.canParse(endereco) && new URL(endereco).pathname === mount;
  });
  if (!fonte) return { estado: "offline", url };

  // Programas como o BUTT costumam enviar "Artista - Música" em um só campo.
  const titulo = texto(fonte["title"]);
  const corte = titulo.indexOf(" - ");
  const artista = texto(fonte["artist"]) || (corte > 0 ? titulo.slice(0, corte) : "");
  return {
    estado: "ao_vivo",
    url,
    dj: texto(fonte["server_name"]),
    programa: texto(fonte["server_description"]),
    musica: !texto(fonte["artist"]) && corte > 0 ? titulo.slice(corte + 3) : titulo,
    artista,
    ouvintes: Number(fonte["listeners"]) || 0,
  };
}
