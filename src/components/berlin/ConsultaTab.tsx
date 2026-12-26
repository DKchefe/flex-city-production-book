import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { History, Plus, Search, ShieldCheck } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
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
  buscarHistoricoJogador,
  buscarRegistroJogadores,
  ehTabelaPendente,
  salvarRegistroJogador,
  type StatusJogador,
} from "@/lib/berlin-modulos";
import type { MembroSemana } from "@/lib/livro";
import { cn } from "@/lib/utils";

import { SchemaPendenteBanner } from "./SchemaPendenteBanner";

interface Props {
  acesso: AcessoLivro;
  membros: MembroSemana[];
}

const COR_STATUS: Record<StatusJogador, string> = {
  Ativo: "border-success/50 bg-success/15 text-success",
  "Ex-membro": "border-gold/50 bg-gold/15 text-gold",
  Banido: "border-destructive/50 bg-destructive/15 text-destructive",
};

interface ResultadoConsulta {
  chave: string;
  nick: string;
  status: StatusJogador;
  cargos: string[];
  setor?: string;
  detalhe: string;
  playerId?: string;
}

export function ConsultaTab({ acesso, membros }: Props) {
  const queryClient = useQueryClient();
  const [termo, setTermo] = useState("");
  const [historicoAbertoId, setHistoricoAbertoId] = useState<string | null>(null);
  const [novoRegistroAberto, setNovoRegistroAberto] = useState(false);

  const registro = useQuery({
    queryKey: ["consulta-jogadores", termo],
    queryFn: () => buscarRegistroJogadores(termo),
  });
  const tabelaPendente = registro.isError && ehTabelaPendente(registro.error);

  const historico = useQuery({
    queryKey: ["historico-jogador", historicoAbertoId],
    queryFn: () => buscarHistoricoJogador(historicoAbertoId!),
    enabled: Boolean(historicoAbertoId) && !tabelaPendente,
  });

  // Combina membros ativos reais (`members`) com o registro estendido (`player_registry`)
  const resultados = useMemo<ResultadoConsulta[]>(() => {
    const q = termo.trim().toLocaleLowerCase("pt-BR");
    const porNick = new Map<string, ResultadoConsulta>();

    for (const m of membros) {
      const chave = m.nome.trim().toLocaleLowerCase("pt-BR");
      if (q && !chave.includes(q)) continue;
      porNick.set(chave, {
        chave,
        nick: m.nome,
        status: "Ativo",
        cargos: [m.cargo],
        ...(m.setor ? { setor: m.setor } : {}),
        detalhe: `Integrante desde ${format(parseISO(m.entrada), "dd/MM/yyyy")}`,
      });
    }

    for (const r of registro.data ?? []) {
      const chave = r.nick.trim().toLocaleLowerCase("pt-BR");
      if (q && !chave.includes(q)) continue;
      const existente = porNick.get(chave);
      porNick.set(chave, {
        chave,
        nick: r.nick,
        status: r.status,
        cargos: Array.from(new Set([...(existente?.cargos ?? []), ...r.previous_ranks])),
        ...(existente?.setor ? { setor: existente.setor } : {}),
        detalhe: r.reason || existente?.detalhe || "Registro oficial na Berlin",
        playerId: r.id,
      });
    }

    return Array.from(porNick.values()).sort((a, b) => a.nick.localeCompare(b.nick, "pt-BR"));
  }, [membros, registro.data, termo]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl font-bold uppercase tracking-wide sm:text-4xl">
            Consulta de <span className="text-gold">Jogadores</span>
          </h2>
          <p className="text-sm text-muted-foreground">
            Pesquise qualquer nick do Flex City para verificar vínculo, cargos anteriores e
            banimentos.
          </p>
        </div>
        {acesso.admin && !tabelaPendente && (
          <Button onClick={() => setNovoRegistroAberto(true)}>
            <Plus className="size-4" /> Registrar jogador / banimento
          </Button>
        )}
      </div>

      {/* Legenda de cores */}
      <div className="flex flex-wrap gap-2 text-xs">
        <span className={cn("rounded-full border px-3 py-1 font-semibold", COR_STATUS.Ativo)}>
          ● Ativo
        </span>
        <span
          className={cn("rounded-full border px-3 py-1 font-semibold", COR_STATUS["Ex-membro"])}
        >
          ● Ex-membro
        </span>
        <span className={cn("rounded-full border px-3 py-1 font-semibold", COR_STATUS.Banido)}>
          ● Banido
        </span>
      </div>

      {tabelaPendente && (
        <SchemaPendenteBanner
          modulo="Histórico de ex-membros e banimentos"
          tabelas="player_registry, player_history_events"
        />
      )}

      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          aria-label="Pesquisar nick no Flex City"
          placeholder="Digite o nick do jogador…"
          className="h-11 pl-10 text-base"
          value={termo}
          onChange={(e) => setTermo(e.target.value)}
        />
      </div>

      {resultados.length === 0 ? (
        <div className="rounded-xl border border-dashed p-8 text-center">
          <p className="font-medium">Nenhum jogador encontrado</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {tabelaPendente
              ? "Os membros ativos atuais continuam sendo pesquisados diretamente em `members`."
              : "Tente outro termo de busca."}
          </p>
        </div>
      ) : (
        <ul className="grid gap-3">
          {resultados.map((j) => (
            <li
              key={j.chave}
              className={cn(
                "rounded-xl border bg-card p-4",
                j.status === "Banido" && "border-destructive/50",
                j.status === "Ex-membro" && "border-gold/40",
                j.status === "Ativo" && "border-success/30",
              )}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-2xl font-bold uppercase tracking-wide">
                      {j.nick}
                    </span>
                    <span
                      className={cn(
                        "rounded-full border px-2.5 py-0.5 text-xs font-semibold",
                        COR_STATUS[j.status],
                      )}
                    >
                      {j.status}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    {j.cargos.length > 0 && (
                      <span className="inline-flex items-center gap-1">
                        <ShieldCheck className="size-3.5 text-gold" />
                        Cargos: {j.cargos.join(", ")}
                      </span>
                    )}
                    {j.setor && <span>· Setor: {j.setor}</span>}
                  </div>
                  <p className="text-xs text-muted-foreground">{j.detalhe}</p>
                </div>
                {j.playerId && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setHistoricoAbertoId(historicoAbertoId === j.playerId ? null : j.playerId!)
                    }
                  >
                    <History className="size-3.5" /> Histórico
                  </Button>
                )}
              </div>

              {historicoAbertoId === j.playerId && (
                <div className="mt-3 border-t pt-3">
                  {historico.isPending ? (
                    <p className="text-xs text-muted-foreground">Carregando histórico…</p>
                  ) : (historico.data ?? []).length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      Nenhum evento histórico registrado para este jogador.
                    </p>
                  ) : (
                    <ul className="space-y-1.5 text-xs">
                      {(historico.data ?? []).map((ev) => (
                        <li key={ev.id} className="flex flex-wrap gap-2">
                          <span className="font-mono text-muted-foreground">
                            {format(new Date(ev.created_at), "dd/MM/yyyy")}
                          </span>
                          <span className="font-semibold text-gold">{ev.event_type}</span>
                          {ev.details && (
                            <span className="text-muted-foreground">{ev.details}</span>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {novoRegistroAberto && (
        <NovoRegistroDialog
          actorId={acesso.user_id}
          onFechar={() => setNovoRegistroAberto(false)}
          onSalvo={() => void queryClient.invalidateQueries({ queryKey: ["consulta-jogadores"] })}
        />
      )}
    </div>
  );
}

function NovoRegistroDialog({
  actorId,
  onFechar,
  onSalvo,
}: {
  actorId: string;
  onFechar: () => void;
  onSalvo: () => void;
}) {
  const [nick, setNick] = useState("");
  const [status, setStatus] = useState<StatusJogador>("Ex-membro");
  const [cargos, setCargos] = useState("");
  const [motivo, setMotivo] = useState("");

  const salvar = useMutation({
    mutationFn: salvarRegistroJogador,
    onSuccess: () => {
      toast.success("Registro salvo!");
      onSalvo();
      onFechar();
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Erro ao salvar."),
  });

  function enviar(e: FormEvent) {
    e.preventDefault();
    if (!nick.trim()) return;
    salvar.mutate({
      nick,
      status,
      previous_ranks: cargos
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean),
      reason: motivo,
      recorded_by: actorId,
    });
  }

  return (
    <Dialog open onOpenChange={(a) => !a && onFechar()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl uppercase tracking-wide">
            Registrar jogador / banimento
          </DialogTitle>
          <DialogDescription>
            Mantenha o histórico de ex-membros e banidos acessível para toda a consulta da Berlin.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={enviar} className="grid gap-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="reg-nick">Nick</Label>
              <Input
                id="reg-nick"
                required
                maxLength={60}
                value={nick}
                onChange={(e) => setNick(e.target.value)}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="reg-status">Situação</Label>
              <Select value={status} onValueChange={(v) => setStatus(v as StatusJogador)}>
                <SelectTrigger id="reg-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Ativo">Ativo</SelectItem>
                  <SelectItem value="Ex-membro">Ex-membro</SelectItem>
                  <SelectItem value="Banido">Banido</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="reg-cargos">Cargos anteriores (separados por vírgula)</Label>
            <Input
              id="reg-cargos"
              placeholder="Ex.: Novato, Laranja"
              value={cargos}
              onChange={(e) => setCargos(e.target.value)}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="reg-motivo">Motivo / Observações</Label>
            <Textarea
              id="reg-motivo"
              rows={3}
              maxLength={1000}
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
            />
          </div>
          <DialogFooter className="gap-2">
            <Button type="button" variant="ghost" onClick={onFechar}>
              Cancelar
            </Button>
            <Button type="submit" disabled={salvar.isPending}>
              {salvar.isPending ? "Salvando…" : "Salvar registro"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
