import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { buscarSolicitacoes, solicitarVinculo } from "@/lib/vinculos-dados";

export function FormularioVinculo() {
  const [nick, setNick] = useState("");
  const queryClient = useQueryClient();
  const historico = useQuery({ queryKey: ["solicitacoes-vinculo"], queryFn: buscarSolicitacoes });
  const enviar = useMutation({
    mutationFn: solicitarVinculo,
    onSuccess: () => {
      setNick("");
      toast.success("Solicitação enviada à administração");
      void queryClient.invalidateQueries({ queryKey: ["solicitacoes-vinculo"] });
    },
    onError: () =>
      toast.error("Não foi possível enviar. Verifique se já existe uma solicitação pendente."),
  });
  const pendente = historico.data?.find((s) => s.status === "Pendente");
  function submeter(event: FormEvent) {
    event.preventDefault();
    enviar.mutate(nick);
  }
  return (
    <div className="mt-5 space-y-4">
      {historico.isPending ? (
        <p className="text-sm text-muted-foreground">Carregando solicitações…</p>
      ) : historico.isError ? (
        <p role="alert" className="text-sm text-destructive">
          Não foi possível carregar suas solicitações.
        </p>
      ) : pendente ? (
        <p
          role="status"
          className="rounded-md border border-gold/40 bg-gold/10 p-4 text-sm text-gold"
        >
          Vínculo solicitado para {pendente.requested_nick}. Aguarde a aprovação de Bigode ou Raul.
        </p>
      ) : (
        <form onSubmit={submeter} className="grid gap-3">
          <Label htmlFor="nick-vinculo">Seu nick no Flex City</Label>
          <Input
            id="nick-vinculo"
            value={nick}
            onChange={(e) => setNick(e.target.value)}
            maxLength={60}
            required
            autoComplete="off"
          />
          <Button type="submit" disabled={enviar.isPending || !nick.trim()}>
            {enviar.isPending ? "Enviando…" : "Solicitar vínculo"}
          </Button>
        </form>
      )}
      {historico.data
        ?.filter((s) => s.status !== "Pendente")
        .slice(0, 3)
        .map((s) => (
          <p key={s.id} className="text-sm text-muted-foreground">
            {s.requested_nick}: {s.status}
            {s.review_note ? ` — ${s.review_note}` : ""}
          </p>
        ))}
    </div>
  );
}

export function SolicitarVinculo({
  email,
  onRever,
  onSair,
}: {
  email: string;
  onRever: () => void;
  onSair: () => void;
}) {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-4 py-10">
      <p className="font-mono text-xs uppercase tracking-[0.3em] text-gold">Berlin · Flex City</p>
      <h1 className="mt-2 font-display text-4xl font-bold uppercase leading-none">
        Vincule sua conta à Berlin
      </h1>
      <p className="mt-4 text-sm text-muted-foreground">
        Informe seu nick. Bigode ou Raul confirmará qual integrante corresponde à conta {email}{" "}
        antes de liberar o livro.
      </p>
      <FormularioVinculo />
      <div className="mt-6 flex gap-2">
        <Button variant="outline" onClick={onRever}>
          Verificar aprovação
        </Button>
        <Button variant="ghost" onClick={onSair}>
          Sair
        </Button>
      </div>
    </main>
  );
}
