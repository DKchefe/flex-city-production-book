import { useMemo, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Pencil, Plus, Search, Trash2, Trophy } from "lucide-react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  METRICAS,
  SITUACOES,
  ehNovo,
  formatar,
  formatarBucks,
  ranking,
  resumo,
  rotuloSemana,
  type Metrica,
  type MembroSemana,
  type MembroValores,
  type Situacao,
} from "@/lib/livro";
import { cn } from "@/lib/utils";

import { MembroDialog } from "./MembroDialog";

interface Props {
  semana: string;
  semanaAtual: string;
  membros: MembroSemana[];
  acoes?: ReactNode;
  aviso?: ReactNode;
  onSemana: (semana: string) => void;
  onAnterior: () => void;
  onProxima: () => void;
  onSalvar: (id: string | null, valores: MembroValores) => Promise<void> | void;
  onSituacao: (id: string, situacao: Situacao) => void;
  onRemover: (id: string) => void;
}

const COR_SITUACAO: Record<Situacao, string> = {
  Pendente: "border-gold/40 bg-gold/10 text-gold",
  "Meta cumprida": "border-primary/40 bg-primary/10 text-primary",
  Inativo: "border-border bg-muted text-muted-foreground",
};

const valorDe = (m: MembroSemana, metrica: Metrica) =>
  metrica === "bucks" ? formatarBucks(m.bucks) : formatar(m[metrica]);

