import { useQuery } from "@tanstack/react-query";

import { buscarMetasSemana, ehTabelaPendente } from "@/lib/berlin-modulos";
import { formatar, rotuloSemana, type MembroSemana } from "@/lib/livro";
import { cn } from "@/lib/utils";

/** Meta semanal de GP do próprio Laranja; o GP vem do Caderno. */
export function MetaGpLaranja({ registro, semana }: { registro: MembroSemana; semana: string }) {
  const metas = useQuery({
    queryKey: ["metas-semana", semana, registro.id],
    queryFn: () => buscarMetasSemana(semana, registro.id),
    refetchInterval: 30_000,
  });
  const alvo = metas.data?.find((m) => m.metric_key === "gp")?.target_value ?? 0;
  const percentual = alvo > 0 ? Math.floor((registro.gp / alvo) * 100) : 0;
  const cumprida = alvo > 0 && registro.gp >= alvo;

  const aviso = metas.isPending
    ? "Carregando a meta…"
    : metas.isError
      ? ehTabelaPendente(metas.error)
        ? "As metas ainda não foram ativadas no banco de dados."
        : "Não foi possível carregar a meta."
      : alvo === 0
        ? "Meta de GP ainda não definida para esta semana."
        : null;

  return (
    <section
      aria-label="Meta semanal de GP"
      className="mb-6 rounded-lg border border-gold/40 bg-card p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-display text-lg font-bold uppercase tracking-wide">
          Sua meta de <span className="text-gold">GP</span>
        </p>
        <p className="text-xs text-muted-foreground">{rotuloSemana(semana)}</p>
      </div>
      {aviso ? (
        <p className="mt-2 text-sm text-muted-foreground">
          {formatar(registro.gp)} GP registrados. {aviso}
        </p>
      ) : (
        <>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="font-mono tabular-nums">
              {formatar(registro.gp)} / {formatar(alvo)} GP · {percentual}%
            </span>
            <span className={cn("font-medium", cumprida ? "text-success" : "text-gold")}>
              {cumprida ? "Meta cumprida" : "Pendente"}
            </span>
          </div>
          <div
            role="progressbar"
            aria-label="Progresso de GP"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.min(100, percentual)}
            className="mt-2 h-2 overflow-hidden rounded-full bg-muted"
          >
            <div
              className={cn(
                "h-full rounded-full transition-all",
                cumprida ? "bg-success" : "bg-gold",
              )}
              style={{ width: `${Math.min(100, percentual)}%` }}
            />
          </div>
        </>
      )}
    </section>
  );
}
