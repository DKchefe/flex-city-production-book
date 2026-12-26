import { CheckCircle2, Clock, Target } from "lucide-react";

import { formatar, type MembroSemana } from "@/lib/livro";
import { calcularResumoMetas, type MetaIndividual } from "@/lib/metas";
import { cn } from "@/lib/utils";

interface Props {
  metas: MetaIndividual[];
  registro: MembroSemana;
}

const COR_BARRA = {
  concluida: "bg-success",
  em_andamento: "bg-gold",
  pendente: "bg-primary",
} as const;

const COR_SELO = {
  concluida: "border-success/40 bg-success/10 text-success",
  em_andamento: "border-gold/40 bg-gold/10 text-gold",
  pendente: "border-primary/50 bg-primary/15 text-foreground",
} as const;

export function PainelMetas({ metas, registro }: Props) {
  const resumo = calcularResumoMetas(metas, registro);
  if (resumo.itens.length === 0) return null;

  const tituloCargo =
    registro.cargo === "Laranja"
      ? "Meta Semanal de GP"
      : registro.cargo === "Gerente"
        ? `Responsabilidades — Gerente${registro.setor ? ` (${registro.setor})` : ""}`
        : registro.cargo === "Novato"
          ? "Minhas Metas da Semana"
          : "Metas Semanais";

  const mensagemConcluida =
    registro.cargo === "Novato" ? "META SEMANAL CONCLUÍDA!" : "META CUMPRIDA!";

  return (
    <section
      aria-label="Painel individual de metas semanais"
      className="rounded-xl border border-gold/30 bg-card p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-[0.65rem] uppercase tracking-[0.24em] text-gold">
            Acompanhamento ponderado
          </p>
          <h3 className="mt-0.5 flex items-center gap-2 font-display text-2xl font-bold uppercase tracking-wide sm:text-3xl">
            <Target className="size-5 text-gold" />
            {tituloCargo}
          </h3>
        </div>
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wide",
            COR_SELO[resumo.estadoGeral],
          )}
        >
          {resumo.estadoGeral === "concluida" ? (
            <>
              <CheckCircle2 className="size-3.5" /> {mensagemConcluida}
            </>
          ) : resumo.estadoGeral === "em_andamento" ? (
            <>
              <Clock className="size-3.5" /> Em andamento
            </>
          ) : (
            <>
              <Clock className="size-3.5" /> Pendente
            </>
          )}
        </span>
      </div>

      {/* Barra geral */}
      <div className="mt-4 rounded-lg border bg-background/60 p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
          <span className="font-medium text-foreground">
            {registro.cargo === "Gerente"
              ? "Conclusão geral ponderada"
              : registro.cargo === "Novato"
                ? `Progresso geral (${resumo.obrigatoriasConcluidas}/${resumo.totalObrigatorias} obrigatórias)`
                : "Progresso geral da semana"}
          </span>
          <span className="font-mono text-base font-semibold text-gold">
            {resumo.percentualGeralReal.toLocaleString("pt-BR")}% concluído
          </span>
        </div>
        <div className="mt-2 h-3 overflow-hidden rounded-full bg-muted">
          <div
            className={cn(
              "h-full rounded-full transition-all duration-500 ease-out",
              COR_BARRA[resumo.estadoGeral],
            )}
            style={{ width: `${resumo.percentualGeralBarra}%` }}
          />
        </div>
      </div>

      {/* Barras individuais */}
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {resumo.itens.map((item) => (
          <div key={item.id} className="rounded-lg border bg-background/40 p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-medium">{item.titulo}</p>
                <p className="text-[0.65rem] uppercase tracking-wider text-muted-foreground">
                  {registro.cargo === "Gerente"
                    ? `Peso ${item.peso.toLocaleString("pt-BR")}`
                    : item.obrigatoria
                      ? "Obrigatória"
                      : "Complementar"}
                </p>
              </div>
              <span className="shrink-0 font-mono text-sm font-semibold tabular-nums">
                {formatar(item.atual)} / {formatar(item.meta)}
              </span>
            </div>
            <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-muted">
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-500 ease-out",
                  COR_BARRA[item.estado],
                )}
                style={{ width: `${item.percentualBarra}%` }}
              />
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-1 text-xs">
              <span className="font-mono text-muted-foreground">
                {item.percentualReal.toLocaleString("pt-BR")}% concluído
              </span>
              {item.concluida ? (
                <span className="font-semibold text-success">
                  {item.excedente > 0
                    ? `META CUMPRIDA (+${formatar(item.excedente)})`
                    : "META CUMPRIDA"}
                </span>
              ) : (
                <span className="text-muted-foreground">
                  Faltam {formatar(item.restante)}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
