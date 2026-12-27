import { useQuery } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Calendar, Mail, Shield } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { COR_SITUACAO } from "@/components/livro/Livro";
import { rotuloPapel, type AcessoLivro } from "@/lib/acesso";
import { formatar, formatarBucks, rotuloSemana } from "@/lib/livro";
import { buscarHistoricoMembro, buscarMembroVinculado } from "@/lib/livro-dados";
import { useMeuPerfil } from "@/lib/perfil";
import { cn } from "@/lib/utils";

import { AvatarPerfil } from "./Avatar";
import { EditarPerfil } from "./EditarPerfil";

interface Props {
  acesso: AcessoLivro;
  email: string;
}

export function PerfilTab({ acesso, email }: Props) {
  const perfil = useMeuPerfil(acesso.user_id, acesso.member_id);
  const membro = useQuery({
    queryKey: ["membro-vinculado", acesso.member_id],
    queryFn: () => buscarMembroVinculado(acesso.member_id!),
    enabled: Boolean(acesso.member_id),
  });

  const historico = useQuery({
    queryKey: ["historico-membro", acesso.member_id],
    queryFn: () => buscarHistoricoMembro(acesso.member_id!),
    enabled: Boolean(acesso.member_id),
  });

  const dadosGrafico = [...(historico.data ?? [])]
    .slice(0, 12)
    .reverse()
    .map((h) => ({
      semana: format(parseISO(h.semana), "dd/MM", { locale: ptBR }),
      gp: h.gp,
      bucks: h.bucks,
    }));

  const totais = (historico.data ?? []).reduce(
    (acc, h) => ({
      bucks: acc.bucks + h.bucks,
      gp: acc.gp + h.gp,
      entregas: acc.entregas + h.entregas,
      servicos: acc.servicos + h.servicos,
      metas: acc.metas + (h.situacao === "Meta cumprida" ? 1 : 0),
    }),
    { bucks: 0, gp: 0, entregas: 0, servicos: 0, metas: 0 },
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl font-bold uppercase tracking-wide sm:text-4xl">
          Meu <span className="text-gold">Perfil</span>
        </h2>
        <p className="text-sm text-muted-foreground">
          Identidade vinculada na organização Berlin e histórico acumulado de semanas.
        </p>
      </div>

      <section className="rounded-xl border bg-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-4">
          <AvatarPerfil src={perfil.data?.avatar} className="size-16" />
          <div className="min-w-0 flex-1">
            <h3 className="truncate font-display text-3xl font-bold uppercase leading-none">
              {perfil.data?.nome || membro.data?.nome || email}
            </h3>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Shield className="size-3.5 text-gold" />
                {membro.data?.cargo ?? rotuloPapel(acesso.role, acesso.admin)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Mail className="size-3.5" />
                {email}
              </span>
              {membro.data?.setor && (
                <span className="rounded-full border border-gold/30 bg-gold/10 px-2 py-0.5 text-gold">
                  Setor: {membro.data.setor}
                </span>
              )}
              {membro.data?.entrada && (
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="size-3.5" />
                  Desde {format(parseISO(membro.data.entrada), "dd/MM/yyyy")}
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

   {perfil.data && (
  <EditarPerfil
    inicial={perfil.data}
    memberId={acesso.member_id}
  />
)}

      {!acesso.member_id ? (
        <section className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
          Esta conta ainda não está vinculada a um integrante do Caderno de Produção.
        </section>
      ) : (
        <>
          <section className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            <ResumoItem rotulo="Semanas cumpridas" valor={formatar(totais.metas)} destaque />
            <ResumoItem rotulo="Bucks acumulados" valor={formatarBucks(totais.bucks)} />
            <ResumoItem rotulo="GP acumulados" valor={formatar(totais.gp)} />
            <ResumoItem rotulo="Entregas totais" valor={formatar(totais.entregas)} />
            <ResumoItem rotulo="Serviços totais" valor={formatar(totais.servicos)} />
          </section>

          {dadosGrafico.length > 0 && (
            <section className="rounded-xl border bg-card p-5 sm:p-6">
              <h3 className="font-display text-2xl font-bold uppercase tracking-wide">
                Evolução de GP (últimas semanas)
              </h3>
              <div className="mt-4 h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dadosGrafico}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                    <XAxis dataKey="semana" stroke="#a3a3a3" fontSize={12} />
                    <YAxis stroke="#a3a3a3" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "oklch(0.155 0.012 18)",
                        borderColor: "rgba(255,255,255,0.14)",
                        borderRadius: "8px",
                        fontSize: "12px",
                      }}
                    />
                    <Bar dataKey="gp" name="GP" fill="oklch(0.81 0.145 86)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          )}

          <section className="rounded-xl border bg-card p-5 sm:p-6">
            <h3 className="font-display text-2xl font-bold uppercase tracking-wide">
              Histórico semanal completo
            </h3>
            {historico.isPending ? (
              <p className="mt-3 text-sm text-muted-foreground">Carregando…</p>
            ) : historico.isError ? (
              <p className="mt-3 text-sm text-destructive">
                Não foi possível carregar o histórico semanal.
              </p>
            ) : (historico.data ?? []).length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">
                Ainda não há semanas registradas para o seu integrante.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto rounded-lg border">
                <table className="w-full text-sm">
                  <thead className="border-b bg-muted/40 text-left text-xs uppercase tracking-wider text-muted-foreground">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">Semana</th>
                      <th className="px-4 py-2.5 text-right font-medium">Bucks</th>
                      <th className="px-4 py-2 text-right font-medium">GP</th>
                      <th className="px-4 py-2.5 text-right font-medium">Entregas</th>
                      <th className="px-4 py-2.5 text-right font-medium">Serviços</th>
                      <th className="px-4 py-2.5 font-medium">Situação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {(historico.data ?? []).map((h) => (
                      <tr key={h.semana}>
                        <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs">
                          {rotuloSemana(h.semana)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                          {formatarBucks(h.bucks)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                          {formatar(h.gp)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                          {formatar(h.entregas)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                          {formatar(h.servicos)}
                        </td>
                        <td className="px-4 py-2.5">
                          <span
                            className={cn(
                              "inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium",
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
        </>
      )}
    </div>
  );
}

function ResumoItem({
  rotulo,
  valor,
  destaque,
}: {
  rotulo: string;
  valor: string;
  destaque?: boolean;
}) {
  return (
    <div className="min-w-0 rounded-lg border bg-card p-3.5">
      <p className="truncate text-[0.65rem] uppercase tracking-[0.16em] text-muted-foreground">
        {rotulo}
      </p>
      <p
        className={cn(
          "mt-1 truncate font-display text-2xl font-bold sm:text-3xl",
          destaque && "text-gold",
        )}
      >
        {valor}
      </p>
    </div>
  );
}
