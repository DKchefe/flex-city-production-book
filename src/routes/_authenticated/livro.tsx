
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  Award,
  BookOpen,
  CalendarDays,
  ClipboardList,
  Link2,
  Home,
  LogOut,
  Menu,
  MessageCircle,
  MessageSquare,
  Radio,
  Search,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { AvatarPerfil } from "@/components/berlin/Avatar";
import { AdminTab } from "@/components/berlin/AdminTab";
import { ChatTab } from "@/components/berlin/ChatTab";
import { ConsultaTab } from "@/components/berlin/ConsultaTab";
import { DiscordTab } from "@/components/berlin/DiscordTab";
import { EventosTab } from "@/components/berlin/EventosTab";
import { ForumTab } from "@/components/berlin/ForumTab";
import { InicioTab } from "@/components/berlin/InicioTab";
import { MetaGpLaranja } from "@/components/berlin/MetaGpLaranja";
import { PerfilTab } from "@/components/berlin/PerfilTab";
import { PromocaoTab } from "@/components/berlin/PromocaoTab";
import { Livro } from "@/components/livro/Livro";
import { SolicitarVinculo } from "@/components/livro/SolicitarVinculo";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { rotuloPapel, type AcessoLivro } from "@/lib/acesso";
import {
  ABAS_BERLIN,
  hojeISO,
  moverSemana,
  normalizarAba,
  normalizarSemana,
  semanaDe,
  type AbaBerlin,
} from "@/lib/livro";
import {
  buscarResponsaveis,
  buscarSemana,
  mudarSituacao,
  removerMembro,
  salvarMembro,
} from "@/lib/livro-dados";
import { useMeuPerfil } from "@/lib/perfil";
import { buscarAcesso } from "@/lib/vinculos-dados";
import { cn } from "@/lib/utils";

const TITULO = "Berlin — Central de Gerenciamento | Flex City";
const DESCRICAO =
  "Central oficial da organização Berlin no Flex City: painel individual, Caderno de Produção, eventos, fórum, chat, auto-promoção, consulta e auditoria.";

interface SearchLivro {
  semana?: string;
  tab?: AbaBerlin;
}

export const Route = createFileRoute("/_authenticated/livro")({
  validateSearch: (search: Record<string, unknown>): SearchLivro => {
    const brutoSemana = search["semana"];
    const semana = normalizarSemana(
      typeof brutoSemana === "string" ? brutoSemana : undefined
    );
    const brutoTab = search["tab"];
    const tab =
      typeof brutoTab === "string" &&
      (ABAS_BERLIN as readonly string[]).includes(brutoTab)
        ? (brutoTab as AbaBerlin)
        : undefined;

    return {
      ...(semana ? { semana } : {}),
      ...(tab ? { tab } : {}),
    };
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
  const acesso = useQuery({
    queryKey: ["acesso", user.id],
    queryFn: buscarAcesso,
  });
  const sair = useSair();

  if (acesso.isPending) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        Carregando Central Berlin…
      </div>
    );
  }

  if (acesso.isError) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-sm flex-col justify-center px-4 py-10">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-gold">
          Berlin · Flex City
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold uppercase">
          Não foi possível verificar seu acesso
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Tente recarregar ou verifique sua conexão com o servidor.
        </p>
        <div className="mt-6 flex gap-2">
          <Button onClick={() => void acesso.refetch()}>
            Tentar de novo
          </Button>
          <Button variant="ghost" onClick={sair}>
            Sair
          </Button>
        </div>
      </main>
    );
  }

  if (!acesso.data.can_view) {
    return (
      <SolicitarVinculo
        email={user.email}
        onRever={() => void acesso.refetch()}
        onSair={sair}
      />
    );
  }

  return (
    <CentralBerlin
      acesso={acesso.data}
      email={user.email}
      onSair={sair}
    />
  );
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

