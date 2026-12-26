import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { buscarContas, definirGerente } from "@/lib/livro-dados";

export function Gerentes({ onFechar }: { onFechar: () => void }) {
  const queryClient = useQueryClient();
  const contas = useQuery({ queryKey: ["contas"], queryFn: buscarContas });
  const mudar = useMutation({
    mutationFn: definirGerente,
    onSuccess: (_d, v) => toast.success(v.liberar ? "Gerente liberado" : "Acesso retirado"),
    onError: () => toast.error("Não foi possível mudar o acesso."),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["contas"] }),
  });

  return (
    <Dialog open onOpenChange={(aberto) => !aberto && onFechar()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl uppercase tracking-wide">
            Gerentes
          </DialogTitle>
          <DialogDescription>
            Libere quem criou conta para ver e editar o livro, ou retire o acesso.
          </DialogDescription>
        </DialogHeader>
        {contas.isPending ? (
          <p className="text-sm text-muted-foreground">Carregando…</p>
        ) : contas.isError ? (
          <p role="alert" className="text-sm text-destructive">
            Não foi possível carregar as contas.
          </p>
        ) : (
          <ul className="divide-y">
            {contas.data.map((c) => (
              <li
                key={c.id}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{c.email || "Sem e-mail"}</p>
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">
                    {c.papel === "admin"
                      ? "Administrador"
                      : c.papel === "gerente"
                        ? "Gerente"
                        : "Aguardando liberação"}
                  </p>
                </div>
                {c.papel === null && (
                  <Button
                    size="sm"
                    disabled={mudar.isPending}
                    onClick={() => mudar.mutate({ userId: c.id, liberar: true })}
                  >
                    Liberar
                  </Button>
                )}
                {c.papel === "gerente" && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={mudar.isPending}
                    onClick={() => mudar.mutate({ userId: c.id, liberar: false })}
                  >
                    Retirar acesso
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}
