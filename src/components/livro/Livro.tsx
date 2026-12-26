import { useMemo, useState, type ReactNode } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Lock,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  Trophy,
} from "lucide-react";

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
  ehLeituraApenas,
  podeEditarIntegrante,
  podeGerenciarCadastro,
  type AcessoLivro,
} from "@/lib/acesso";
import {
  CARGOS,
  METRICAS,
  SITUACOES,
  ehNovo,
  filtrarMembros,
  formatar,
  formatarBucks,
  ranking,
  resumo,
  rotuloSemana,
  setoresUnicos,
  type Cargo,
  type Metrica,
  type MembroSemana,
  type MembroValores,
  type Situacao,
} from "@/lib/livro";
import type { ResponsavelOpcao } from "@/lib/livro-dados";
import { cn } from "@/lib/utils";

import { MembroDialog } from "./MembroDialog";

interface Props {
  semana: string;
  semanaAtual: string;
  membros: MembroSemana[];
  acesso: AcessoLivro;
  responsaveis: ResponsavelOpcao[];
  aviso?: ReactNode;
  onSemana: (semana: string) => void;
  onAnterior: () => void;
  onProxima: () => void;
  onSalvar: (id: string | null, valores: MembroValores) => Promise<void> | void;
  onSituacao: (id: string, situacao: Situacao) => void;
  onRemover: (id: string) => void;
}

export const COR_SITUACAO: Record<Situacao, string> = {
  Pendente: "border-gold/40 bg-gold/10 text-gold",
  "Meta cumprida": "border-success/40 bg-success/10 text-success",
  Inativo: "border-border bg-muted text-muted-foreground",
};

const valorDe = (m: MembroSemana, metrica: Metrica) =>
  metrica === "bucks" ? formatarBucks(m.bucks) : formatar(m[metrica]);

