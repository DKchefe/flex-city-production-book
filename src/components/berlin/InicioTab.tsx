import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Clock,
  Info,
  Shield,
  Users,
} from "lucide-react";

import { COR_SITUACAO } from "@/components/livro/Livro";
import { Button } from "@/components/ui/button";
import { rotuloPapel, type AcessoLivro } from "@/lib/acesso";
import {
  formatar,
  formatarBucks,
  resumo,
  rotuloSemana,
  type AbaBerlin,
  type MembroSemana,
} from "@/lib/livro";
import { buscarHistoricoMembro } from "@/lib/livro-dados";
import { cn } from "@/lib/utils";

interface Props {
  acesso: AcessoLivro;
  email: string;
  semana: string;
  semanaAtual: string;
  membros: MembroSemana[];
  carregando: boolean;
  onSemana: (s: string) => void;
  onAnterior: () => void;
  onProxima: () => void;
  onIrAba: (aba: AbaBerlin) => void;
}

const DESCRICAO_CARGO: Record<string, string> = {
  admin: "Acesso administrativo completo à Central Berlin.",
  bigode: "Administração completa: metas, membros, cargos, vínculos e auditoria.",
  raul: "Administração completa: metas, membros, cargos, vínculos e auditoria.",
  gerente: "Acompanhamento de equipe e registro de produção dos integrantes sob sua responsabilidade.",
  laranja: "Acompanhe seus resultados semanais e o histórico de GP no Caderno de Produção.",
  novato: "Acompanhe sua evolução semanal e consulte suas entregas, serviços e GP registrados.",
};

