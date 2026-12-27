import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  Check,
  History,
  Link2,
  Megaphone,
  Plus,
  ShieldAlert,
  Target,
  Trash2,
  Unlink,
  X,
} from "lucide-react";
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
import {
  buscarComunicados,
  buscarMetasSemana,
  criarComunicado,
  ehTabelaPendente,
  removerComunicado,
  removerMetaIndividual,
  salvarMetaIndividual,
} from "@/lib/berlin-modulos";
import { rotuloSemana, type MembroSemana } from "@/lib/livro";
import { CATEGORIAS_META, type CategoriaMeta, type MetricaSincronizada } from "@/lib/metas";
import {
  analisarVinculo,
  buscarAuditoria,
  buscarIntegrantesParaVinculo,
  buscarSolicitacoes,
  buscarVinculos,
  retirarVinculo,
} from "@/lib/vinculos-dados";
import { cn } from "@/lib/utils";

import { SchemaPendenteBanner } from "./SchemaPendenteBanner";
import { GerenciadorPermissoesRecrutamento } from "./GerenciadorPermissoesRecrutamento";
interface Props {
  userIdAtual: string;
  semana: string;
  membros: MembroSemana[];
}

export function AdminTab({ userIdAtual, semana, membros }: Props) {
  const queryClient = useQueryClient();
  const [selecionado, setSelecionado] = useState<Record<string, string>>({});
  const [notas, setNotas] = useState<Record<string, string>>({});

  const solicitacoes = useQuery({
    queryKey: ["solicitacoes-vinculo"],
    queryFn: buscarSolicitacoes,
  });
  const integrantes = useQuery({
    queryKey: ["integrantes-vinculo"],
    queryFn: buscarIntegrantesParaVinculo,
  });
  const vinculos = useQuery({ queryKey: ["vinculos-ativos"], queryFn: buscarVinculos });
  const auditoria = useQuery({ queryKey: ["auditoria-admin"], queryFn: buscarAuditoria });

  const atualizarTudo = () => {
    void queryClient.invalidateQueries({ queryKey: ["solicitacoes-vinculo"] });
    void queryClient.invalidateQueries({ queryKey: ["vinculos-ativos"] });
    void queryClient.invalidateQueries({ queryKey: ["auditoria-admin"] });
    void queryClient.invalidateQueries({ queryKey: ["responsaveis"] });
    void queryClient.invalidateQueries({ queryKey: ["acesso"] });
  };

  const revisar = useMutation({
    mutationFn: analisarVinculo,
    onSuccess: (_d, vars) => {
      toast.success(vars.aprovar ? "Vínculo aprovado!" : "Solicitação recusada.");
      atualizarTudo();
    },
    onError: (err) =>
      toast.error(err instanceof Error ? err.message : "Não foi possível analisar a solicitação."),
  });

  const revogar = useMutation({
    mutationFn: retirarVinculo,
    onSuccess: () => {
      toast.success("Vínculo retirado.");
      atualizarTudo();
    },
    onError: (err) =>
      toast.error(err instanceof Error ? err.message : "Não foi possível retirar o vínculo."),
  });

  const pendentes = (solicitacoes.data ?? []).filter((s) => s.status === "Pendente");
  const idsVinculados = new Set((vinculos.data ?? []).map((v) => v.member_id));
  const integrantesLivres = (integrantes.data ?? []).filter((m) => !idsVinculados.has(m.id));
  const nomesMembros = new Map((integrantes.data ?? []).map((m) => [m.id, m.name]));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl font-bold uppercase tracking-wide sm:text-4xl">
          Administração <span className="text-gold">Berlin</span>
        </h2>
        <p className="text-sm text-muted-foreground">
          Aprovação de vínculos de contas, permissões ativas e trilha completa de auditoria.
        </p>
      </div>

      {/* Solicitações de vínculo */}
      <section className="rounded-xl border bg-card p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 font-display text-2xl font-bold uppercase tracking-wide">
            <Link2 className="size-5 text-gold" /> Solicitações de vínculo ({pendentes.length})
          </h3>
        </div>
        {solicitacoes.isPending ? (
          <p className="mt-3 text-sm text-muted-foreground">Carregando solicitações…</p>
        ) : solicitacoes.isError ? (
          <p className="mt-3 text-sm text-destructive">
            Não foi possível carregar as solicitações.
          </p>
        ) : pendentes.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">
            Nenhuma solicitação pendente no momento.
          </p>
        ) : (
          <ul className="mt-4 divide-y">
            {pendentes.map((s) => {
              const perfil = s.profiles as { email: string } | null;
              const escolha = selecionado[s.id] ?? "";
              return (
                <li
                  key={s.id}
                  className="grid gap-3 py-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end"
                >
                  <div className="space-y-2">
                    <div>
                      <p className="font-medium">
                        Nick solicitado: <span className="text-gold">{s.requested_nick}</span>
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Conta: {perfil?.email || s.user_id} ·{" "}
                        {format(new Date(s.created_at), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                      </p>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <Select
                        value={escolha}
                        onValueChange={(v) => setSelecionado((atual) => ({ ...atual, [s.id]: v }))}
                      >
                        <SelectTrigger aria-label={`Integrante para ${s.requested_nick}`}>
                          <SelectValue placeholder="Escolher integrante livre…" />
                        </SelectTrigger>
                        <SelectContent>
                          {integrantesLivres.map((m) => (
                            <SelectItem key={m.id} value={m.id}>
                              {m.name} ({m.rank})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Input
                        placeholder="Observação opcional"
                        value={notas[s.id] ?? ""}
                        onChange={(e) =>
                          setNotas((atual) => ({ ...atual, [s.id]: e.target.value }))
                        }
                      />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      disabled={!escolha || revisar.isPending}
                      onClick={() =>
                        revisar.mutate({
                          requestId: s.id,
                          memberId: escolha,
                          aprovar: true,
                          nota: notas[s.id] ?? "",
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
                          requestId: s.id,
                          memberId: null,
                          aprovar: false,
                          nota: notas[s.id] ?? "",
                        })
                      }
                    >
                      <X className="size-4" /> Recusar
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Vínculos ativos */}
      <section className="rounded-xl border bg-card p-5 sm:p-6">
        <h3 className="flex items-center gap-2 font-display text-2xl font-bold uppercase tracking-wide">
          <ShieldAlert className="size-5 text-gold" /> Contas vinculadas (
          {(vinculos.data ?? []).length})
        </h3>
        {vinculos.isPending ? (
          <p className="mt-3 text-sm text-muted-foreground">Carregando vínculos…</p>
        ) : vinculos.isError ? (
          <p className="mt-3 text-sm text-destructive">Não foi possível carregar os vínculos.</p>
        ) : (vinculos.data ?? []).length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">Nenhuma conta vinculada ainda.</p>
        ) : (
          <ul className="mt-4 divide-y">
            {(vinculos.data ?? []).map((v) => {
              const perfil = v.profiles as { email: string } | null;
              const membro = v.members as { name: string; rank: string } | null;
              const protegido = v.user_id === userIdAtual;
              return (
                <li
                  key={v.user_id}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">
                      {membro?.name ?? v.member_id}{" "}
                      <span className="text-xs uppercase tracking-wider text-gold">
                        ({membro?.rank ?? "—"})
                      </span>
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {perfil?.email || v.user_id}
                    </p>
                  </div>
                  {protegido ? (
                    <span className="text-xs text-muted-foreground">Sua conta</span>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={revogar.isPending}
                      onClick={() => revogar.mutate(v.user_id)}
                    >
                      <Unlink className="size-3.5" /> Retirar vínculo
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Configuração de Metas Semanais */}
      <GerenciadorMetasAdmin userIdAtual={userIdAtual} semana={semana} membros={membros} />
{/* Permissões do painel de recrutamento */}
<GerenciadorPermissoesRecrutamento />
      {/* Comunicados oficiais */}
      <GerenciadorComunicadosAdmin userIdAtual={userIdAtual} />

      {/* Auditoria administrativa */}
      <section className="rounded-xl border bg-card p-5 sm:p-6">
        <h3 className="flex items-center gap-2 font-display text-2xl font-bold uppercase tracking-wide">
          <History className="size-5 text-gold" /> Auditoria administrativa
        </h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Últimas 50 alterações registradas automaticamente pelo banco em produção e vínculos.
        </p>
        {auditoria.isPending ? (
          <p className="mt-3 text-sm text-muted-foreground">Carregando auditoria…</p>
        ) : auditoria.isError ? (
          <p className="mt-3 text-sm text-destructive">Não foi possível carregar a auditoria.</p>
        ) : (auditoria.data ?? []).length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">
            Nenhum evento de auditoria registrado ainda.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto rounded-lg border">
            <table className="w-full text-xs">
              <thead className="border-b bg-muted/40 text-left uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-medium">Data</th>
                  <th className="px-3 py-2 font-medium">Tipo</th>
                  <th className="px-3 py-2 font-medium">Ação</th>
                  <th className="px-3 py-2 font-medium">Integrante</th>
                  <th className="px-3 py-2 font-medium">Resumo da alteração</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {(auditoria.data ?? []).map((a) => (
                  <tr key={a.id} className="align-top">
                    <td className="whitespace-nowrap px-3 py-2 font-mono text-muted-foreground">
                      {format(new Date(a.created_at), "dd/MM HH:mm", { locale: ptBR })}
                    </td>
                    <td className="px-3 py-2 uppercase tracking-wider">{a.entity_type}</td>
                    <td className="px-3 py-2">
                      <span
                        className={cn(
                          "inline-flex rounded-full border px-2 py-0.5 font-medium",
                          a.action === "DELETE" ||
                            a.action === "Recusado" ||
                            a.action === "Retirado"
                            ? "border-destructive/40 bg-destructive/10 text-destructive"
                            : a.action === "INSERT" || a.action === "Aprovado"
                              ? "border-success/40 bg-success/10 text-success"
                              : "border-gold/40 bg-gold/10 text-gold",
                        )}
                      >
                        {a.action}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2">
                      {a.member_id
                        ? (nomesMembros.get(a.member_id) ?? a.member_id.slice(0, 8))
                        : "—"}
                    </td>
                    <td className="max-w-md px-3 py-2 font-mono text-[0.7rem] text-muted-foreground">
                      {resumirDiff(a.old_values, a.new_values)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function resumirDiff(oldValues: unknown, newValues: unknown): string {
  const campos = ["bucks", "gp", "deliveries", "services", "status", "note"];
  const antigo =
    oldValues && typeof oldValues === "object" ? (oldValues as Record<string, unknown>) : null;
  const novo =
    newValues && typeof newValues === "object" ? (newValues as Record<string, unknown>) : null;
  if (!antigo && !novo) return "—";
  const partes: string[] = [];
  for (const chave of campos) {
    const a = antigo?.[chave];
    const n = novo?.[chave];
    if (a !== n && (a !== undefined || n !== undefined)) {
      partes.push(
        a === undefined ? `${chave}: ${String(n)}` : `${chave}: ${String(a)} → ${String(n)}`,
      );
    }
  }
  return partes.length > 0 ? partes.join(" | ") : "Alteração registrada";
}

function GerenciadorMetasAdmin({
  userIdAtual,
  semana,
  membros,
}: {
  userIdAtual: string;
  semana: string;
  membros: MembroSemana[];
}) {
  const queryClient = useQueryClient();
  const [memberId, setMemberId] = useState(membros[0]?.id ?? "");
  const [titulo, setTitulo] = useState("");
  const [categoria, setCategoria] = useState<CategoriaMeta>("gp");
  const [metricKey, setMetricKey] = useState<MetricaSincronizada | "nenhuma">("gp");
  const [alvo, setAlvo] = useState("400");
  const [peso, setPeso] = useState("1");

  const metas = useQuery({
    queryKey: ["metas-semana", semana, "admin"],
    queryFn: () => buscarMetasSemana(semana),
  });
  const tabelaPendente = metas.isError && ehTabelaPendente(metas.error);

  const criar = useMutation({
    mutationFn: salvarMetaIndividual,
    onSuccess: () => {
      setTitulo("");
      toast.success("Meta criada para a semana!");
      void queryClient.invalidateQueries({ queryKey: ["metas-semana"] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Erro ao salvar meta."),
  });

  const remover = useMutation({
    mutationFn: removerMetaIndividual,
    onSuccess: () => {
      toast.success("Meta removida.");
      void queryClient.invalidateQueries({ queryKey: ["metas-semana"] });
    },
  });

  const nomesMembros = new Map(membros.map((m) => [m.id, m.nome]));

  function submeter(e: FormEvent) {
    e.preventDefault();
    const idAlvo = memberId || membros[0]?.id;
    const alvoNum = Number(alvo);
    const pesoNum = Number(peso);
    if (!idAlvo || !titulo.trim() || !Number.isFinite(alvoNum) || alvoNum <= 0) return;
    criar.mutate({
      member_id: idAlvo,
      week_start: semana,
      title: titulo,
      category: categoria,
      metric_key: metricKey === "nenhuma" ? null : metricKey,
      target_value: Math.round(alvoNum),
      current_value: 0,
      weight: Number.isFinite(pesoNum) && pesoNum > 0 ? pesoNum : 1,
      required: true,
      created_by: userIdAtual,
    });
  }

  return (
    <section className="rounded-xl border bg-card p-5 sm:p-6 space-y-4">
      <div>
        <h3 className="flex items-center gap-2 font-display text-2xl font-bold uppercase tracking-wide">
          <Target className="size-5 text-gold" /> Metas semanais ({rotuloSemana(semana)})
        </h3>
        <p className="text-xs text-muted-foreground">
          Configure metas de GP para Laranjas, atividades com pesos para Gerentes e checklists para
          Novatos.
        </p>
      </div>
      {tabelaPendente ? (
        <SchemaPendenteBanner
          modulo="Metas configuráveis"
          tabelas="member_goals, goal_templates, goal_weeks"
        />
      ) : (
        <>
          <form
            onSubmit={submeter}
            className="grid gap-3 rounded-lg border bg-background/50 p-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            <div className="grid gap-1">
              <Label htmlFor="mg-membro">Integrante</Label>
              <Select value={memberId || membros[0]?.id || ""} onValueChange={setMemberId}>
                <SelectTrigger id="mg-membro">
                  <SelectValue placeholder="Escolha…" />
                </SelectTrigger>
                <SelectContent>
                  {membros.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.nome} ({m.cargo})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1">
              <Label htmlFor="mg-titulo">Título da meta / atividade</Label>
              <Input
                id="mg-titulo"
                required
                placeholder="Ex.: Meta de GP / Rotas"
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
              />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="mg-cat">Categoria</Label>
              <Select value={categoria} onValueChange={(v) => setCategoria(v as CategoriaMeta)}>
                <SelectTrigger id="mg-cat">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIAS_META.map((c) => (
                    <SelectItem key={c.valor} value={c.valor}>
                      {c.rotulo}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1">
              <Label htmlFor="mg-sync">Sincronizar com Caderno</Label>
              <Select
                value={metricKey}
                onValueChange={(v) => setMetricKey(v as MetricaSincronizada | "nenhuma")}
              >
                <SelectTrigger id="mg-sync">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="gp">GP</SelectItem>
                  <SelectItem value="bucks">Bucks</SelectItem>
                  <SelectItem value="deliveries">Entregas</SelectItem>
                  <SelectItem value="services">Serviços</SelectItem>
                  <SelectItem value="nenhuma">Manual (validação)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1">
              <Label htmlFor="mg-alvo">Quantidade alvo</Label>
              <Input
                id="mg-alvo"
                type="number"
                min={1}
                required
                value={alvo}
                onChange={(e) => setAlvo(e.target.value)}
              />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="mg-peso">Peso</Label>
              <div className="flex gap-2">
                <Input
                  id="mg-peso"
                  type="number"
                  step="0.5"
                  min={0.5}
                  required
                  value={peso}
                  onChange={(e) => setPeso(e.target.value)}
                />
                <Button type="submit" disabled={criar.isPending || membros.length === 0}>
                  <Plus className="size-4" />
                </Button>
              </div>
            </div>
          </form>

          {(metas.data ?? []).length === 0 ? (
            <p className="text-xs text-muted-foreground">
              Nenhuma meta cadastrada para esta semana.
            </p>
          ) : (
            <ul className="divide-y rounded-lg border">
              {(metas.data ?? []).map((m) => (
                <li
                  key={m.id}
                  className="flex items-center justify-between gap-3 px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">
                      {nomesMembros.get(m.member_id) ?? "Integrante"} —{" "}
                      <span className="text-gold">{m.title}</span>
                    </p>
                    <p className="font-mono text-muted-foreground">
                      Alvo: {m.target_value} · Atual: {m.current_value} · Peso: {m.weight}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-7 text-muted-foreground hover:text-destructive"
                    onClick={() => remover.mutate(m.id)}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}

function GerenciadorComunicadosAdmin({ userIdAtual }: { userIdAtual: string }) {
  const queryClient = useQueryClient();
  const [titulo, setTitulo] = useState("");
  const [corpo, setCorpo] = useState("");
  const [fixar, setFixar] = useState(true);

  const comunicados = useQuery({
    queryKey: ["comunicados-berlin"],
    queryFn: () => buscarComunicados(10),
  });
  const tabelaPendente = comunicados.isError && ehTabelaPendente(comunicados.error);

  const publicar = useMutation({
    mutationFn: criarComunicado,
    onSuccess: () => {
      setTitulo("");
      setCorpo("");
      toast.success("Comunicado publicado!");
      void queryClient.invalidateQueries({ queryKey: ["comunicados-berlin"] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Erro ao publicar."),
  });

  const remover = useMutation({
    mutationFn: removerComunicado,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["comunicados-berlin"] }),
  });

  function submeter(e: FormEvent) {
    e.preventDefault();
    if (!titulo.trim() || !corpo.trim()) return;
    publicar.mutate({ title: titulo, body: corpo, pinned: fixar, author_id: userIdAtual });
  }

  return (
    <section className="rounded-xl border bg-card p-5 sm:p-6 space-y-4">
      <h3 className="flex items-center gap-2 font-display text-2xl font-bold uppercase tracking-wide">
        <Megaphone className="size-5 text-gold" /> Comunicados oficiais
      </h3>
      {tabelaPendente ? (
        <SchemaPendenteBanner modulo="Comunicados" tabelas="announcements" />
      ) : (
        <>
          <form onSubmit={submeter} className="grid gap-3 rounded-lg border bg-background/50 p-4">
            <Input
              placeholder="Título do comunicado"
              required
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
            />
            <Textarea
              rows={2}
              placeholder="Mensagem para toda a Berlin…"
              required
              value={corpo}
              onChange={(e) => setCorpo(e.target.value)}
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-xs text-muted-foreground">
                <input
                  type="checkbox"
                  checked={fixar}
                  onChange={(e) => setFixar(e.target.checked)}
                />
                Fixar no topo da aba Início
              </label>
              <Button type="submit" size="sm" disabled={publicar.isPending}>
                Publicar comunicado
              </Button>
            </div>
          </form>
          {(comunicados.data ?? []).length > 0 && (
            <ul className="divide-y rounded-lg border">
              {(comunicados.data ?? []).map((c) => (
                <li
                  key={c.id}
                  className="flex items-center justify-between gap-3 px-3 py-2 text-xs"
                >
                  <span className="truncate font-medium">{c.title}</span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-7 text-muted-foreground hover:text-destructive"
                    onClick={() => remover.mutate(c.id)}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
