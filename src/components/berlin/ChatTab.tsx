import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { MessageCircle, Plus, Send } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { AcessoLivro } from "@/lib/acesso";
import {
  buscarConversas,
  buscarMensagens,
  ehTabelaPendente,
  enviarMensagem,
  iniciarConversa,
  marcarConversaLida,
} from "@/lib/berlin-modulos";
import type { ResponsavelOpcao } from "@/lib/livro-dados";
import { cn } from "@/lib/utils";
import { buscarAvataresPorUsuario } from "@/lib/perfil";
import { AvatarPerfil } from "./Avatar";
import { SchemaPendenteBanner } from "./SchemaPendenteBanner";

interface Props {
  acesso: AcessoLivro;
  contatos: ResponsavelOpcao[];
}

export function ChatTab({ acesso, contatos }: Props) {
  const queryClient = useQueryClient();
  const [conversaAtivaId, setConversaAtivaId] = useState<string | null>(null);
  const [novoDestino, setNovoDestino] = useState("");
  const [texto, setTexto] = useState("");

  const conversas = useQuery({
    queryKey: ["chat-conversas", acesso.user_id],
    queryFn: () => buscarConversas(acesso.user_id),
  });
  const tabelaPendente = conversas.isError && ehTabelaPendente(conversas.error);

  const mensagens = useQuery({
    queryKey: ["chat-mensagens", conversaAtivaId],
    queryFn: () => buscarMensagens(conversaAtivaId!),
    enabled: Boolean(conversaAtivaId) && !tabelaPendente,
  });

  useEffect(() => {
    if (!conversaAtivaId || tabelaPendente) return;
    void marcarConversaLida(conversaAtivaId, acesso.user_id).then(() => {
      void queryClient.invalidateQueries({ queryKey: ["chat-conversas", acesso.user_id] });
    });
  }, [conversaAtivaId, acesso.user_id, tabelaPendente, queryClient]);

  const abrirNova = useMutation({
    mutationFn: iniciarConversa,
    onSuccess: (convId) => {
      setConversaAtivaId(convId);
      setNovoDestino("");
      void queryClient.invalidateQueries({ queryKey: ["chat-conversas", acesso.user_id] });
    },
    onError: (err) =>
      toast.error(err instanceof Error ? err.message : "Não foi possível iniciar conversa."),
  });

  const mandar = useMutation({
    mutationFn: enviarMensagem,
    onSuccess: () => {
      setTexto("");
      void queryClient.invalidateQueries({ queryKey: ["chat-mensagens", conversaAtivaId] });
      void queryClient.invalidateQueries({ queryKey: ["chat-conversas", acesso.user_id] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Erro ao enviar mensagem."),
  });

  const nomesContatos = new Map(contatos.map((c) => [c.userId, c.rotulo]));
  const idsParticipantes = [
  acesso.user_id,
  ...contatos.map((c) => c.userId),
];

const avatares = useQuery({
  queryKey: ["chat-avatares", idsParticipantes],
  queryFn: () => buscarAvataresPorUsuario(idsParticipantes),
});
  const totalNaoLidas = (conversas.data ?? []).filter((c) => c.naoLida).length;

  function enviar(e: FormEvent) {
    e.preventDefault();
    if (!conversaAtivaId || !texto.trim()) return;
    mandar.mutate({
      conversation_id: conversaAtivaId,
      sender_id: acesso.user_id,
      body: texto,
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl font-bold uppercase tracking-wide sm:text-4xl">
            Chat <span className="text-gold">Privado</span>
          </h2>
          <p className="text-sm text-muted-foreground">
            Conversas privadas entre integrantes com histórico e indicador de não lidas.
          </p>
        </div>
        {totalNaoLidas > 0 && (
          <span className="rounded-full border border-gold/40 bg-gold/15 px-3 py-1 text-xs font-semibold text-gold">
            {totalNaoLidas} não lida(s)
          </span>
        )}
      </div>

      {tabelaPendente && (
        <SchemaPendenteBanner
          modulo="Chat Privado"
          tabelas="conversations, conversation_participants, messages, get_or_create_dm"
        />
      )}

      <div className="grid gap-4 lg:grid-cols-[19rem_minmax(0,1fr)]">
        {/* Lista de conversas */}
        <aside className="space-y-3 rounded-xl border bg-card p-4">
          <h3 className="flex items-center gap-1.5 font-display text-xl font-semibold uppercase tracking-wide">
            <MessageCircle className="size-4 text-gold" /> Conversas
          </h3>
          {!tabelaPendente && contatos.filter((c) => c.userId !== acesso.user_id).length > 0 && (
            <div className="flex gap-1.5">
              <Select value={novoDestino} onValueChange={setNovoDestino}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue placeholder="Nova conversa…" />
                </SelectTrigger>
                <SelectContent>
                  {contatos
                    .filter((c) => c.userId !== acesso.user_id)
                    .map((c) => (
                      <SelectItem key={c.userId} value={c.userId}>
                        {c.rotulo} ({c.cargo})
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
              <Button
                size="icon"
                className="size-9 shrink-0"
                disabled={!novoDestino || abrirNova.isPending}
                onClick={() => abrirNova.mutate(novoDestino)}
              >
                <Plus className="size-4" />
              </Button>
            </div>
          )}

          {conversas.isPending ? (
            <p className="text-xs text-muted-foreground">Carregando…</p>
          ) : (conversas.data ?? []).length === 0 ? (
            <p className="text-xs text-muted-foreground">
              {tabelaPendente
                ? "Aguardando ativação do chat no Supabase."
                : "Nenhuma conversa iniciada ainda."}
            </p>
          ) : (
            <ul className="space-y-1.5">
              {(conversas.data ?? []).map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => setConversaAtivaId(c.id)}
                    className={cn(
                      "flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors",
                      conversaAtivaId === c.id
                        ? "border-gold/50 bg-primary/20"
                        : "border-transparent hover:bg-muted",
                    )}
                  >
                    <span className="truncate font-medium">
                      {nomesContatos.get(c.outroUserId) ?? `Membro ${c.outroUserId.slice(0, 6)}`}
                    </span>
                    {c.naoLida && (
                      <span
                        className="size-2 shrink-0 rounded-full bg-gold"
                        aria-label="Mensagem não lida"
                      />
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </aside>

        {/* Área da conversa */}
        <section className="flex min-h-[24rem] flex-col rounded-xl border bg-card">
          {!conversaAtivaId ? (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
              <MessageCircle className="size-10 text-muted-foreground/40" />
              <p className="mt-3 font-medium">Selecione ou inicie uma conversa</p>
              <p className="mt-1 text-xs text-muted-foreground">
                As mensagens ficam sincronizadas no site.
              </p>
            </div>
          ) : (
            <>
              <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
                {mensagens.isPending ? (
                  <p className="text-xs text-muted-foreground">Carregando mensagens…</p>
                ) : (mensagens.data ?? []).length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    Nenhuma mensagem nesta conversa ainda.
                  </p>
                ) : (
                  (mensagens.data ?? []).map((m) => {
                    const minha = m.sender_id === acesso.user_id;
                    return (
                      <div
  key={m.id}
  className={cn(
    "flex items-end gap-2",
    minha ? "justify-end" : "justify-start"
  )}
>
  {!minha && (
    <AvatarPerfil
      src={avatares.data?.[m.sender_id]}
      className="size-8"
    />
  )}

  <div className={cn("flex flex-col", minha ? "items-end" : "items-start")}>
    <div
      className={cn(
        "max-w-[80%] rounded-xl px-3.5 py-2 text-sm",
        minha
          ? "bg-primary text-primary-foreground"
          : "border bg-background text-foreground"
      )}
    >
      <p className="whitespace-pre-wrap">{m.content}</p>
    </div>

    <span className="mt-0.5 font-mono text-[0.62rem] text-muted-foreground">
      {format(new Date(m.created_at), "dd/MM HH:mm", { locale: ptBR })}
    </span>
  </div>

  {minha && (
    <AvatarPerfil
      src={avatares.data?.[m.sender_id]}
      className="size-8"
    />
  )}
</div>
                        <div
                          className={cn(
                            "max-w-[80%] rounded-xl px-3.5 py-2 text-sm",
                            minha
                              ? "bg-primary text-primary-foreground"
                              : "border bg-background text-foreground",
                          )}
                        >
                        <p className="whitespace-pre-wrap">{m.content}</p>
                        </div>
                        <span className="mt-0.5 font-mono text-[0.62rem] text-muted-foreground">
                          {format(new Date(m.created_at), "dd/MM HH:mm", { locale: ptBR })}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
              <form onSubmit={enviar} className="flex gap-2 border-t p-3">
                <Input
                  placeholder="Digite sua mensagem…"
                  value={texto}
                  maxLength={4000}
                  onChange={(e) => setTexto(e.target.value)}
                />
                <Button type="submit" disabled={mandar.isPending || !texto.trim()}>
                  <Send className="size-4" />
                </Button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
