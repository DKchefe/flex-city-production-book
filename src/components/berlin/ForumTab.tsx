import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  ArrowLeft,
  Lock,
  MessageSquare,
  Pin,
  Plus,
  Send,
  Trash2,
  Unlock,
} from "lucide-react";
import { useState, type FormEvent } from "react";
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
  buscarComentarios,
  buscarForum,
  criarComentarioForum,
  criarPostForum,
  ehTabelaPendente,
  moderarPostForum,
  removerComentarioForum,
  removerPostForum,
  type CategoriaForum,
  type ComentarioForum,
  type PostForum,
} from "@/lib/berlin-modulos";
import { cn } from "@/lib/utils";

import { SchemaPendenteBanner } from "./SchemaPendenteBanner";

interface Props {
  acesso: AcessoLivro;
}

export function ForumTab({ acesso }: Props) {
  const queryClient = useQueryClient();
  const [categoriaAtiva, setCategoriaAtiva] = useState("todas");
  const [postAberto, setPostAberto] = useState<PostForum | null>(null);
  const [novoAberto, setNovoAberto] = useState(false);

  const forum = useQuery({ queryKey: ["forum-berlin"], queryFn: buscarForum });
  const tabelaPendente = forum.isError && ehTabelaPendente(forum.error);

  const categorias = forum.data?.categorias ?? [];
  const todosPosts = forum.data?.posts ?? [];
  const postsVisiveis =
    categoriaAtiva === "todas"
      ? todosPosts
      : todosPosts.filter((p) => p.category_id === categoriaAtiva);

  const nomesCategoria = new Map(categorias.map((c) => [c.id, c.name]));

  const moderar = useMutation({
    mutationFn: moderarPostForum,
    onSuccess: () => {
      toast.success("Publicação atualizada.");
      void queryClient.invalidateQueries({ queryKey: ["forum-berlin"] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Erro ao moderar."),
  });

  const excluirPost = useMutation({
    mutationFn: removerPostForum,
    onSuccess: () => {
      toast.success("Publicação removida.");
      setPostAberto(null);
      void queryClient.invalidateQueries({ queryKey: ["forum-berlin"] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Erro ao remover."),
  });

  if (postAberto) {
    return (
      <PostDetalhe
        post={postAberto}
        categoria={nomesCategoria.get(postAberto.category_id) ?? "Geral"}
        acesso={acesso}
        onVoltar={() => setPostAberto(null)}
        onModerar={(patch) => moderar.mutate({ id: postAberto.id, ...patch })}
        onExcluir={() => excluirPost.mutate(postAberto.id)}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl font-bold uppercase tracking-wide sm:text-4xl">
            Fórum <span className="text-gold">Berlin</span>
          </h2>
          <p className="text-sm text-muted-foreground">
            Comunicados fixados, categorias, discussões, respostas e moderação administrativa.
          </p>
        </div>
        {!tabelaPendente && categorias.length > 0 && (
          <Button onClick={() => setNovoAberto(true)}>
            <Plus className="size-4" /> Nova publicação
          </Button>
        )}
      </div>

      {tabelaPendente && (
        <SchemaPendenteBanner
          modulo="Fórum e Moderação"
          tabelas="forum_categories, forum_posts, forum_comments"
        />
      )}

      {categorias.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCategoriaAtiva("todas")}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
              categoriaAtiva === "todas"
                ? "border-primary bg-primary text-primary-foreground"
                : "bg-card text-muted-foreground hover:text-foreground",
            )}
          >
            Todas
          </button>
          {categorias.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategoriaAtiva(c.id)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                categoriaAtiva === c.id
                  ? "border-primary bg-primary text-primary-foreground"
                  : "bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              {c.name}
            </button>
          ))}
        </div>
      )}

      {forum.isPending ? (
        <p className="text-sm text-muted-foreground">Carregando publicações…</p>
      ) : postsVisiveis.length === 0 ? (
        <div className="rounded-xl border border-dashed p-8 text-center">
          <p className="font-medium">
            {tabelaPendente
              ? "Aguardando ativação das tabelas do fórum"
              : "Nenhuma publicação encontrada nesta categoria"}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Comunicados fixados e tópicos criados pelos integrantes aparecerão aqui.
          </p>
        </div>
      ) : (
        <ul className="grid gap-3">
          {postsVisiveis.map((post) => (
            <li
              key={post.id}
              className={cn(
                "rounded-xl border bg-card p-5 transition-colors hover:border-gold/40",
                post.pinned && "border-gold/45 bg-gold/[0.04]",
              )}
            >
              <button
                type="button"
                onClick={() => setPostAberto(post)}
                className="w-full text-left"
              >
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  {post.pinned && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-gold/40 bg-gold/15 px-2 py-0.5 font-semibold text-gold">
                      <Pin className="size-3" /> Fixado
                    </span>
                  )}
                  {post.locked && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted px-2 py-0.5 text-muted-foreground">
                      <Lock className="size-3" /> Trancado
                    </span>
                  )}
                  <span className="uppercase tracking-wider text-muted-foreground">
                    {nomesCategoria.get(post.category_id) ?? "Geral"}
                  </span>
                  <span className="text-muted-foreground">·</span>
                  <span className="font-mono text-muted-foreground">
                    {format(new Date(post.created_at), "dd/MM/yyyy HH:mm", { locale: ptBR })}
                  </span>
                </div>
                <h3 className="mt-2 font-display text-2xl font-bold uppercase tracking-wide">
                  {post.title}
                </h3>
                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{post.body}</p>
                <span className="mt-3 inline-flex items-center gap-1.5 text-xs text-gold">
                  <MessageSquare className="size-3.5" /> Abrir discussão
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {novoAberto && (
        <NovoPostDialog
          categorias={categorias}
          acesso={acesso}
          onFechar={() => setNovoAberto(false)}
          onCriado={() => void queryClient.invalidateQueries({ queryKey: ["forum-berlin"] })}
        />
      )}
    </div>
  );
}

function PostDetalhe({
  post,
  categoria,
  acesso,
  onVoltar,
  onModerar,
  onExcluir,
}: {
  post: PostForum;
  categoria: string;
  acesso: AcessoLivro;
  onVoltar: () => void;
  onModerar: (patch: { pinned?: boolean; locked?: boolean }) => void;
  onExcluir: () => void;
}) {
  const queryClient = useQueryClient();
  const [texto, setTexto] = useState("");
  const [respondendoId, setRespondendoId] = useState<string | null>(null);

  const comentarios = useQuery({
    queryKey: ["forum-comentarios", post.id],
    queryFn: () => buscarComentarios(post.id),
  });

  const enviar = useMutation({
    mutationFn: criarComentarioForum,
    onSuccess: () => {
      setTexto("");
      setRespondendoId(null);
      void queryClient.invalidateQueries({ queryKey: ["forum-comentarios", post.id] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Erro ao comentar."),
  });

  const excluirComentario = useMutation({
    mutationFn: removerComentarioForum,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["forum-comentarios", post.id] }),
  });

  const raizes = (comentarios.data ?? []).filter((c) => !c.parent_id);
  const respostasDe = (id: string): ComentarioForum[] =>
    (comentarios.data ?? []).filter((c) => c.parent_id === id);

  function submeter(e: FormEvent) {
    e.preventDefault();
    if (!texto.trim()) return;
    enviar.mutate({
      post_id: post.id,
      parent_id: respondendoId,
      author_id: acesso.user_id,
      body: texto,
    });
  }

  return (
    <div className="space-y-5">
      <Button variant="ghost" size="sm" onClick={onVoltar}>
        <ArrowLeft className="size-4" /> Voltar ao fórum
      </Button>

      <article className="rounded-xl border bg-card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span className="uppercase tracking-wider text-gold">{categoria}</span>
              <span>·</span>
              <span className="font-mono">
                {format(new Date(post.created_at), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
              </span>
            </div>
            <h2 className="mt-1 font-display text-3xl font-bold uppercase tracking-wide">
              {post.title}
            </h2>
          </div>
          {(acesso.admin || post.author_id === acesso.user_id) && (
            <div className="flex gap-1">
              {acesso.admin && (
                <>
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label={post.pinned ? "Desafixar" : "Fixar"}
                    onClick={() => onModerar({ pinned: !post.pinned })}
                  >
                    <Pin className={cn("size-4", post.pinned && "text-gold")} />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label={post.locked ? "Destrancar" : "Trancar"}
                    onClick={() => onModerar({ locked: !post.locked })}
                  >
                    {post.locked ? <Unlock className="size-4" /> : <Lock className="size-4" />}
                  </Button>
                </>
              )}
              <Button
                variant="outline"
                size="icon"
                aria-label="Excluir publicação"
                className="text-muted-foreground hover:text-destructive"
                onClick={onExcluir}
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          )}
        </div>
        <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
          {post.body}
        </p>
      </article>

      <section className="space-y-4 rounded-xl border bg-card p-5">
        <h3 className="font-display text-2xl font-bold uppercase tracking-wide">
          Comentários ({(comentarios.data ?? []).length})
        </h3>
        {raizes.length === 0 ? (
          <p className="text-sm text-muted-foreground">Seja o primeiro a comentar.</p>
        ) : (
          <ul className="space-y-3">
            {raizes.map((c) => (
              <li key={c.id} className="rounded-lg border bg-background/50 p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <p className="whitespace-pre-wrap text-sm">{c.body}</p>
                  {(acesso.admin || c.author_id === acesso.user_id) && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-7 text-muted-foreground hover:text-destructive"
                      onClick={() => excluirComentario.mutate(c.id)}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  )}
                </div>
                <div className="mt-2 flex items-center gap-3 text-[0.7rem] text-muted-foreground">
                  <span className="font-mono">
                    {format(new Date(c.created_at), "dd/MM HH:mm", { locale: ptBR })}
                  </span>
                  {!post.locked && (
                    <button
                      type="button"
                      className="text-gold hover:underline"
                      onClick={() => setRespondendoId(c.id)}
                    >
                      Responder
                    </button>
                  )}
                </div>
                {respostasDe(c.id).length > 0 && (
                  <ul className="mt-3 space-y-2 border-l-2 border-gold/30 pl-3">
                    {respostasDe(c.id).map((r) => (
                      <li key={r.id} className="text-sm">
                        <p className="whitespace-pre-wrap">{r.body}</p>
                        <span className="font-mono text-[0.65rem] text-muted-foreground">
                          {format(new Date(r.created_at), "dd/MM HH:mm", { locale: ptBR })}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        )}

        {!post.locked ? (
          <form onSubmit={submeter} className="space-y-2 border-t pt-4">
            {respondendoId && (
              <div className="flex items-center justify-between text-xs text-gold">
                <span>Respondendo a um comentário</span>
                <button
                  type="button"
                  className="underline"
                  onClick={() => setRespondendoId(null)}
                >
                  Cancelar resposta
                </button>
              </div>
            )}
            <div className="flex gap-2">
              <Input
                placeholder="Escreva um comentário…"
                value={texto}
                maxLength={2000}
                onChange={(e) => setTexto(e.target.value)}
              />
              <Button type="submit" disabled={enviar.isPending || !texto.trim()}>
                <Send className="size-4" />
              </Button>
            </div>
          </form>
        ) : (
          <p className="border-t pt-3 text-xs text-muted-foreground">
            Esta publicação está trancada para novos comentários.
          </p>
        )}
      </section>
    </div>
  );
}

function NovoPostDialog({
  categorias,
  acesso,
  onFechar,
  onCriado,
}: {
  categorias: CategoriaForum[];
  acesso: AcessoLivro;
  onFechar: () => void;
  onCriado: () => void;
}) {
  const [categoriaId, setCategoriaId] = useState(categorias[0]?.id ?? "");
  const [titulo, setTitulo] = useState("");
  const [corpo, setCorpo] = useState("");
  const [fixar, setFixar] = useState(false);
  const [salvando, setSalvando] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (!categoriaId || !titulo.trim() || !corpo.trim()) return;
    setSalvando(true);
    try {
      await criarPostForum({
        category_id: categoriaId,
        author_id: acesso.user_id,
        title: titulo,
        body: corpo,
        pinned: acesso.admin && fixar,
      });
      toast.success("Publicação criada!");
      onCriado();
      onFechar();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao publicar.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Dialog open onOpenChange={(a) => !a && onFechar()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl uppercase tracking-wide">
            Nova publicação
          </DialogTitle>
          <DialogDescription>Compartilhe avisos, dúvidas ou estratégias com a Berlin.</DialogDescription>
        </DialogHeader>
        <form onSubmit={enviar} className="grid gap-4">
          <div className="grid gap-1.5">
            <Label htmlFor="fp-cat">Categoria</Label>
            <Select value={categoriaId} onValueChange={setCategoriaId}>
              <SelectTrigger id="fp-cat">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {categorias.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="fp-tit">Título</Label>
            <Input
              id="fp-tit"
              required
              maxLength={120}
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="fp-body">Conteúdo</Label>
            <Textarea
              id="fp-body"
              required
              rows={5}
              maxLength={4000}
              value={corpo}
              onChange={(e) => setCorpo(e.target.value)}
            />
          </div>
          {acesso.admin && (
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              <input
                type="checkbox"
                checked={fixar}
                onChange={(e) => setFixar(e.target.checked)}
              />
              Fixar esta publicação no topo (comunicado)
            </label>
          )}
          <DialogFooter className="gap-2">
            <Button type="button" variant="ghost" onClick={onFechar}>
              Cancelar
            </Button>
            <Button type="submit" disabled={salvando}>
              {salvando ? "Publicando…" : "Publicar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
