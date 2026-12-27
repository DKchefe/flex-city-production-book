import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, Radio, RefreshCw, ShieldAlert, UserRound, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { listarDjsBerlinFm, atualizarStatusDjBerlinFm } from "@/lib/berlin-fm-admin";

export const Route = createFileRoute("/_authenticated/berlin-fm")({
  ssr: false,
  component: GerenciarDjsBerlinFm,
});

type Dj = Awaited<ReturnType<typeof listarDjsBerlinFm>>[number];

function GerenciarDjsBerlinFm() {
  const queryClient = useQueryClient();
  const permissao = useQuery({
    queryKey: ["berlin-fm-djs-admin"],
    queryFn: listarDjsBerlinFm,
    refetchInterval: 15_000,
  });

  const atualizar = useMutation({
    mutationFn: atualizarStatusDjBerlinFm,
    onSuccess: ({ auditado }) => {
      if (auditado) toast.success("Permissão do DJ atualizada.");
      else toast.warning("Permissão atualizada, mas o histórico não foi registrado.");
      void queryClient.invalidateQueries({ queryKey: ["berlin-fm-djs-admin"] });
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Não foi possível atualizar o DJ."),
  });

  const djs = permissao.data ?? [];
  const autorizados = djs.filter((dj) => dj.status === "authorized");
  const suspensos = djs.filter((dj) => dj.status === "suspended" && dj.authorized_at);

  if (permissao.isPending) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-12 text-sm text-muted-foreground">
        Verificando acesso e carregando DJs…
      </main>
    );
  }

  if (permissao.isError && !permissao.data) {
    const mensagem = permissao.error.message;
    const negado = /restrito|permissão administrativa/i.test(mensagem);
    return (
      <main className="mx-auto max-w-xl space-y-4 px-4 py-16">
        <ShieldAlert className="size-10 text-destructive" />
        <h1 className="font-display text-2xl font-bold uppercase">
          {negado ? "Acesso não autorizado" : "Falha ao carregar Berlin FM"}
        </h1>
        <p className="text-sm text-muted-foreground">
          {negado ? "Somente admin, bigode e raul podem gerenciar DJs." : mensagem}
        </p>
        <Button variant="outline" onClick={() => void permissao.refetch()}>
          Tentar novamente
        </Button>
      </main>
    );
  }

  function CartaoDj({ dj }: { dj: Dj }) {
    const statusLabel =
      dj.status === "authorized"
        ? "Autorizado"
        : dj.status === "suspended"
          ? dj.authorized_at
            ? "Suspenso"
            : "Aguardando autorização"
          : dj.status === "removed"
            ? "Removido"
            : "Aguardando autorização";
    return (
      <article className="flex flex-col gap-4 rounded-xl border bg-card p-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1">
          <p className="font-semibold">{dj.member?.name ?? dj.discord_username}</p>
          <p className="text-sm text-muted-foreground">
            {dj.discord_username} · Discord ID: {dj.discord_user_id}
          </p>
          <p className="text-xs text-muted-foreground">
            {dj.member?.rank ?? "Cargo não informado"} · {statusLabel}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {dj.status !== "authorized" && (
            <Button
              size="sm"
              disabled={atualizar.isPending}
              onClick={() => atualizar.mutate({ data: { djId: dj.id, status: "authorized" } })}
            >
              <Check className="mr-1 size-4" /> Autorizar
            </Button>
          )}
          {dj.status !== "suspended" && dj.status !== "removed" && (
            <Button
              size="sm"
              variant="outline"
              disabled={atualizar.isPending}
              onClick={() => atualizar.mutate({ data: { djId: dj.id, status: "suspended" } })}
            >
              <X className="mr-1 size-4" /> Suspender
            </Button>
          )}
          {dj.status !== "removed" && (
            <Button
              size="sm"
              variant="destructive"
              disabled={atualizar.isPending}
              onClick={() => {
                if (window.confirm(`Remover a autorização de ${dj.discord_username}?`)) {
                  atualizar.mutate({ data: { djId: dj.id, status: "removed" } });
                }
              }}
            >
              Remover
            </Button>
          )}
        </div>
        {dj.historico.length > 0 && (
          <details className="w-full text-xs text-muted-foreground">
            <summary className="cursor-pointer">Histórico ({dj.historico.length})</summary>
            <ul className="mt-2 space-y-1">
              {dj.historico.map((item) => (
                <li key={item.id}>
                  {new Date(item.quando).toLocaleString("pt-BR")} · {item.acao} · {item.autor}
                </li>
              ))}
            </ul>
          </details>
        )}
      </article>
    );
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl space-y-7 px-4 py-8">
      <header className="space-y-2">
        <Button asChild variant="outline" size="sm">
          <Link to="/livro">Voltar ao site</Link>
        </Button>
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-gold">Berlin · Flex City</p>
        <h1 className="flex items-center gap-3 font-display text-3xl font-bold uppercase sm:text-4xl">
          <Radio className="size-8 text-gold" /> Berlin FM
        </h1>
        <p className="text-sm text-muted-foreground">
          Gerenciamento de DJs vinculados, autorizações e suspensões.
        </p>
      </header>

      {permissao.isError && (
        <p role="alert" className="text-sm text-destructive">
          Falha ao atualizar a lista. Os dados abaixo podem estar desatualizados.
        </p>
      )}

      <section className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs text-muted-foreground">DJs vinculados</p>
          <p className="mt-1 font-display text-3xl font-bold">{djs.length}</p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs text-muted-foreground">Autorizados</p>
          <p className="mt-1 font-display text-3xl font-bold">{autorizados.length}</p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs text-muted-foreground">Suspensos</p>
          <p className="mt-1 font-display text-3xl font-bold">{suspensos.length}</p>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold uppercase">Contas vinculadas</h2>
          <Button variant="outline" size="sm" onClick={() => void permissao.refetch()}>
            <RefreshCw className="mr-2 size-4" /> Atualizar
          </Button>
        </div>
        {djs.length === 0 ? (
          <div className="rounded-xl border border-dashed p-8 text-center">
            <UserRound className="mx-auto size-8 text-muted-foreground" />
            <p className="mt-3 font-medium">Nenhuma conta vinculada encontrada.</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Quando alguém concluir /vincular no Discord, aparecerá aqui.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {djs.map((dj) => (
              <CartaoDj key={dj.id} dj={dj} />
            ))}
          </div>
        )}
      </section>
      <p className="text-xs text-muted-foreground">
        A autorização não é automática: somente admin, bigode e raul podem liberar DJs para
        transmitir.
      </p>
    </main>
  );
}