export function Livro(props: Props) {
  const { semana, semanaAtual, membros } = props;
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState<"Todos" | Situacao>("Todos");
  const [metrica, setMetrica] = useState<Metrica>("bucks");
  const [editando, setEditando] = useState<MembroSemana | "novo" | null>(null);
  const [removendo, setRemovendo] = useState<MembroSemana | null>(null);

  const numeros = useMemo(() => resumo(membros, semana), [membros, semana]);
  const podio = useMemo(() => ranking(membros, metrica).slice(0, 5), [membros, metrica]);
  const maior = podio[0]?.[metrica] ?? 0;
  const visiveis = useMemo(() => {
    const termo = busca.trim().toLocaleLowerCase("pt-BR");
    return membros.filter(
      (m) =>
        (filtro === "Todos" || m.situacao === filtro) &&
        (!termo || m.nome.toLocaleLowerCase("pt-BR").includes(termo)),
    );
  }, [membros, busca, filtro]);

  const seletorSituacao = (m: MembroSemana) => (
    <Select value={m.situacao} onValueChange={(v) => props.onSituacao(m.id, v as Situacao)}>
      <SelectTrigger
        aria-label={`Situação da meta de ${m.nome}`}
        className={cn("h-8 w-[9.5rem] rounded-full text-xs font-medium", COR_SITUACAO[m.situacao])}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {SITUACOES.map((s) => (
          <SelectItem key={s} value={s}>
            {s}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );

  const botoes = (m: MembroSemana) => (
    <div className="flex shrink-0 gap-1">
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Editar ${m.nome}`}
        onClick={() => setEditando(m)}
      >
        <Pencil className="size-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Remover ${m.nome}`}
        className="text-muted-foreground hover:text-destructive"
        onClick={() => setRemovendo(m)}
      >
        <Trash2 className="size-4" />
      </Button>
    </div>
  );

  const identidade = (m: MembroSemana) => (
    <div className="min-w-0">
      <div className="flex min-w-0 items-center gap-2">
        <span className="truncate font-medium">{m.nome}</span>
        {ehNovo(m.entrada, semana) && (
          <span className="shrink-0 rounded-sm bg-primary px-1.5 py-0.5 font-display text-[0.65rem] font-semibold uppercase leading-none tracking-wider text-primary-foreground">
            Novo
          </span>
        )}
      </div>
      <span className="text-xs uppercase tracking-wider text-muted-foreground">{m.cargo}</span>
    </div>
  );

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-16 pt-6 sm:px-6">
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-primary">Flex City</p>
          <h1 className="font-display text-5xl font-bold uppercase leading-[0.9] tracking-tight sm:text-7xl">
            Livro de
            <br />
            Produção
          </h1>
        </div>
        {props.acoes}
      </header>

      {props.aviso}

      <div className="mt-6 flex items-center gap-2">
        <Button variant="outline" size="icon" aria-label="Semana anterior" onClick={props.onAnterior}>
          <ChevronLeft className="size-4" />
        </Button>
        <div className="min-w-0 flex-1 rounded-md border bg-card px-4 py-2 text-center sm:flex-none sm:px-8">
          <p className="text-[0.65rem] uppercase tracking-[0.2em] text-muted-foreground">
            {semana === semanaAtual ? "Semana atual" : "Semana"}
          </p>
          <p className="truncate font-mono text-sm font-medium">{rotuloSemana(semana)}</p>
        </div>
        <Button variant="outline" size="icon" aria-label="Próxima semana" onClick={props.onProxima}>
          <ChevronRight className="size-4" />
        </Button>
        {semana !== semanaAtual && (
          <Button variant="ghost" size="sm" onClick={() => props.onSemana(semanaAtual)}>
            Hoje
          </Button>
        )}
      </div>

      <section aria-label="Resumo da semana" className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Cartao
          rotulo="Integrantes"
          valor={formatar(numeros.total)}
          detalhe={
            numeros.novos > 0 ? `+${numeros.novos} nesta semana` : `${numeros.ativos} em atividade`
          }
        />
        <Cartao
          rotulo="Metas cumpridas"
          valor={`${numeros.metas}/${numeros.ativos}`}
          barra={numeros.ativos ? numeros.metas / numeros.ativos : 0}
        />
        <Cartao rotulo="Bucks da semana" valor={formatarBucks(numeros.bucks)} destaque />
        <Cartao rotulo="GP da semana" valor={formatar(numeros.gp)} />
      </section>

      <section className="mt-8 rounded-lg border bg-card p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 font-display text-2xl font-semibold uppercase tracking-wide">
            <Trophy className="size-5 text-gold" /> Ranking semanal
          </h2>
          <div className="flex rounded-md border p-0.5" role="group" aria-label="Ordenar ranking por">
            {METRICAS.map((m) => (
              <button
                key={m.chave}
                type="button"
                aria-pressed={metrica === m.chave}
                onClick={() => setMetrica(m.chave)}
                className={cn(
                  "rounded-sm px-2.5 py-1 text-xs font-medium transition-colors",
                  metrica === m.chave
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {m.rotulo}
              </button>
            ))}
          </div>
        </div>
        {podio.length === 0 ? (
          <p className="mt-6 text-sm text-muted-foreground">
            Ninguém pontuou nesta semana ainda. Registre a produção dos integrantes para montar o
            ranking.
          </p>
        ) : (
          <ol className="mt-5 grid gap-3">
            {podio.map((m, i) => (
              <li key={m.id} className="grid grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-3">
                <span
                  className={cn(
                    "font-display text-3xl font-bold leading-none",
                    i === 0 ? "text-gold" : "text-muted-foreground",
                  )}
                >
                  {i + 1}
                </span>
                <div className="min-w-0">
                  <div className="flex min-w-0 items-baseline gap-2">
                    <span className="truncate font-medium">{m.nome}</span>
                    <span className="shrink-0 text-xs uppercase tracking-wider text-muted-foreground">
                      {m.cargo}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                    <div
                      className={cn("h-full rounded-full", i === 0 ? "bg-gold" : "bg-primary")}
                      style={{ width: `${maior ? Math.max(4, (m[metrica] / maior) * 100) : 0}%` }}
                    />
                  </div>
                </div>
                <span className="font-mono text-sm font-medium tabular-nums">
                  {valorDe(m, metrica)}
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="mt-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-semibold uppercase tracking-wide">
            Integrantes
          </h2>
          <Button onClick={() => setEditando("novo")}>
            <Plus className="size-4" /> Adicionar integrante
          </Button>
        </div>
        <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              aria-label="Buscar integrante"
              placeholder="Buscar por nome"
              className="pl-9"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>
          <Select value={filtro} onValueChange={(v) => setFiltro(v as "Todos" | Situacao)}>
            <SelectTrigger aria-label="Filtrar por situação" className="w-[9.5rem]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Todos">Todos</SelectItem>
              {SITUACOES.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {visiveis.length === 0 ? (
          <div className="mt-4 rounded-lg border border-dashed p-8 text-center">
            <p className="font-medium">
              {membros.length === 0 ? "O livro está em branco" : "Nenhum integrante encontrado"}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {membros.length === 0
                ? "Adicione o primeiro integrante para começar a acompanhar a semana."
                : "Mude a busca ou o filtro de situação."}
            </p>
          </div>
        ) : (
          <>
            <ul className="mt-4 grid gap-3 md:hidden">
              {visiveis.map((m) => (
                <li key={m.id} className="rounded-lg border bg-card p-4">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                    {identidade(m)}
                    {botoes(m)}
                  </div>
                  <dl className="mt-3 grid grid-cols-4 gap-2 border-y py-3">
                    {METRICAS.map((x) => (
                      <div key={x.chave} className="min-w-0">
                        <dt className="truncate text-[0.65rem] uppercase tracking-wider text-muted-foreground">
                          {x.rotulo}
                        </dt>
                        <dd className="truncate font-mono text-sm tabular-nums">
                          {formatar(m[x.chave])}
                        </dd>
                      </div>
                    ))}
                  </dl>
                  <div className="mt-3">{seletorSituacao(m)}</div>
                </li>
              ))}
            </ul>

            <div className="mt-4 hidden overflow-x-auto rounded-lg border bg-card md:block">
              <table className="w-full text-sm">
                <thead className="border-b text-left text-xs uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-medium">Jogador</th>
                    {METRICAS.map((x) => (
                      <th key={x.chave} className="px-4 py-3 text-right font-medium">
                        {x.rotulo}
                      </th>
                    ))}
                    <th className="px-4 py-3 font-medium">Situação da meta</th>
                    <th className="px-4 py-3">
                      <span className="sr-only">Ações</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {visiveis.map((m) => (
                    <tr key={m.id} className={cn(m.situacao === "Inativo" && "opacity-60")}>
                      <td className="max-w-64 px-4 py-3">{identidade(m)}</td>
                      {METRICAS.map((x) => (
                        <td key={x.chave} className="px-4 py-3 text-right font-mono tabular-nums">
                          {valorDe(m, x.chave)}
                        </td>
                      ))}
                      <td className="px-4 py-3">{seletorSituacao(m)}</td>
                      <td className="px-2 py-3">{botoes(m)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {editando && (
        <MembroDialog
          membro={editando === "novo" ? null : editando}
          semana={semana}
          onFechar={() => setEditando(null)}
          onSalvar={(valores) => props.onSalvar(editando === "novo" ? null : editando.id, valores)}
        />
      )}

      <AlertDialog open={removendo !== null} onOpenChange={(a) => !a && setRemovendo(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover {removendo?.nome}?</AlertDialogTitle>
            <AlertDialogDescription>
              O integrante sai do livro junto com a produção de todas as semanas. Para só pausar
              alguém, marque a situação como Inativo.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (removendo) props.onRemover(removendo.id);
                setRemovendo(null);
              }}
            >
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Cartao(props: {
  rotulo: string;
  valor: string;
  detalhe?: string;
  barra?: number;
  destaque?: boolean;
}) {
  return (
    <div className="min-w-0 rounded-lg border bg-card p-4">
      <p className="truncate text-[0.65rem] uppercase tracking-[0.18em] text-muted-foreground">
        {props.rotulo}
      </p>
      <p
        className={cn(
          "mt-1 truncate font-display text-3xl font-bold leading-tight sm:text-4xl",
          props.destaque && "text-primary",
        )}
      >
        {props.valor}
      </p>
      {props.detalhe && <p className="truncate text-xs text-muted-foreground">{props.detalhe}</p>}
      {props.barra !== undefined && (
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-primary" style={{ width: `${props.barra * 100}%` }} />
        </div>
      )}
    </div>
  );
}