function CentralBerlin(props: {
  acesso: AcessoLivro;
  email: string;
  onSair: () => void;
}) {
  const { acesso, email } = props;
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();

  const [semanaAtual] = useState(() => semanaDe(new Date()));
  const semana = search.semana ?? semanaAtual;
  const abaAtiva = normalizarAba(search.tab, acesso.admin);
  const [menuAberto, setMenuAberto] = useState(false);

  const perfil = useMeuPerfil(acesso.user_id);

  // Verifica se o usuário pode acessar o painel de recrutamento.
  const permissaoRecrutamento = useQuery({
    queryKey: ["permissao-recrutamento", acesso.user_id],
    queryFn: async () => {
      const rpc = supabase.rpc.bind(supabase) as unknown as (
        name: string,
        args?: Record<string, string>
      ) => Promise<{
        data: unknown;
        error: { message: string } | null;
      }>;

      const { data, error } = await rpc("can_manage_recruitment", {
        _user_id: acesso.user_id,
      });

      if (error) throw new Error(error.message);

      return data === true;
    },
    enabled: !acesso.admin,
  });

  const livro = useQuery({
    queryKey: ["livro", semana],
    queryFn: () => buscarSemana(semana),
    refetchInterval: 30_000,
    placeholderData: keepPreviousData,
  });

  const meuRegistro = livro.data?.find(
    (m) => m.id === acesso.member_id
  );

  const responsaveis = useQuery({
    queryKey: ["responsaveis"],
    queryFn: buscarResponsaveis,
    enabled: acesso.admin,
  });

  const atualizarDados = () => {
    void queryClient.invalidateQueries({ queryKey: ["livro"] });
    void queryClient.invalidateQueries({
      queryKey: ["historico-membro"],
    });
    void queryClient.invalidateQueries({
      queryKey: ["metas-semana"],
    });
    void queryClient.invalidateQueries({
      queryKey: ["auditoria-admin"],
    });
  };

  const salvar = useMutation({
    mutationFn: salvarMembro,
    onSettled: atualizarDados,
  });

  const situacao = useMutation({
    mutationFn: mudarSituacao,
    onError: (err) =>
      toast.error(
        err instanceof Error
          ? err.message
          : "Não foi possível mudar a situação."
      ),
    onSettled: atualizarDados,
  });

  const remover = useMutation({
    mutationFn: removerMembro,
    onSuccess: () => toast.success("Integrante removido"),
    onError: (err) =>
      toast.error(
        err instanceof Error
          ? err.message
          : "Não foi possível remover o integrante."
      ),
    onSettled: atualizarDados,
  });

  const atualizarSearch = (proximo: {
    semana?: string;
    tab?: AbaBerlin;
  }) => {
    const semFinal = proximo.semana ?? semana;
    const abaFinal = proximo.tab ?? abaAtiva;

    void navigate({
      to: ".",
      search: {
        ...(semFinal === semanaAtual ? {} : { semana: semFinal }),
        ...(abaFinal === "inicio" ? {} : { tab: abaFinal }),
      },
    });
  };

  const irSemana = (s: string) => atualizarSearch({ semana: s });
  const irAba = (tab: AbaBerlin) => atualizarSearch({ tab });

  const abas: {
    id: AbaBerlin;
    rotulo: string;
    icone: typeof Home;
  }[] = [
    { id: "inicio", rotulo: "Início", icone: Home },
    { id: "caderno", rotulo: "Caderno", icone: BookOpen },
    { id: "eventos", rotulo: "Eventos", icone: CalendarDays },
    { id: "forum", rotulo: "Fórum", icone: MessageSquare },
    { id: "chat", rotulo: "Chat", icone: MessageCircle },
    { id: "discord", rotulo: "Discord", icone: Link2 },
    { id: "promocao", rotulo: "Auto-Promoção", icone: Award },
    { id: "consulta", rotulo: "Consulta", icone: Search },
    { id: "perfil", rotulo: "Perfil", icone: User },
    ...(acesso.admin
      ? [{ id: "admin" as const, rotulo: "Admin", icone: ShieldCheck }]
      : []),
  ];

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-border/80 bg-background/95 backdrop-blur">
        <div className="flex w-full items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <Button
              variant="outline"
              size="icon"
              aria-label={menuAberto ? "Fechar menu" : "Abrir menu"}
              aria-expanded={menuAberto}
              aria-controls="menu-lateral"
              onClick={() => setMenuAberto((aberto) => !aberto)}
            >
              {menuAberto ? (
                <X className="size-4" />
              ) : (
                <Menu className="size-4" />
              )}
            </Button>

            <div className="flex size-9 shrink-0 items-center justify-center rounded-md border border-gold/40 bg-primary font-display text-xl font-bold leading-none text-gold">
              B
            </div>

            <div className="min-w-0">
              <p className="truncate font-display text-xl font-bold uppercase leading-none tracking-wide">
                Berlin <span className="text-gold">Central</span>
              </p>
              <p className="truncate font-mono text-[0.65rem] uppercase tracking-[0.2em] text-muted-foreground">
                Flex City · {rotuloPapel(acesso.role, acesso.admin)}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              aria-label="Abrir meu perfil"
              onClick={() => irAba("perfil")}
            >
              <AvatarPerfil
                src={perfil.data?.avatar}
                className="size-9"
              />
            </button>

            <Button
              variant="outline"
              size="icon"
              aria-label={`Sair (${email})`}
              title={`Sair (${email})`}
              onClick={props.onSair}
            >
              <LogOut className="size-4" />
            </Button>
          </div>
        </div>
      </header>

      <div className="flex items-start">
        {menuAberto && (
          <aside
            id="menu-lateral"
            className="fixed bottom-0 left-0 top-[4.25rem] z-20 w-60 shrink-0 overflow-y-auto border-r border-border bg-card shadow-lg md:sticky md:h-[calc(100vh-4.25rem)] md:shadow-none"
          >
            <nav
              aria-label="Navegação principal"
              className="flex flex-col gap-1 p-3"
            >
              {abas.map((aba) => {
                const Icone = aba.icone;
                const ativa = abaAtiva === aba.id;

                return (
                  <button
                    key={aba.id}
                    type="button"
                    onClick={() => {
                      irAba(aba.id);
                      setMenuAberto(false);
                    }}
                    aria-current={ativa ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                      ativa
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    <Icone className="size-4" />
                    {aba.rotulo}
                  </button>
                );
              })}

              <a
                href="/radio"
                className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <Radio className="size-4" />
                Ouvir a rádio
              </a>

              {acesso.admin && (
                <button
                  type="button"
                  onClick={() => {
                    void navigate({ to: "/berlin-fm" });
                    setMenuAberto(false);
                  }}
                  className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <Radio className="size-4" />
                  Berlin FM
                </button>
              )}

              {(acesso.admin ||
                permissaoRecrutamento.data === true) && (
                <button
                  type="button"
                  onClick={() => {
                    void navigate({
                      to: "/recrutamento-painel",
                    });
                    setMenuAberto(false);
                  }}
                  className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <ClipboardList className="size-4" />
                  Recrutamento
                </button>
              )}
            </nav>
          </aside>
        )}

        <main className="mx-auto w-full min-w-0 max-w-6xl flex-1 px-4 pb-16 pt-6 sm:px-6">
          {meuRegistro?.cargo === "Laranja" &&
            !livro.isPlaceholderData && (
              <MetaGpLaranja
                registro={meuRegistro}
                semana={semana}
              />
            )}

          {abaAtiva === "inicio" && (
            <InicioTab
              acesso={acesso}
              email={email}
              semana={semana}
              semanaAtual={semanaAtual}
              membros={livro.data ?? []}
              carregando={livro.isPending || livro.isFetching}
              onSemana={irSemana}
              onAnterior={() =>
                irSemana(moverSemana(semana, -1))
              }
              onProxima={() =>
                irSemana(moverSemana(semana, 1))
              }
              onIrAba={irAba}
            />
          )}

          {abaAtiva === "caderno" && (
            <Livro
              semana={semana}
              semanaAtual={semanaAtual}
              membros={livro.data ?? []}
              acesso={acesso}
              responsaveis={responsaveis.data ?? []}
              aviso={
                livro.isError ? (
                  <p role="alert" className="text-sm text-destructive">
                    Não foi possível carregar o caderno. Recarregue a página.
                  </p>
                ) : livro.isPending ? (
                  <p className="text-sm text-muted-foreground">
                    Carregando o caderno…
                  </p>
                ) : null
              }
              onSemana={irSemana}
              onAnterior={() =>
                irSemana(moverSemana(semana, -1))
              }
              onProxima={() =>
                irSemana(moverSemana(semana, 1))
              }
              onSalvar={async (id, valores) => {
                const hoje = hojeISO();

                await salvar.mutateAsync({
                  id,
                  semana,
                  valores,
                  incluirMetadados: acesso.admin,
                  entrada:
                    semana === semanaAtual || semana > hoje
                      ? hoje
                      : semana,
                });

                toast.success(
                  id ? "Registro atualizado" : "Integrante adicionado"
                );
              }}
              onSituacao={(id, nova) =>
                situacao.mutate({
                  id,
                  semana,
                  situacao: nova,
                })
              }
              onRemover={(id) => remover.mutate(id)}
            />
          )}

          {abaAtiva === "eventos" && (
            <EventosTab acesso={acesso} />
          )}

          {abaAtiva === "forum" && (
            <ForumTab acesso={acesso} />
          )}

          {abaAtiva === "chat" && (
            <ChatTab
              acesso={acesso}
              contatos={responsaveis.data ?? []}
            />
          )}

          {abaAtiva === "discord" && <DiscordTab />}

          {abaAtiva === "promocao" && (
            <PromocaoTab
              acesso={acesso}
              membros={livro.data ?? []}
            />
          )}

          {abaAtiva === "consulta" && (
            <ConsultaTab
              acesso={acesso}
              membros={livro.data ?? []}
            />
          )}

          {abaAtiva === "perfil" && (
            <PerfilTab acesso={acesso} email={email} />
          )}

          {abaAtiva === "admin" && acesso.admin && (
            <AdminTab
              userIdAtual={acesso.user_id}
              semana={semana}
              membros={livro.data ?? []}
            />
          )}
        </main>
      </div>
    </div>
  );
}