export function Livro(props: Props) {
  const { semana, semanaAtual, membros, acesso, responsaveis } = props;
  const [busca, setBusca] = useState("");
  const [filtroSituacao, setFiltroSituacao] = useState<"Todos" | Situacao>("Todos");
  const [filtroCargo, setFiltroCargo] = useState<"Todos" | Cargo>("Todos");
  const [filtroSetor, setFiltroSetor] = useState("Todos");
  const [filtroResponsavel, setFiltroResponsavel] = useState("Todos");
  const [metrica, setMetrica] = useState<Metrica>("bucks");
  const [editando, setEditando] = useState<MembroSemana | "novo" | null>(null);
  const [removendo, setRemovendo] = useState<MembroSemana | null>(null);

  const podeAdicionar = podeGerenciarCadastro(acesso);
  const somenteLeitura = ehLeituraApenas(acesso);

  const nomesResponsaveis = useMemo(() => {
    const mapa = new Map<string, string>();
    for (const r of responsaveis) mapa.set(r.userId, r.rotulo);
    return mapa;
  }, [responsaveis]);

  const setores = useMemo(() => setoresUnicos(membros), [membros]);
  const numeros = useMemo(() => resumo(membros, semana), [membros, semana]);
  const podio = useMemo(() => ranking(membros, metrica).slice(0, 5), [membros, metrica]);
  const maior = podio[0]?.[metrica] ?? 0;

  const visiveis = useMemo(
    () =>
      filtrarMembros(membros, {
        busca,
        situacao: filtroSituacao,
        cargo: filtroCargo,
        setor: filtroSetor,
        responsavelId: filtroResponsavel,
      }),
    [membros, busca, filtroSituacao, filtroCargo, filtroSetor, filtroResponsavel],
  );

  const temFiltros =
    busca.trim() !== "" ||
    filtroSituacao !== "Todos" ||
    filtroCargo !== "Todos" ||
    filtroSetor !== "Todos" ||
    filtroResponsavel !== "Todos";

  function limparFiltros() {
    setBusca("");
    setFiltroSituacao("Todos");
    setFiltroCargo("Todos");
    setFiltroSetor("Todos");
    setFiltroResponsavel("Todos");
  }

  const seloSituacao = (m: MembroSemana) => {
    const podeEditar = podeEditarIntegrante(acesso, m.id);
    if (!podeEditar) {
      return (
        <span
          className={cn(
            "inline-flex h-8 items-center rounded-full border px-3 text-xs font-medium",
            COR_SITUACAO[m.situacao],
          )}
        >
          {m.situacao}
        </span>
      );
    }
    return (
      <Select value={m.situacao} onValueChange={(v) => props.onSituacao(m.id, v as Situacao)}>
        <SelectTrigger
          aria-label={`Situação da meta de ${m.nome}`}
          className={cn(
            "h-8 w-[9.5rem] rounded-full text-xs font-medium",
            COR_SITUACAO[m.situacao],
          )}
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
  };

  const botoes = (m: MembroSemana) => {
    const podeEditar = podeEditarIntegrante(acesso, m.id);
    const podeRemover = acesso.admin;
    if (!podeEditar && !podeRemover) return null;
    return (
      <div className="flex shrink-0 gap-1">
        {podeEditar && (
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Editar ${m.nome}`}
            onClick={() => setEditando(m)}
          >
            <Pencil className="size-4" />
          </Button>
        )}
        {podeRemover && (
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Remover ${m.nome}`}
            className="text-muted-foreground hover:text-destructive"
            onClick={() => setRemovendo(m)}
          >
            <Trash2 className="size-4" />
          </Button>
        )}
      </div>
    );
  };

  const identidade = (m: MembroSemana) => {
    const nomeResp = m.responsavelId ? nomesResponsaveis.get(m.responsavelId) : undefined;
    const ehMeu = acesso.member_id === m.id;
    return (
      <div className="min-w-0">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <span className="truncate font-medium">{m.nome}</span>
          {ehMeu && (
            <span className="shrink-0 rounded-sm border border-gold/40 bg-gold/10 px-1.5 py-0.5 font-mono text-[0.6rem] uppercase leading-none text-gold">
              Você
            </span>
          )}
          {ehNovo(m.entrada, semana) && (
            <span className="shrink-0 rounded-sm bg-primary px-1.5 py-0.5 font-display text-[0.65rem] font-semibold uppercase leading-none tracking-wider text-primary-foreground">
              Novo
            </span>
          )}
        </div>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
          <span className="uppercase tracking-wider">{m.cargo}</span>
          {m.setor && (
            <>
              <span>·</span>
              <span>{m.setor}</span>
            </>
          )}
          {nomeResp && (
            <>
              <span>·</span>
              <span>Resp.: {nomeResp}</span>
            </>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl font-bold uppercase tracking-wide sm:text-4xl">
            Caderno de <span className="text-gold">Produção</span>
          </h2>
          <p className="text-sm text-muted-foreground">
            Histórico semanal de produção, metas e ranking dos integrantes.
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1.5 text-xs text-muted-foreground">
          {somenteLeitura ? (
            <>
              <Lock className="size-3.5 text-gold" />
              <span>Modo somente leitura</span>
            </>
          ) : acesso.admin ? (
            <>
              <ShieldCheck className="size-3.5 text-success" />
              <span>Administração completa</span>
            </>
          ) : (
            <>
              <ShieldCheck className="size-3.5 text-gold" />
              <span>Edição dos seus integrantes ({acesso.editable_ids.length})</span>
            </>
          )}
        </div>
      </div>

      {props.aviso}

      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="icon"
          aria-label="Semana anterior"
          onClick={props.onAnterior}
        >
          <ChevronLeft className="size-4" />
        </Button>
        <div className="min-w-0 flex-1 rounded-md border bg-card px-4 py-2 text-center sm:flex-none sm:px-8">
          <p className="text-[0.65rem] uppercase tracking-[0.2em] text-muted-foreground">
            {semana === semanaAtual ? "Semana atual" : "Histórico semanal"}
          </p>
          <p className="truncate font-mono text-sm font-medium">{rotuloSemana(semana)}</p>
        </div>
        <Button variant="outline" size="icon" aria-label="Próxima semana" onClick={props.onProxima}>
          <ChevronRight className="size-4" />
        </Button>
        {semana !== semanaAtual && (
          <Button variant="ghost" size="sm" onClick={() => props.onSemana(semanaAtual)}>
            Semana atual
          </Button>
        )}
      </div>

      <section aria-label="Resumo da semana" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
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

      <section className="rounded-lg border bg-card p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="flex items-center gap-2 font-display text-2xl font-semibold uppercase tracking-wide">
            <Trophy className="size-5 text-gold" /> Ranking semanal
          </h3>
          <div
            className="flex rounded-md border p-0.5"
            role="group"
            aria-label="Ordenar ranking por"
          >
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
          <p className="mt-5 text-sm text-muted-foreground">
            Ninguém pontuou nesta semana ainda. Registre a produção dos integrantes para montar o
            ranking.
          </p>
        ) : (
          <ol className="mt-5 grid gap-3">
            {podio.map((m, i) => (
              <li
                key={m.id}
                className="grid grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-3"
              >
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
                      className={cn(
                        "h-full rounded-full transition-all duration-500 ease-out",
                        i === 0 ? "bg-gold" : "bg-primary",
                      )}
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

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display text-2xl font-semibold uppercase tracking-wide">
            Integrantes ({visiveis.length})
          </h3>
          <div className="flex flex-wrap gap-2">
            {temFiltros && (
              <Button variant="ghost" size="sm" onClick={limparFiltros}>
                <RotateCcw className="size-3.5" /> Limpar filtros
              </Button>
            )}
            {podeAdicionar && (
              <Button onClick={() => setEditando("novo")}>
                <Plus className="size-4" /> Adicionar integrante
              </Button>
            )}
          </div>
        </div>

        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative sm:col-span-2 lg:col-span-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              aria-label="Buscar integrante"
              placeholder="Buscar nick…"
              className="pl-9"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>
          <Select value={filtroCargo} onValueChange={(v) => setFiltroCargo(v as "Todos" | Cargo)}>
            <SelectTrigger aria-label="Filtrar por cargo">
              <SelectValue placeholder="Cargo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Todos">Todos os cargos</SelectItem>
              {CARGOS.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={filtroSituacao}
            onValueChange={(v) => setFiltroSituacao(v as "Todos" | Situacao)}
          >
            <SelectTrigger aria-label="Filtrar por situação">
              <SelectValue placeholder="Situação" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Todos">Todas as situações</SelectItem>
              {SITUACOES.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={filtroSetor} onValueChange={setFiltroSetor}>
            <SelectTrigger aria-label="Filtrar por setor">
              <SelectValue placeholder="Setor" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Todos">Todos os setores</SelectItem>
              {setores.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
              <SelectItem value="__sem_setor__">Sem setor</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filtroResponsavel} onValueChange={setFiltroResponsavel}>
            <SelectTrigger aria-label="Filtrar por responsável">
              <SelectValue placeholder="Responsável" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Todos">Todos os responsáveis</SelectItem>
              {responsaveis.map((r) => (
                <SelectItem key={r.userId} value={r.userId}>
                  {r.rotulo}
                </SelectItem>
              ))}
              <SelectItem value="__sem_responsavel__">Sem responsável</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {visiveis.length === 0 ? (
          <div className="rounded-lg border border-dashed p-8 text-center">
            <p className="font-medium">
              {membros.length === 0 ? "O caderno está em branco" : "Nenhum integrante encontrado"}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {membros.length === 0
                ? podeAdicionar
                  ? "Adicione o primeiro integrante para começar a acompanhar a semana."
                  : "Nenhum registro disponível para esta semana."
                : "Ajuste a busca ou limpe os filtros aplicados."}
            </p>
          </div>
        ) : (
          <>
            <ul className="grid gap-3 md:hidden">
              {visiveis.map((m) => (
                <li
                  key={m.id}
                  className={cn(
                    "rounded-lg border bg-card p-4",
                    acesso.member_id === m.id && "border-gold/50",
                  )}
                >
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
                  <div className="mt-3">{seloSituacao(m)}</div>
                </li>
              ))}
            </ul>

            <div className="hidden overflow-x-auto rounded-lg border bg-card md:block">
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
                    {!somenteLeitura && (
                      <th className="px-4 py-3">
                        <span className="sr-only">Ações</span>
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {visiveis.map((m) => (
                    <tr
                      key={m.id}
                      className={cn(
                        m.situacao === "Inativo" && "opacity-60",
                        acesso.member_id === m.id && "bg-gold/[0.04]",
                      )}
                    >
                      <td className="max-w-72 px-4 py-3">{identidade(m)}</td>
                      {METRICAS.map((x) => (
                        <td key={x.chave} className="px-4 py-3 text-right font-mono tabular-nums">
                          {valorDe(m, x.chave)}
                        </td>
                      ))}
                      <td className="px-4 py-3">{seloSituacao(m)}</td>
                      {!somenteLeitura && <td className="px-2 py-3">{botoes(m)}</td>}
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
          admin={acesso.admin}
          responsaveis={responsaveis}
          onFechar={() => setEditando(null)}
          onSalvar={(valores) => props.onSalvar(editando === "novo" ? null : editando.id, valores)}
        />
      )}

      <AlertDialog open={removendo !== null} onOpenChange={(a) => !a && setRemovendo(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover {removendo?.nome}?</AlertDialogTitle>
            <AlertDialogDescription>
              O integrante sai do caderno junto com a produção de todas as semanas. Para só pausar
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
          props.destaque && "text-gold",
        )}
      >
        {props.valor}
      </p>
      {props.detalhe && <p className="truncate text-xs text-muted-foreground">{props.detalhe}</p>}
      {props.barra !== undefined && (
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-success transition-all duration-500 ease-out"
            style={{ width: `${props.barra * 100}%` }}
          />
        </div>
      )}
    </div>
  );
}
