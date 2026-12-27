
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ShieldCheck, ShieldX } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

type GerenteRecrutamento = {
  user_id: string;
  email: string | null;
  authorized: boolean;
};

const rpc = supabase.rpc.bind(supabase) as unknown as (
  name: string,
  args?: Record<string, string | boolean>
) => Promise<{ data: unknown; error: { message: string } | null }>;

async function buscarGerentes(): Promise<GerenteRecrutamento[]> {
  const { data, error } = await rpc("get_recruitment_managers");

  if (error) throw new Error(error.message);

  return (data ?? []) as GerenteRecrutamento[];
}

async function alterarPermissao(input: {
  userId: string;
  enabled: boolean;
}) {
  const { error } = await rpc("set_recruitment_manager_access", {
    _user_id: input.userId,
    _enabled: input.enabled,
  });

  if (error) throw new Error(error.message);
}

export function GerenciadorPermissoesRecrutamento() {
  const queryClient = useQueryClient();

  const gerentes = useQuery({
    queryKey: ["gerentes-permissao-recrutamento"],
    queryFn: buscarGerentes,
  });

  const alterar = useMutation({
    mutationFn: alterarPermissao,
    onSuccess: (_data, variables) => {
      toast.success(
        variables.enabled
          ? "Gerente autorizado para recrutamento."
          : "Acesso ao recrutamento retirado."
      );

      void queryClient.invalidateQueries({
        queryKey: ["gerentes-permissao-recrutamento"],
      });
    },
    onError: (error) => {
      toast.error(
        error instanceof Error
          ? error.message
          : "Não foi possível alterar a permissão."
      );
    },
  });

  return (
    <section className="space-y-4 rounded-xl border bg-card p-5 sm:p-6">
      <div>
        <h3 className="flex items-center gap-2 font-display text-2xl font-bold uppercase tracking-wide">
          <ShieldCheck className="size-5 text-gold" />
          Permissões de recrutamento
        </h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Autorize gerentes específicos a visualizar e analisar as inscrições
          recebidas pelo recrutamento.
        </p>
      </div>

      {gerentes.isPending ? (
        <p className="text-sm text-muted-foreground">
          Carregando gerentes...
        </p>
      ) : gerentes.isError ? (
        <p className="text-sm text-destructive">
          Não foi possível carregar os gerentes: {gerentes.error.message}
        </p>
      ) : gerentes.data.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nenhum gerente encontrado.
        </p>
      ) : (
        <ul className="divide-y rounded-lg border">
          {gerentes.data.map((gerente) => (
            <li
              key={gerente.user_id}
              className="flex flex-wrap items-center justify-between gap-3 p-3"
            >
              <div className="min-w-0">
                <p className="break-all text-sm font-medium">
                  {gerente.email || "E-mail não disponível"}
                </p>
                <p className="mt-1 flex items-center gap-1 text-xs">
                  {gerente.authorized ? (
                    <span className="text-success">
                      <ShieldCheck className="mr-1 inline size-3.5" />
                      Autorizado
                    </span>
                  ) : (
                    <span className="text-muted-foreground">
                      <ShieldX className="mr-1 inline size-3.5" />
                      Sem acesso
                    </span>
                  )}
                </p>
              </div>

              <Button
                size="sm"
                variant={gerente.authorized ? "outline" : "default"}
                disabled={alterar.isPending}
                onClick={() =>
                  alterar.mutate({
                    userId: gerente.user_id,
                    enabled: !gerente.authorized,
                  })
                }
              >
                {gerente.authorized ? "Retirar acesso" : "Autorizar acesso"}
              </Button>
            </li>
          ))}
        </ul>
      )}

      <p className="text-xs text-muted-foreground">
        Administradores continuam com acesso automático. Esta configuração
        controla somente os gerentes.
      </p>
    </section>
  );
}