export function InicioTab(props: Props) {
  const { acesso, semana, semanaAtual, membros, carregando } = props;
  const meuRegistro = acesso.member_id
    ? (membros.find((m) => m.id === acesso.member_id) ?? null)
    : null;
  const numeros = resumo(membros, semana);
  const pctGeral = numeros.ativos > 0 ? Math.round((numeros.metas / numeros.ativos) * 100) : 0;

  const minhaEquipe =
    acesso.role === "gerente"
      ? membros.filter((m) => acesso.editable_ids.includes(m.id))
      : [];
  const resumoEquipe = minhaEquipe.length > 0 ? resumo(minhaEquipe, semana) : null;
  const pctEquipe =
    resumoEquipe && resumoEquipe.ativos > 0
      ? Math.round((resumoEquipe.metas / resumoEquipe.ativos) * 100)
      : 0;

  const historico = useQuery({
    queryKey: ["historico-membro", acesso.member_id],
    queryFn: () => buscarHistoricoMembro(acesso.member_id!),
    enabled: Boolean(acesso.member_id),
  });

  const cargoExibido = meuRegistro?.cargo ?? rotuloPapel(acesso.role, acesso.admin);
  const nomeExibido = meuRegistro?.nome ?? props.email;

  return (
    <div className="space-y-6">
      {/* Cabeçalho de identificação do integrante + seletor de semana */}
      <section className="rounded-xl border border-gold/25 bg-card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="font-mono text-[0.7rem] uppercase tracking-[0.28em] text-gold">
              Berlin · Painel Individual
            </p>
            <h2 className="mt-1 truncate font-display text-4xl font-bold uppercase leading-none sm:text-5xl">
              {nomeExibido}
            </h2>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 rounded-full border border-primary/50 bg-primary/15 px-2.5 py-0.5 font-medium uppercase tracking-wider text-foreground">
                <Shield className="size-3 text-gold" />
                {cargoExibido}
              </span>
              {meuRegistro?.setor && (
                <span className="rounded-full border border-gold/30 bg-gold/10 px-2.5 py-0.5 text-gold">
                  Setor: {meuRegistro.setor}
                </span>
              )}
              <span className="inline-flex items-center gap-1 text-muted-foreground">
                <CalendarClock className="size-3.5" />
                {rotuloSemana(semana)}
              </span>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              {DESCRICAO_CARGO[acesso.role ?? (acesso.admin ? "admin" : "")] ??
                "Consulte seus resultados e o status da semana."}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="icon"
              aria-label="Semana anterior"
              onClick={props.onAnterior}
            >
              <ChevronLeft className="size-4" />
            </Button>
            {semana !== semanaAtual && (
              <Button variant="ghost" size="sm" onClick={() => props.onSemana(semanaAtual)}>
                Hoje
              </Button>
            )}
            <Button
              variant="outline"
              size="icon"
              aria-label="Próxima semana"
              onClick={props.onProxima}
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      </section>

      {/* Painel individual do integrante vinculado */}
      {meuRegistro ? (
        <section
          aria-label="Meus resultados da semana"
          className="rounded-xl border bg-card p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-2xl font-bold uppercase tracking-wide">
                Minha produção da semana
              </h3>
              <p className="text-xs text-muted-foreground">
                Dados reais atualizados automaticamente pelo Caderno de Produção.
              </p>
            </div>
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold",
                COR_SITUACAO[meuRegistro.situacao],
              )}
            >
              {meuRegistro.situacao === "Meta cumprida" ? (
                <CheckCircle2 className="size-3.5" />
              ) : meuRegistro.situacao === "Pendente" ? (
                <Clock className="size-3.5" />
              ) : (
                <CircleAlert className="size-3.5" />
              )}
              {meuRegistro.situacao === "Meta cumprida"
                ? "META CUMPRIDA"
                : meuRegistro.situacao}
            </span>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <MetricCard
              rotulo={meuRegistro.cargo === "Laranja" ? "GP conquistados (principal)" : "GP conquistados"}
              valor={formatar(meuRegistro.gp)}
              destaque={meuRegistro.cargo === "Laranja"}
            />
            <MetricCard rotulo="Bucks produzidos" valor={formatarBucks(meuRegistro.bucks)} />
            <MetricCard rotulo="Entregas de negócios" valor={formatar(meuRegistro.entregas)} />
            <MetricCard rotulo="Serviços realizados" valor={formatar(meuRegistro.servicos)} />
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed border-gold/30 bg-background/50 p-3.5 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-2">
              <Info className="size-4 shrink-0 text-gold" />
              As metas numéricas individuais, atividades por cargo e barras de porcentagem configuráveis dependem da atualização do banco no Lovable.
            </span>
            <Button variant="outline" size="sm" onClick={() => props.onIrAba("caderno")}>
              <BookOpen className="size-3.5" /> Abrir Caderno
            </Button>
          </div>
        </section>
      ) : (
        <section className="rounded-xl border border-gold/30 bg-card p-5">
          <p className="font-medium text-foreground">Conta sem vínculo a um integrante</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {acesso.admin
              ? "Sua conta tem acesso administrativo completo. Vincule-a a um integrante na aba Administração se quiser acompanhar sua própria produção individual."
              : "Peça a Bigode ou Raul para confirmar seu vínculo na aba Administração."}
          </p>
          {acesso.admin && (
            <Button variant="outline" size="sm" className="mt-3" onClick={() => props.onIrAba("admin")}>
              Ir para Administração <ArrowRight className="size-3.5" />
            </Button>
          )}
        </section>
      )}

      {/* Painel de equipe do Gerente */}
      {resumoEquipe && (
        <section className="rounded-xl border bg-card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="flex items-center gap-2 font-display text-2xl font-bold uppercase tracking-wide">
                <Users className="size-5 text-gold" /> Minha equipe responsável
              </h3>
              <p className="text-xs text-muted-foreground">
                Integrantes atribuídos à sua responsabilidade no Caderno de Produção.
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={() => props.onIrAba("caderno")}>
              Gerenciar no Caderno <ArrowRight className="size-3.5" />
            </Button>
          </div>
          <div className="mt-4">
            <div className="mb-1.5 flex items-baseline justify-between text-sm">
              <span className="text-muted-foreground">Metas cumpridas na equipe</span>
              <span className="font-mono font-semibold text-foreground">
                {resumoEquipe.metas}/{resumoEquipe.ativos} ({pctEquipe}%)
              </span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-muted">
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-500 ease-out",
                  pctEquipe >= 100 ? "bg-success" : pctEquipe >= 50 ? "bg-gold" : "bg-primary",
                )}
                style={{ width: `${Math.min(100, pctEquipe)}%` }}
              />
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <MetricCard rotulo="Sob sua gestão" valor={formatar(resumoEquipe.total)} />
            <MetricCard rotulo="Bucks da equipe" valor={formatarBucks(resumoEquipe.bucks)} />
            <MetricCard rotulo="GP da equipe" valor={formatar(resumoEquipe.gp)} />
          </div>
        </section>
      )}

      {/* Visão geral da organização */}
      <section className="rounded-xl border bg-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-2xl font-bold uppercase tracking-wide">
              Panorama da Berlin na semana
            </h3>
            <p className="text-xs text-muted-foreground">
              {carregando ? "Atualizando dados…" : `${numeros.ativos} integrantes ativos registrados.`}
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => props.onIrAba("caderno")}>
            Ver ranking e tabela <ArrowRight className="size-3.5" />
          </Button>
        </div>

        <div className="mt-4">
          <div className="mb-1.5 flex items-baseline justify-between text-sm">
            <span className="text-muted-foreground">Metas cumpridas (geral)</span>
            <span className="font-mono font-semibold text-foreground">
              {numeros.metas}/{numeros.ativos} ({pctGeral}%)
            </span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-muted">
            <div
              className={cn(
                "h-full rounded-full transition-all duration-500 ease-out",
                pctGeral >= 100 ? "bg-success" : pctGeral >= 50 ? "bg-gold" : "bg-primary",
              )}
              style={{ width: `${Math.min(100, pctGeral)}%` }}
            />
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <MetricCard rotulo="Integrantes" valor={formatar(numeros.total)} />
          <MetricCard rotulo="Novos na semana" valor={formatar(numeros.novos)} />
          <MetricCard rotulo="Bucks totais" valor={formatarBucks(numeros.bucks)} destaque />
          <MetricCard rotulo="GP totais" valor={formatar(numeros.gp)} />
        </div>
      </section>

      {/* Histórico recente do integrante */}
      {acesso.member_id && (
        <section className="rounded-xl border bg-card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-2xl font-bold uppercase tracking-wide">
              Minhas últimas semanas
            </h3>
            <Button variant="ghost" size="sm" onClick={() => props.onIrAba("perfil")}>
              Ver histórico completo <ArrowRight className="size-3.5" />
            </Button>
          </div>
          {historico.isPending ? (
            <p className="mt-3 text-sm text-muted-foreground">Carregando histórico…</p>
          ) : historico.isError ? (
            <p className="mt-3 text-sm text-destructive">
              Não foi possível carregar seu histórico semanal.
            </p>
          ) : (historico.data ?? []).length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">
              Nenhum registro semanal anterior encontrado.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto rounded-lg border">
              <table className="w-full text-sm">
                <thead className="border-b bg-muted/40 text-left text-xs uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2 font-medium">Semana</th>
                    <th className="px-3 py-2 text-right font-medium">Bucks</th>
                    <th className="px-3 py-2 text-right font-medium">GP</th>
                    <th className="px-3 py-2 text-right font-medium">Entregas</th>
                    <th className="px-3 py-2 text-right font-medium">Serviços</th>
                    <th className="px-3 py-2 font-medium">Situação</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {(historico.data ?? []).slice(0, 6).map((h) => (
                    <tr key={h.semana}>
                      <td className="whitespace-nowrap px-3 py-2 font-mono text-xs">
                        {rotuloSemana(h.semana)}
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">
                        {formatarBucks(h.bucks)}
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">{formatar(h.gp)}</td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">
                        {formatar(h.entregas)}
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">
                        {formatar(h.servicos)}
                      </td>
                      <td className="px-3 py-2">
                        <span
                          className={cn(
                            "inline-flex rounded-full border px-2 py-0.5 text-xs font-medium",
                            COR_SITUACAO[h.situacao],
                          )}
                        >
                          {h.situacao}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

function MetricCard({
  rotulo,
  valor,
  destaque,
}: {
  rotulo: string;
  valor: string;
  destaque?: boolean;
}) {
  return (
    <div className="min-w-0 rounded-lg border bg-background/60 p-3.5">
      <p className="truncate text-[0.65rem] uppercase tracking-[0.16em] text-muted-foreground">
        {rotulo}
      </p>
      <p
        className={cn(
          "mt-1 truncate font-display text-2xl font-bold leading-tight sm:text-3xl",
          destaque && "text-gold",
        )}
      >
        {valor}
      </p>
    </div>
  );
}
