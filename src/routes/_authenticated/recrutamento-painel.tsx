
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Check, ClipboardList, ShieldAlert, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

type Inscricao = {
  id: string;
  nickname: string;
  game_id: string;
  previous_member: boolean;
  status: string;
  created_at: string;
};

type StatusInscricao = "Aprovado" | "Recusado";

const rpc = supabase.rpc.bind(supabase) as unknown as (
  name: string,
  args?: Record<string, string>
) => Promise<{ data: unknown; error: { message: string } | null }>;

async function verificarPermissao(userId: string): Promise<boolean> {
  const { data, error } = await rpc("can_manage_recruitment", {
    _user_id: userId,
  });

  if (error) throw new Error(error.message);

  return data === true;
}

async function buscarInscricoes(): Promise<Inscricao[]> {
  const { data, error } = await supabase
    .from("recruitment_applications")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  return (data ?? []) as Inscricao[];
}

async function atualizarStatus(input: {
  id: string;
  status: StatusInscricao;
}) {
  const { error } = await supabase
    .from("recruitment_applications")
    .update({ status: input.status })
    .eq("id", input.id);

  if (error) throw new Error(error.message);
}

export const Route = createFileRoute(
  "/_authenticated/recrutamento-painel"
)({
  ssr: false,
  component: PainelRecrutamento,
});

function PainelRecrutamento() {
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const permissao = useQuery({
    queryKey: ["permissao-recrutamento", user.id],
    queryFn: () => verificarPermissao(user.id),
  });

  const inscricoes = useQuery({
    queryKey: ["inscricoes-recrutamento"],
    queryFn: buscarInscricoes,
    enabled: permissao.data === true,
  });

  const revisar = useMutation({
    mutationFn: atualizarStatus,
    onSuccess: (_data, variables) => {
      toast.success(
        variables.status === "Aprovado"
          ? "Inscrição aprovada."
          : "Inscrição recusada."
      );
      void queryClient.invalidateQueries({
        queryKey: ["inscricoes-recrutamento"],
      });
    },
    onError: (error) => {
      toast.error(
        error instanceof Error
          ? error.message
          : "Não foi possível atualizar a inscrição."
      );
    },
  });

  if (permissao.isPending) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-sm text-muted-foreground">
          Verificando autorização...
        </p>
      </main>
    );
  }

  if (permissao.isError) {
    return (
      <main className="mx-auto max-w-xl space-y-4 px-4 py-16">
        <h1 className="font-display text-2xl font-bold">
          Não foi possível verificar seu acesso
        </h1>
        <p className="text-sm text-muted-foreground">
          {permissao.error.message}
        </p>
        <Button onClick={() => void permissao.refetch()}>
          Tentar novamente
        </Button>
      </main>
    );
  }

  if (!permissao.data) {
    return (
      <main className="mx-auto max-w-xl space-y-4 px-4 py-16">
        <ShieldAlert className="size-10 text-destructive" />
        <h1 className="font-display text-2xl font-bold">
          Acesso não autorizado
        </h1>
        <p className="text-sm text-muted-foreground">
          Sua conta não possui permissão para visualizar ou analisar
          inscrições de recrutamento.
        </p>
        <Button variant="outline" onClick={() => void navigate({ to: "/livro" })}>
          Voltar à Central Berlin
        </Button>
      </main>
    );
  }

  const lista = inscricoes.data ?? [];
  const pendentes = lista.filter((item) => item.status === "Pendente");

  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl space-y-6 px-4 py-8">
      <header className="space-y-2">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-gold">
          Berlin · Flex City
        </p>
        <h1 className="flex items-center gap-3 font-display text-3xl font-bold uppercase sm:text-4xl">
          <ClipboardList className="size-8 text-gold" />
          Painel de recrutamento
        </h1>
        <p className="text-sm text-muted-foreground">
          Consulte as inscrições recebidas e registre a decisão da equipe
          responsável pelo recrutamento.
        </p>
      </header>

      <section className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs text-muted-foreground">Total de inscrições</p>
          <p className="mt-1 font-display text-3xl font-bold">{lista.length}</p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs text-muted-foreground">Pendentes</p>
          <p className="mt-1 font-display text-3xl font-bold text-gold">
            {pendentes.length}
          </p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs text-muted-foreground">Analisadas</p>
          <p className="mt-1 font-display text-3xl font-bold">
            {lista.filter((item) => item.status !== "Pendente").length}
          </p>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold uppercase">
          Inscrições recebidas
        </h2>

        {inscricoes.isPending ? (
          <p className="text-sm text-muted-foreground">
            Carregando inscrições...
          </p>
        ) : inscricoes.isError ? (
          <p className="text-sm text-destructive">
            Não foi possível carregar as inscrições: {inscricoes.error.message}
          </p>
        ) : lista.length === 0 ? (
          <div className="rounded-xl border bg-card p-8 text-center">
            <p className="text-sm text-muted-foreground">
              Nenhuma inscrição recebida até o momento.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {lista.map((item) => (
              <article
                key={item.id}
                className="space-y-4 rounded-xl border bg-card p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold text-gold">
                      {item.nickname}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      ID do jogo: {item.game_id}
                    </p>
                  </div>
                  <span className="rounded-full border px-3 py-1 text-xs">
                    {item.status}
                  </span>
                </div>

                <div className="grid gap-2 text-sm sm:grid-cols-2">
                  <p>
                    Já participou da Berlin?{" "}
                    <strong>{item.previous_member ? "Sim" : "Não"}</strong>
                  </p>
                  <p className="text-muted-foreground">
                    Enviada em:{" "}
                    {format(new Date(item.created_at), "dd/MM/yyyy 'às' HH:mm", {
                      locale: ptBR,
                    })}
                  </p>
                </div>

                {item.status === "Pendente" && (
                  <div className="flex flex-wrap gap-2 border-t pt-3">
                    <Button
                      size="sm"
                      disabled={revisar.isPending}
                      onClick={() =>
                        revisar.mutate({ id: item.id, status: "Aprovado" })
                      }
                    >
                      <Check className="size-4" />
                      Aprovar
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={revisar.isPending}
                      onClick={() =>
                        revisar.mutate({ id: item.id, status: "Recusado" })
                      }
                    >
                      <X className="size-4" />
                      Recusar
                    </Button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      <footer className="border-t pt-4">
        <Button variant="outline" onClick={() => void navigate({ to: "/livro" })}>
          Voltar à Central Berlin
        </Button>
      </footer>
    </main>
  );
}
