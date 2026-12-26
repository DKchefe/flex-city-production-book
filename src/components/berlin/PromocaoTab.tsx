import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Award, Check, Info, Send, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { AcessoLivro } from "@/lib/acesso";
import {
  analisarPromocao,
  buscarPromocoes,
  ehTabelaPendente,
  solicitarPromocao,
} from "@/lib/berlin-modulos";
import { CARGOS, type MembroSemana } from "@/lib/livro";
import { podeSolicitarAutoPromocao } from "@/lib/metas";
import { cn } from "@/lib/utils";

import { SchemaPendenteBanner } from "./SchemaPendenteBanner";

interface Props {
  acesso: AcessoLivro;
  membros: MembroSemana[];
}

const COR_STATUS = {
  Pendente: "border-gold/40 bg-gold/15 text-gold",
  Aprovado: "border-success/40 bg-success/15 text-success",
  Recusado: "border-destructive/40 bg-destructive/15 text-destructive",
} as const;

export function PromocaoTab({ acesso, membros }: Props) {
  const queryClient = useQueryClient();
  const [cargoDesejado, setCargoDesejado] = useState("Laranja");
  const [justificativa, setJustificativa] = useState("");
  const [notas, setNotas] = useState<Record<string, string>>({});

  const promocoes = useQuery({ queryKey: ["promocoes-berlin"], queryFn: buscarPromocoes });
  const tabelaPendente = promocoes.isError && ehTabelaPendente(promocoes.error);

  const meuMembro = acesso.member_id
    ? (membros.find((m) => m.id === acesso.member_id) ?? null)
    : null;
  const elegivel = Boolean(
    meuMembro && podeSolicitarAutoPromocao(meuMembro.cargo) && !acesso.admin,
  );
  const temPendente = (promocoes.data ?? []).some(
    (p) => p.user_id === acesso.user_id && p.status === "Pendente",
  );
  const nomesMembros = new Map(membros.map((m) => [m.id, m.nome]));

  const enviar = useMutation({
    mutationFn: solicitarPromocao,
    onSuccess: () => {
      setJustificativa("");
      toast.success("Solicitação enviada! Somente Bigode e Raul foram notificados.");
      void queryClient.invalidateQueries({ queryKey: ["promocoes-berlin"] });
    },
    onError: (err) =>
      toast.error(err instanceof Error ? err.message : "Erro ao enviar solicitação."),
  });

  const revisar = useMutation({
    mutationFn: analisarPromocao,
    onSuccess: (_d, vars) => {
      toast.success(
        vars.approve
          ? "Aprovado! O cargo oficial NÃO é alterado automaticamente — atualize no Caderno/Cargos."
          : "Solicitação recusada e registrada no histórico.",
      );
      void queryClient.invalidateQueries({ queryKey: ["promocoes-berlin"] });
    },
    onError: (err) =>
      toast.error(err instanceof Error ? err.message : "Erro ao analisar solicitação."),
  });

  function submeter(e: FormEvent) {
    e.preventDefault();
    if (!meuMembro || !justificativa.trim()) return;
    enviar.mutate({
      member_id: meuMembro.id,
      user_id: acesso.user_id,
      current_rank: meuMembro.cargo,
      requested_rank: cargoDesejado,
      justification: justificativa,
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl font-bold uppercase tracking-wide sm:text-4xl">
          Auto-<span className="text-gold">Promoção</span>
        </h2>
        <p className="text-sm text-muted-foreground">
          Solicitações de análise de cargo notificam exclusivamente Bigode e Raul.
        </p>
      </div>

      {tabelaPendente && (
        <SchemaPendenteBanner
          modulo="Auto-Promoção"
          tabelas="promotion_requests, review_promotion_request, notifications"
        />
      )}

      <div className="flex items-start gap-2.5 rounded-lg border bg-card px-4 py-3 text-xs text-muted-foreground">
        <Info className="mt-0.5 size-4 shrink-0 text-gold" />
        <span>
          A aprovação registra a decisão no histórico e na auditoria, mas{" "}
          <strong className="text-foreground">não altera o cargo automaticamente</strong>. A
          promoção oficial é aplicada pela administração no sistema de cargos.
        </span>
      </div>

      {/* Formulário para Gerente, Laranja e Novato */}
      {elegivel && !tabelaPendente && !temPendente && (
        <section className="rounded-xl border border-gold/30 bg-card p-5 sm:p-6">
          <h3 className="flex items-center gap-2 font-display text-2xl font-bold uppercase tracking-wide">
            <Award className="size-5 text-gold" /> Solicitar análise
          </h3>
          <form onSubmit={submeter} className="mt-4 grid gap-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label>Cargo atual</Label>
                <Input disabled value={meuMembro?.cargo ?? ""} />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="ap-cargo">Cargo pretendido</Label>
                <Select value={cargoDesejado} onValueChange={setCargoDesejado}>
                  <SelectTrigger id="ap-cargo">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CARGOS.filter((c) => c !== meuMembro?.cargo).map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="ap-just">Justificativa e resultados</Label>
              <Textarea
                id="ap-just"
                required
                rows={4}
                maxLength={2000}
                placeholder="Descreva suas metas cumpridas, entregas, GP e contribuição na organização…"
                value={justificativa}
                onChange={(e) => setJustificativa(e.target.value)}
              />
            </div>
            <div>
              <Button type="submit" disabled={enviar.isPending || !justificativa.trim()}>
                <Send className="size-4" />
                {enviar.isPending ? "Enviando…" : "Enviar para Bigode e Raul"}
              </Button>
            </div>
          </form>
        </section>
      )}

      {elegivel && temPendente && (
        <p className="rounded-lg border border-gold/40 bg-gold/10 p-4 text-sm text-gold">
          Você já possui uma solicitação pendente em análise por Bigode e Raul.
        </p>
      )}

      {/* Listagem (histórico pessoal ou fila administrativa) */}
      <section className="rounded-xl border bg-card p-5 sm:p-6">
        <h3 className="font-display text-2xl font-bold uppercase tracking-wide">
          {acesso.admin ? "Solicitações recebidas" : "Meu histórico de solicitações"}
        </h3>
        {promocoes.isPending ? (
          <p className="mt-3 text-sm text-muted-foreground">Carregando…</p>
        ) : (promocoes.data ?? []).length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">
            {tabelaPendente
              ? "Aguardando ativação da tabela de promoções no Lovable."
              : "Nenhuma solicitação registrada ainda."}
          </p>
        ) : (
          <ul className="mt-4 divide-y">
            {(promocoes.data ?? []).map((p) => (
              <li key={p.id} className="space-y-2.5 py-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-medium">
                      {nomesMembros.get(p.member_id) ?? "Integrante"}{" "}
                      <span className="text-xs text-muted-foreground">
                        ({p.current_rank} → {p.requested_rank ?? "Análise"})
                      </span>
                    </p>
                    <p className="font-mono text-xs text-muted-foreground">
                      {format(new Date(p.created_at), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "rounded-full border px-2.5 py-0.5 text-xs font-semibold",
                      COR_STATUS[p.status],
                    )}
                  >
                    {p.status}
                  </span>
                </div>
                <p className="whitespace-pre-wrap text-sm text-foreground/90">{p.justification}</p>
                {p.review_note && (
                  <p className="rounded-md bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                    Parecer: {p.review_note}
                  </p>
                )}
                {acesso.admin && p.status === "Pendente" && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Input
                      className="max-w-sm"
                      placeholder="Nota da administração (opcional)"
                      value={notas[p.id] ?? ""}
                      onChange={(e) => setNotas((a) => ({ ...a, [p.id]: e.target.value }))}
                    />
                    <Button
                      size="sm"
                      disabled={revisar.isPending}
                      onClick={() =>
                        revisar.mutate({
                          request_id: p.id,
                          approve: true,
                          note: notas[p.id] ?? "",
                        })
                      }
                    >
                      <Check className="size-4" /> Aprovar
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={revisar.isPending}
                      onClick={() =>
                        revisar.mutate({
                          request_id: p.id,
                          approve: false,
                          note: notas[p.id] ?? "",
                        })
                      }
                    >
                      <X className="size-4" /> Recusar
                    </Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
