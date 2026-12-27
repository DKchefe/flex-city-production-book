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
  const [dataSelecionada, setDataSelecionada] = useState<Date | undefined>(undefined);
  const [abaLista, setAbaLista] = useState<"futuros" | "historico">("futuros");
  const [dialogAberto, setDialogAberto] = useState(false);
  const podeGerenciar = acesso.admin;
  const dados = useQuery({ queryKey: ["eventos-berlin"], queryFn: buscarEventos });
  const tabelaPendente = dados.isError && ehTabelaPendente(dados.error);
  const removerMutation = useMutation({
    mutationFn: removerEvento,
    onSuccess: () => {
      toast.success("Evento removido.");
      void queryClient.invalidateQueries({ queryKey: ["eventos-berlin"] });
    },
    onError: (err) =>
      toast.error(err instanceof Error ? err.message : "Não foi possível remover o evento."),
  });

  const agora = Date.now();
  const eventos = useMemo(() => dados.data?.eventos ?? [], [dados.data]);
  const datasComEventos = useMemo(() => eventos.map((e) => parseISO(e.starts_at)), [eventos]);

  const filtrados = useMemo(() => {
    const base = eventos.filter((e) => {
      const tempo = new Date(e.starts_at).getTime();
      const ehFuturo = tempo >= agora - 3600_000;
      if (abaLista === "futuros" ? !ehFuturo : ehFuturo) return false;
      if (dataSelecionada && !isSameDay(parseISO(e.starts_at), dataSelecionada)) return false;
      return true;
    });
    return abaLista === "historico" ? [...base].reverse() : base;
  }, [eventos, abaLista, dataSelecionada, agora]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl font-bold uppercase tracking-wide sm:text-4xl">
            Eventos <span className="text-gold">Berlin</span>
          </h2>
          <p className="text-sm text-muted-foreground">
            Calendário oficial, operações programadas, confirmação de presença e histórico.
          </p>
        </div>
        {podeGerenciar && !tabelaPendente && (
          <Button onClick={() => setDialogAberto(true)}>
            <Plus className="size-4" /> Novo evento
          </Button>
        )}
      </div>

      {tabelaPendente && (
      <SchemaPendenteBanner modulo="Eventos Berlin" tabelas="berlin_events" />
)
      <div className="grid gap-6 lg:grid-cols-[auto_minmax(0,1fr)]">
        {/* Calendário mensal */}
        <section className="rounded-xl border bg-card p-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-1.5 font-display text-xl font-semibold uppercase tracking-wide">
              <CalendarDays className="size-4 text-gold" /> Calendário
            </h3>
            {dataSelecionada && (
              <Button variant="ghost" size="sm" onClick={() => setDataSelecionada(undefined)}>
                Limpar dia
              </Button>
            )}
          </div>
          <Calendar
            mode="single"
            selected={dataSelecionada}
            onSelect={setDataSelecionada}
            locale={ptBR}
            modifiers={{ evento: datasComEventos }}
            modifiersClassNames={{
              evento: "border border-gold/60 bg-gold/15 font-semibold text-gold",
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
          ) : filtrados.length === 0 ? (
            <div className="rounded-xl border border-dashed p-8 text-center">
              <p className="font-medium">
                {tabelaPendente
                  ? "Aguardando ativação da tabela de eventos"
                  : abaLista === "futuros"
                    ? "Nenhum evento futuro agendado"
                    : "Nenhum evento no histórico"}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {dataSelecionada
                  ? "Tente limpar o filtro de dia no calendário."
                  : podeGerenciar && !tabelaPendente
                    ? "Clique em Novo evento para publicar a próxima atividade."
                    : "Os eventos oficiais da Berlin aparecerão aqui."}
              </p>
            </div>
          ) : (
            <ul className="grid gap-4">
              {filtrados.map((evento) => function 
              CartaoEvento({
  evento,
  podeGerenciar,
  onRemover,
}: {
  evento: EventoBerlin;
  podeGerenciar: boolean;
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
            onClick={onRemover}
          >
            <Trash2 className="size-4" />
          </Button>
        )}
      </div>
    </li>
  );
})}
            </ul>
          )}
        </section>
      </div>

      {dialogAberto && (
        <NovoEventoDialog
          criadorId={acesso.user_id}
          onFechar={() => setDialogAberto(false)}
          onCriado={() => void queryClient.invalidateQueries({ queryKey: ["eventos-berlin"] })}
        />
      )}
    </div>
  );
}

function CartaoEvento({
  evento,
  presencas,
  meuUserId,
  podeGerenciar,
  atualizando,
  onRsvp,
  onRemover,
}: {
  evento: EventoBerlin;
  presencas: { user_id: string; status: StatusPresenca }[];
  meuUserId: string;
  podeGerenciar: boolean;
  atualizando: boolean;
  onRsvp: (status: StatusPresenca) => void;
  onRemover: () => void;
}) {
  const minha = presencas.find((p) => p.user_id === meuUserId)?.status ?? null;
  const confirmados = presencas.filter((p) => p.status === "Confirmado").length;
  const talvez = presencas.filter((p) => p.status === "Talvez").length;
  const data = parseISO(evento.starts_at);

  return (
    <li className="rounded-xl border bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-gold">
            <span className="inline-flex items-center gap-1 font-mono">
              <Clock className="size-3.5" />
              {format(data, "EEE, dd MMM yyyy 'às' HH:mm", { locale: ptBR })}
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
            <p className="text-sm text-muted-foreground">{evento.description}</p>
          )}
        </div>
        {podeGerenciar && (
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Remover evento ${evento.title}`}
            className="text-muted-foreground hover:text-destructive"
            onClick={onRemover}
          >
            <Trash2 className="size-4" />
          </Button>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-3">
        <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <Users className="size-3.5 text-gold" />
          {confirmados} confirmado(s){talvez > 0 ? ` · ${talvez} talvez` : ""}
        </span>
        <div className="flex flex-wrap gap-1.5">
          {(["Confirmado", "Talvez", "Recusado"] as const).map((st) => {
            const ativo = minha === st;
            const Icone = st === "Confirmado" ? Check : st === "Talvez" ? HelpCircle : X;
            return (
              <button
                key={st}
                type="button"
                disabled={atualizando}
                onClick={() => onRsvp(st)}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                  ativo
                    ? ESTILO_RSVP[st]
                    : "border-border bg-background/60 text-muted-foreground hover:text-foreground",
                )}
              >
                <Icone className="size-3" /> {st}
              </button>
            );
          })}
        </div>
      </div>
    </li>
  );
}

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
    if (!titulo.trim() || !inicio) return;
    setSalvando(true);
    try {
      await salvarEvento({
        title: titulo,
        description: descricao,
        location: local,
        starts_at: new Date(inicio).toISOString(),
        ends_at: null,
        created_by: criadorId,
      });
      toast.success("Evento criado!");
      onCriado();
      onFechar();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível criar o evento.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Dialog open onOpenChange={(a) => !a && onFechar()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl uppercase tracking-wide">
            Novo evento Berlin
          </DialogTitle>
          <DialogDescription>
            Publique operações, reuniões ou atividades para confirmação de presença.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={enviar} className="grid gap-4">
          <div className="grid gap-1.5">
            <Label htmlFor="ev-titulo">Título</Label>
            <Input
              id="ev-titulo"
              required
              maxLength={100}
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
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
            />
          </div>
          <DialogFooter className="gap-2">
            <Button type="button" variant="ghost" onClick={onFechar}>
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
