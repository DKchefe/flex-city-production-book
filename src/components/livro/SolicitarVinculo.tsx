
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import {
  buscarSolicitacoes,
  solicitarVinculo,
} from "@/lib/vinculos-dados";

export function FormularioVinculo({
  onVinculoConcluido,
}: {
  onVinculoConcluido: () => void;
}) {
  const [nick, setNick] = useState("");
  const [gameId, setGameId] = useState("");
  const [protocolo, setProtocolo] = useState("");

  const [nickManual, setNickManual] = useState("");

  const queryClient = useQueryClient();

  const historico = useQuery({
    queryKey: ["solicitacoes-vinculo"],
    queryFn: buscarSolicitacoes,
  });

  const vincular = useMutation({
    mutationFn: async () => {
      const rpc = supabase.rpc.bind(supabase) as unknown as (
        name: string,
        args: Record<string, string>
      ) => Promise<{
        data: string | null;
        error: { message: string } | null;
      }>;

      const { data, error } = await rpc(
        "claim_recruitment_application_member",
        {
          p_nickname: nick.trim(),
          p_game_id: gameId.trim(),
          p_protocol: protocolo.trim(),
        }
      );

      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: (mensagem) => {
      toast.success(mensagem || "Conta vinculada com sucesso!");
      void queryClient.invalidateQueries();
      onVinculoConcluido();
    },
    onError: (error) => {
      toast.error(
        error instanceof Error
          ? error.message
          : "Não foi possível realizar o vínculo."
      );
    },
  });

  const enviar = useMutation({
    mutationFn: solicitarVinculo,
    onSuccess: () => {
      setNickManual("");
      toast.success("Solicitação enviada à administração");
      void queryClient.invalidateQueries({
        queryKey: ["solicitacoes-vinculo"],
      });
    },
    onError: () =>
      toast.error(
        "Não foi possível enviar. Verifique se já existe uma solicitação pendente."
      ),
  });

  const pendente = historico.data?.find(
    (s) => s.status === "Pendente"
  );

  function submeterManual(event: FormEvent) {
    event.preventDefault();
    enviar.mutate(nickManual);
  }

  function submeterProtocolo(event: FormEvent) {
    event.preventDefault();

    if (!nick.trim() || !gameId.trim() || !protocolo.trim()) {
      toast.error("Preencha os três campos.");
      return;
    }

    vincular.mutate();
  }

  return (
    <div className="mt-5 space-y-6">
      <section className="space-y-4 rounded-lg border border-gold/40 bg-gold/5 p-4">
        <div>
          <h2 className="font-semibold text-gold">
            Já foi aprovado no recrutamento?
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Use os dados do recrutamento e seu protocolo secreto
            para vincular automaticamente sua conta ao Caderno.
          </p>
        </div>

        <form onSubmit={submeterProtocolo} className="grid gap-3">
          <div className="grid gap-2">
            <Label htmlFor="recrutamento-nick">
              Nickname no Flex City
            </Label>
            <Input
              id="recrutamento-nick"
              value={nick}
              onChange={(e) => setNick(e.target.value)}
              maxLength={80}
              required
              autoComplete="off"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="recrutamento-id">
              ID do jogo
            </Label>
            <Input
              id="recrutamento-id"
              value={gameId}
              onChange={(e) => setGameId(e.target.value)}
              maxLength={50}
              required
              autoComplete="off"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="recrutamento-protocolo">
              Protocolo secreto
            </Label>
            <Input
              id="recrutamento-protocolo"
              value={protocolo}
              onChange={(e) => setProtocolo(e.target.value)}
              maxLength={32}
              required
              autoComplete="off"
            />
          </div>

          <Button
            type="submit"
            disabled={vincular.isPending}
          >
            {vincular.isPending
              ? "Vinculando..."
              : "Vincular minha conta"}
          </Button>
        </form>
      </section>

      <section className="space-y-4 border-t border-border pt-5">
        <div>
          <h2 className="font-semibold">
            Ainda não realizou o recrutamento?
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Se você ainda não possui aprovação e protocolo,
            continue utilizando a solicitação manual.
          </p>
        </div>

        {historico.isPending ? (
          <p className="text-sm text-muted-foreground">
            Carregando solicitações…
          </p>
        ) : historico.isError ? (
          <p role="alert" className="text-sm text-destructive">
            Não foi possível carregar suas solicitações.
          </p>
        ) : pendente ? (
          <p
            role="status"
            className="rounded-md border border-gold/40 bg-gold/10 p-4 text-sm text-gold"
          >
            Vínculo solicitado para {pendente.requested_nick}.
            Aguarde a aprovação de Bigode ou Raul.
          </p>
        ) : (
          <form onSubmit={submeterManual} className="grid gap-3">
            <Label htmlFor="nick-vinculo">
              Seu nick no Flex City
            </Label>
            <Input
              id="nick-vinculo"
              value={nickManual}
              onChange={(e) => setNickManual(e.target.value)}
              maxLength={60}
              required
              autoComplete="off"
            />
            <Button
              type="submit"
              disabled={enviar.isPending || !nickManual.trim()}
              variant="outline"
            >
              {enviar.isPending
                ? "Enviando…"
                : "Solicitar vínculo manual"}
            </Button>
          </form>
        )}

        {historico.data
          ?.filter((s) => s.status !== "Pendente")
          .slice(0, 3)
          .map((s) => (
            <p
              key={s.id}
              className="text-sm text-muted-foreground"
            >
              {s.requested_nick}: {s.status}
              {s.review_note ? ` — ${s.review_note}` : ""}
            </p>
          ))}
      </section>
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
      <p className="font-mono text-xs uppercase tracking-[0.3em] text-gold">
        Berlin · Flex City
      </p>

      <h1 className="mt-2 font-display text-4xl font-bold uppercase leading-none">
        Vincule sua conta à Berlin
      </h1>

      <p className="mt-4 text-sm text-muted-foreground">
        Conta conectada: {email}
      </p>

      <FormularioVinculo onVinculoConcluido={onRever} />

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
