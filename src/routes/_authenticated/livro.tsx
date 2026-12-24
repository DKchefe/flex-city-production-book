import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { LogOut, Users } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Gerentes } from "@/components/livro/Gerentes";
import { Livro } from "@/components/livro/Livro";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { hojeISO, moverSemana, normalizarSemana, semanaDe } from "@/lib/livro";
import {
  buscarPapel,
  buscarSemana,
  mudarSituacao,
  removerMembro,
  salvarMembro,
} from "@/lib/livro-dados";

const TITULO = "Livro de Produção — Flex City";
const DESCRICAO =
  "Controle semanal da organização: integrantes, bucks, GP, entregas, serviços, metas e ranking dos mais produtivos.";

export const Route = createFileRoute("/_authenticated/livro")({
  validateSearch: (search: Record<string, unknown>): { semana?: string } => {
    const bruto = search["semana"];
    const semana = normalizarSemana(typeof bruto === "string" ? bruto : undefined);
    return semana ? { semana } : {};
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
  component: Index,
});

function Index() {
  const { user } = Route.useRouteContext();
  const papel = useQuery({ queryKey: ["papel", user.id], queryFn: () => buscarPapel(user.id) });
  const sair = useSair();
  if (papel.isPending) return <div className="min-h-screen" />;
  if (!papel.data) {
    return <Aguardando email={user.email} onRever={() => void papel.refetch()} onSair={sair} />;
  }
  return <LivroSalvo admin={papel.data === "admin"} email={user.email} onSair={sair} />;
}

function useSair() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  };
}

function Aguardando(props: { email: string; onRever: () => void; onSair: () => void }) {
  const { email, onRever } = props;
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-sm flex-col justify-center px-4 py-10">
      <p className="font-mono text-xs uppercase tracking-[0.3em] text-gold">Aguardando liberação</p>
      <h1 className="mt-2 font-display text-4xl font-bold uppercase leading-none">
        Sua conta ainda não abre o livro
      </h1>
      <p className="mt-4 text-sm text-muted-foreground">
        Peça a um administrador da organização para liberar <strong className="text-foreground">{email}</strong>{" "}
        como gerente.
      </p>
      <div className="mt-6 flex gap-2">
        <Button onClick={onRever}>Verificar de novo</Button>
        <Button variant="ghost" onClick={props.onSair}>
          Sair
        </Button>
      </div>
    </main>
  );
}

function LivroSalvo(props: { admin: boolean; email: string; onSair: () => void }) {
  const { admin, email } = props;
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();
  const [semanaAtual] = useState(() => semanaDe(new Date()));
  const [gerentes, setGerentes] = useState(false);
  const semana = search.semana ?? semanaAtual;

  const livro = useQuery({
    queryKey: ["livro", semana],
    queryFn: () => buscarSemana(semana),
    placeholderData: keepPreviousData,
  });
  const atualizar = () => queryClient.invalidateQueries({ queryKey: ["livro"] });
  const salvar = useMutation({ mutationFn: salvarMembro, onSettled: atualizar });
  const situacao = useMutation({
    mutationFn: mudarSituacao,
    onError: () => toast.error("Não foi possível mudar a situação."),
    onSettled: atualizar,
  });
  const remover = useMutation({
    mutationFn: removerMembro,
    onSuccess: () => toast.success("Integrante removido"),
    onError: () => toast.error("Não foi possível remover o integrante."),
    onSettled: atualizar,
  });

  const irPara = (s: string) =>
    navigate({ to: ".", search: s === semanaAtual ? {} : { semana: s } });

  return (
    <>
      <Livro
        semana={semana}
        semanaAtual={semanaAtual}
        membros={livro.data ?? []}
        acoes={
          <div className="flex shrink-0 gap-1">
            {admin && (
              <Button variant="outline" size="icon" aria-label="Gerentes" onClick={() => setGerentes(true)}>
                <Users className="size-4" />
              </Button>
            )}
            <Button variant="outline" size="icon" aria-label={`Sair (${email})`} onClick={props.onSair}>
              <LogOut className="size-4" />
            </Button>
          </div>
        }
        aviso={
          livro.isError ? (
            <p role="alert" className="mt-4 text-sm text-destructive">
              Não foi possível carregar o livro. Recarregue a página.
            </p>
          ) : livro.isPending ? (
            <p className="mt-4 text-sm text-muted-foreground">Carregando o livro…</p>
          ) : null
        }
        onSemana={irPara}
        onAnterior={() => irPara(moverSemana(semana, -1))}
        onProxima={() => irPara(moverSemana(semana, 1))}
        onSalvar={async (id, valores) => {
          const hoje = hojeISO();
          await salvar.mutateAsync({
            id,
            semana,
            valores,
            entrada: semana === semanaAtual || semana > hoje ? hoje : semana,
          });
          toast.success(id ? "Integrante atualizado" : "Integrante adicionado");
        }}
        onSituacao={(id, nova) => situacao.mutate({ id, semana, situacao: nova })}
        onRemover={(id) => remover.mutate(id)}
      />
      {gerentes && <Gerentes onFechar={() => setGerentes(false)} />}
    </>
  );
}
