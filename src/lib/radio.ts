import { createServerFn } from "@tanstack/react-start";

import { interpretarStatus, type EstadoRadio } from "@/lib/radio-status";

/** Público de propósito: devolve apenas o endereço de escuta e os dados no ar. */
export const consultarRadio = createServerFn({ method: "GET" }).handler(
  async (): Promise<EstadoRadio> => {
    const url = process.env["BERLIN_FM_STREAM_URL"];
    if (!url || !URL.canParse(url) || !url.startsWith("https://")) {
      return { estado: "nao_configurada" };
    }
    try {
      const resposta = await fetch(new URL("/status-json.xsl", url), {
        signal: AbortSignal.timeout(5000),
      });
      if (!resposta.ok) throw new Error(`Icecast respondeu ${resposta.status}`);
      return interpretarStatus(await resposta.json(), url);
    } catch (error) {
      console.error("[Berlin FM] Falha ao consultar o streaming:", error);
      return { estado: "indisponivel", url };
    }
  },
);
