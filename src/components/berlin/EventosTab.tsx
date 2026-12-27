
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format, isSameDay, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  CalendarDays,
  Clock,
  MapPin,
  Plus,
  Trash2,
} from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { AcessoLivro } from "@/lib/acesso";
import {
  buscarEventos,
  ehTabelaPendente,
  removerEvento,
  salvarEvento,
  type EventoBerlin,
} from "@/lib/berlin-modulos";
import { cn } from "@/lib/utils";

import { SchemaPendenteBanner } from "./SchemaPendenteBanner";

interface Props {
  acesso: AcessoLivro;
}

export function EventosTab({ acesso }: Props) {
  const queryClient = useQueryClient();

  const [dataSelecionada, setDataSelecionada] = useState<Date | undefined>(
    undefined,
  );

  const [abaLista, setAbaLista] = useState<"futuros" | "historico">("futuros");
  const [dialogAberto, setDialogAberto] = useState(false);

  // Por enquanto, somente administradores podem gerenciar eventos pela interface.
  const podeGerenciar = acesso.admin;

  const dados = useQuery({
    queryKey: ["eventos-berlin"],
    queryFn: buscarEventos,
  });

  const tabelaPendente = dados.isError && ehTabelaPendente(dados.error);

  const removerMutation = useMutation({
    mutationFn: removerEvento,

    onSuccess: () => {
      toast.success("Evento removido.");

      void queryClient.invalidateQueries({
        queryKey: ["eventos-berlin"],
      });
    },

    onError: (err) => {
      toast.error(
        err instanceof Error
          ? err.message
          : "Não foi possível remover o evento.",
      );
    },
  });

  const eventos = useMemo(
    () => dados.data?.eventos ?? [],
    [dados.data],
  );

  const datasComEventos = useMemo(
    () => eventos.map((evento) => parseISO(evento.starts_at)),
    [eventos],
  );

  const filtrados = useMemo(() => {
    const agora = Date.now();

    const base = eventos.filter((evento) => {
      const tempo = new Date(evento.starts_at).getTime();
      const ehFuturo = tempo >= agora;

      if (abaLista === "futuros" && !ehFuturo) {
        return false;
      }

      if (abaLista === "historico" && ehFuturo) {
        return false;
      }

      if (
        dataSelecionada &&
        !isSameDay(parseISO(evento.starts_at), dataSelecionada)
      ) {
        return false;
      }

      return true;
    });

    return abaLista === "historico" ? [...base].reverse() : base;
  }, [eventos, abaLista, dataSelecionada]);

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl font-bold uppercase tracking-wide sm:text-4xl">
            Eventos <span className="text-gold">Berlin</span>
          </h2>

          <p className="text-sm text-muted-foreground">
            Calendário oficial, operações programadas e histórico de eventos.
          </p>
        </div>

        {podeGerenciar && !tabelaPendente && (
          <Button onClick={() => setDialogAberto(true)}>
            <Plus className="size-4" />
            Novo evento
          </Button>
        )}
      </div>

      {/* Aviso de tabela pendente */}
      {tabelaPendente && (
        <SchemaPendenteBanner
          modulo="Eventos Berlin"
          tabelas="berlin_events"
        />
      )}

      {/* Erro de carregamento */}
      {dados.isError && !tabelaPendente && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4">
          <p className="font-medium text-destructive">
            Não foi possível carregar os eventos.
          </p>

          <p className="mt-1 text-sm text-muted-foreground">
            {dados.error instanceof Error
              ? dados.error.message
              : "Verifique sua conexão e as permissões de acesso."}
          </p>

          <Button
            className="mt-3"
            size="sm"
            variant="outline"
            onClick={() => void dados.refetch()}
          >
            Tentar novamente
          </Button>
        </div>
      )}

      {/* Calendário e listagem */}
      <div className="grid gap-6 lg:grid-cols-[auto_minmax(0,1fr)]">
        {/* Calendário mensal */}
        <section className="rounded-xl border bg-card p-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-1.5 font-display text-xl font-semibold uppercase tracking-wide">
              <CalendarDays className="size-4 text-gold" />
              Calendário
            </h3>

            {dataSelecionada && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setDataSelecionada(undefined)}
              >
                Limpar dia
              </Button>
            )}
          </div>

          <Calendar
            mode="single"
            selected={dataSelecionada}
            onSelect={setDataSelecionada}
            locale={ptBR}
            modifiers={{
              evento: datasComEventos,
            }}
            modifiersClassNames={{
              evento:
                "border border-gold/60 bg-gold/15 font-semibold text-gold",
            }}
          />

          <p className="mt-2 text-center text-[0.7rem] text-muted-foreground">
            Datas em dourado possuem eventos agendados.
          </p>
        </section>

        {/* Lista de eventos */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAbaLista("futuros")}
              className={cn(
                "rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors",
                abaLista === "futuros"
                  ? "bg-primary text-primary-foreground"
                  : "border bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              Próximos eventos
            </button>

            <button
              type="button"
              onClick={() => setAbaLista("historico")}
              className={cn(
                "rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors",
                abaLista === "historico"
                  ? "bg-primary text-primary-foreground"
                  : "border bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              Histórico
            </button>
          </div>

          {dados.isPending ? (
            <div className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">
              Carregando eventos…
            </div>
          ) : dados.isError ? (
            <div className="rounded-xl border border-dashed p-8 text-center">
              <p className="font-medium">
                {tabelaPendente
                  ? "Aguardando ativação da tabela de eventos."
                  : "Não foi possível exibir os eventos."}
              </p>
            </div>
          ) : filtrados.length === 0 ? (
            <div className="rounded-xl border border-dashed p-8 text-center">
              <p className="font-medium">
                {abaLista === "futuros"
                  ? "Nenhum evento futuro agendado."
                  : "Nenhum evento no histórico."}
              </p>

              <p className="mt-1 text-sm text-muted-foreground">
                {dataSelecionada
                  ? "Tente limpar o filtro de dia no calendário."
                  : podeGerenciar
                    ? "Clique em Novo evento para publicar a próxima atividade."
                    : "Os eventos oficiais da Berlin aparecerão aqui."}
              </p>
            </div>
          ) : (
            <ul className="grid gap-4">
              {filtrados.map((evento) => (
                <CartaoEvento
                  key={evento.id}
                  evento={evento}
                  podeGerenciar={podeGerenciar}
                  removendo={removerMutation.isPending}
                  onRemover={() => {
                    const confirmar = window.confirm(
                      `Deseja realmente remover o evento "${evento.title}"?`,
                    );

                    if (confirmar) {
                      removerMutation.mutate(evento.id);
                    }
                  }}
                />
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Janela de criação */}
      {dialogAberto && (
        <NovoEventoDialog
          criadorId={acesso.user_id}
          onFechar={() => setDialogAberto(false)}
          onCriado={() => {
            void queryClient.invalidateQueries({
              queryKey: ["eventos-berlin"],
            });
          }}
        />
      )}
    </div>
  );
}

/* =========================================
   CARTÃO INDIVIDUAL DO EVENTO
========================================= */

function CartaoEvento({
  evento,
  podeGerenciar,
  removendo,
  onRemover,
}: {
  evento: EventoBerlin;
  podeGerenciar: boolean;
  removendo: boolean;
  onRemover: () => void;
}) {
  const data = parseISO(evento.starts_at);

  return (
    <li className="rounded-xl border bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-gold">
            <span className="inline-flex items-center gap-1 font-mono">
              <Clock className="size-3.5" />

              {format(data, "EEE, dd MMM yyyy 'às' HH:mm", {
                locale: ptBR,
              })}
            </span>

            {evento.location && (
              <span className="inline-flex items-center gap-1 text-muted-foreground">
                <MapPin className="size-3.5" />
                {evento.location}
              </span>
            )}
          </div>

          <h4 className="font-display text-2xl font-bold uppercase tracking-wide">
            {evento.title}
          </h4>

          {evento.description && (
            <p className="text-sm text-muted-foreground">
              {evento.description}
            </p>
          )}
        </div>

        {podeGerenciar && (
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Remover evento ${evento.title}`}
            className="text-muted-foreground hover:text-destructive"
            disabled={removendo}
            onClick={onRemover}
          >
            <Trash2 className="size-4" />
          </Button>
        )}
      </div>
    </li>
  );
}

/* =========================================
   JANELA DE CRIAÇÃO DE EVENTOS
========================================= */

function NovoEventoDialog({
  criadorId,
  onFechar,
  onCriado,
}: {
  criadorId: string;
  onFechar: () => void;
  onCriado: () => void;
}) {
  const [titulo, setTitulo] = useState("");
  const [descricao, setDescricao] = useState("");
  const [local, setLocal] = useState("");
  const [inicio, setInicio] = useState("");
  const [salvando, setSalvando] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();

    if (!titulo.trim() || !inicio) {
      toast.error("Informe o título e a data do evento.");
      return;
    }

    const dataInicio = new Date(inicio);

    if (Number.isNaN(dataInicio.getTime())) {
      toast.error("Informe uma data e horário válidos.");
      return;
    }

    setSalvando(true);

    try {
      await salvarEvento({
        title: titulo.trim(),
        description: descricao.trim(),
        location: local.trim(),
        starts_at: dataInicio.toISOString(),
        ends_at: null,
        created_by: criadorId,
      });

      toast.success("Evento criado com sucesso!");

      onCriado();
      onFechar();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Não foi possível criar o evento.",
      );
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Dialog open onOpenChange={(aberto) => !aberto && onFechar()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl uppercase tracking-wide">
            Novo evento Berlin
          </DialogTitle>

          <DialogDescription>
            Publique operações, reuniões ou atividades da organização.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={enviar} className="grid gap-4">
          <div className="grid gap-1.5">
            <Label htmlFor="ev-titulo">Título</Label>

            <Input
              id="ev-titulo"
              required
              maxLength={100}
              placeholder="Ex.: Reunião geral Berlin"
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="ev-inicio">Data e horário</Label>

              <Input
                id="ev-inicio"
                type="datetime-local"
                required
                value={inicio}
                onChange={(e) => setInicio(e.target.value)}
              />
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="ev-local">Local / Ponto</Label>

              <Input
                id="ev-local"
                maxLength={100}
                placeholder="Ex.: Sede Berlin / Rádio 12"
                value={local}
                onChange={(e) => setLocal(e.target.value)}
              />
            </div>
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="ev-desc">Descrição</Label>

            <Textarea
              id="ev-desc"
              rows={3}
              maxLength={1000}
              placeholder="Informações adicionais sobre o evento..."
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
            />
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={onFechar}
              disabled={salvando}
            >
              Cancelar
            </Button>

            <Button type="submit" disabled={salvando}>
              {salvando ? "Publicando…" : "Publicar evento"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

