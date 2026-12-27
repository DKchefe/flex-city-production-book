
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  ArrowLeft,
  File,
  Image as ImageIcon,
  Lock,
  MessageSquare,
  Paperclip,
  Plus,
  Send,
  Trash2,
  Unlock,
  Upload,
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
  moderarPostForum,
  removerComentarioForum,
  removerPostForum,
    buscarAnexosForum,
  enviarAnexoForum,
  removerAnexoForum,
  type AnexoForum,
  type CategoriaForum,
  type ComentarioForum,
  type PostForum,
} from "@/lib/berlin-modulos";

interface Props {
  acesso: AcessoLivro;
}

export function ForumTab({ acesso }: Props) {
  const queryClient = useQueryClient();

  const [categoriaAtiva, setCategoriaAtiva] = useState("todas");
  const [postAberto, setPostAberto] = useState<PostForum | null>(null);
  const [novoAberto, setNovoAberto] = useState(false);

  const forum = useQuery({
    queryKey: ["forum-berlin"],
    queryFn: buscarForum,
  });

  const categorias: CategoriaForum[] =
    forum.data?.categorias.length
      ? forum.data.categorias
      : [
          {
            id: "Geral",
            slug: "geral",
            name: "Geral",
            description: "",
            sort_order: 0,
          },
        ];

  const todosPosts = forum.data?.posts ?? [];

  const postsVisiveis =
    categoriaAtiva === "todas"
      ? todosPosts
      : todosPosts.filter((post) => post.category_id === categoriaAtiva);

  const nomesCategoria = new Map(
    categorias.map((categoria) => [categoria.id, categoria.name]),
  );

  const moderar = useMutation({
    mutationFn: moderarPostForum,
    onSuccess: () => {
      toast.success("Publicação atualizada.");
      void queryClient.invalidateQueries({ queryKey: ["forum-berlin"] });
      setPostAberto(null);
    },
    onError: (err) =>
      toast.error(err instanceof Error ? err.message : "Erro ao moderar."),
  });

  const excluirPost = useMutation({
    mutationFn: removerPostForum,
    onSuccess: () => {
      toast.success("Publicação removida.");
      setPostAberto(null);
      void queryClient.invalidateQueries({ queryKey: ["forum-berlin"] });
    },
    onError: (err) =>
      toast.error(err instanceof Error ? err.message : "Erro ao remover."),
  });

  if (postAberto) {
    return (
      <PostDetalhe
        post={postAberto}
        categoria={nomesCategoria.get(postAberto.category_id) ?? "Geral"}
        acesso={acesso}
        onVoltar={() => setPostAberto(null)}
        onModerar={(locked) =>
          moderar.mutate({ id: postAberto.id, locked })
        }
        onExcluir={() => {
          if (window.confirm("Deseja realmente excluir esta publicação?")) {
            excluirPost.mutate(postAberto.id);
          }
        }}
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
            Comunicados, discussões e informações da organização.
          </p>
        </div>

        <Button onClick={() => setNovoAberto(true)}>
          <Plus className="size-4" />
          Nova publicação
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setCategoriaAtiva("todas")}
          className={`rounded-full border px-3 py-1 text-xs font-medium ${
            categoriaAtiva === "todas"
              ? "border-primary bg-primary text-primary-foreground"
              : "bg-card text-muted-foreground"
          }`}
        >
          Todas
        </button>

        {categorias.map((categoria) => (
          <button
            key={categoria.id}
            type="button"
            onClick={() => setCategoriaAtiva(categoria.id)}
            className={`rounded-full border px-3 py-1 text-xs font-medium ${
              categoriaAtiva === categoria.id
                ? "border-primary bg-primary text-primary-foreground"
                : "bg-card text-muted-foreground"
            }`}
          >
            {categoria.name}
          </button>
        ))}
      </div>

      {forum.isPending ? (
        <p className="text-sm text-muted-foreground">
          Carregando publicações...
        </p>
      ) : forum.isError ? (
        <div className="rounded-xl border border-destructive/30 p-6 text-center">
          <p className="font-medium">Não foi possível carregar o Fórum.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {forum.error instanceof Error
              ? forum.error.message
              : "Verifique sua conexão e as permissões de acesso."}
          </p>
          <Button
            className="mt-4"
            variant="outline"
            onClick={() => void forum.refetch()}
          >
            Tentar novamente
          </Button>
        </div>
      ) : postsVisiveis.length === 0 ? (
        <div className="rounded-xl border border-dashed p-8 text-center">
          <MessageSquare className="mx-auto mb-3 size-8 text-muted-foreground" />
          <p className="font-medium">
            Nenhuma publicação encontrada.
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Seja o primeiro a compartilhar uma informação com a Berlin.
          </p>
        </div>
      ) : (
        <ul className="grid gap-3">
          {postsVisiveis.map((post) => (
            <li
              key={post.id}
              className="rounded-xl border bg-card p-5 transition-colors hover:border-gold/40"
            >
              <button
                type="button"
                onClick={() => setPostAberto(post)}
                className="w-full text-left"
              >
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  {post.locked && (
                    <span className="inline-flex items-center gap-1 rounded-full border bg-muted px-2 py-0.5 text-muted-foreground">
                      <Lock className="size-3" />
                      Trancado
                    </span>
                  )}

                  <span className="uppercase tracking-wider text-muted-foreground">
                    {nomesCategoria.get(post.category_id) ?? "Geral"}
                  </span>

                  <span className="text-muted-foreground">·</span>

                  <span className="font-mono text-muted-foreground">
                    {format(
                      new Date(post.created_at),
                      "dd/MM/yyyy HH:mm",
                      { locale: ptBR },
                    )}
                  </span>
                </div>

                <h3 className="mt-2 font-display text-2xl font-bold uppercase tracking-wide">
                  {post.title}
                </h3>

                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                  {post.body}
                </p>

                <span className="mt-3 inline-flex items-center gap-1.5 text-xs text-gold">
                  <MessageSquare className="size-3.5" />
                  Abrir discussão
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
          onCriado={() => {
            void queryClient.invalidateQueries({
              queryKey: ["forum-berlin"],
            });
          }}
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
  onModerar: (locked: boolean) => void;
  onExcluir: () => void;
}) {
  const queryClient = useQueryClient();
  const [texto, setTexto] = useState("");

  const comentarios = useQuery({
    queryKey: ["forum-comentarios", post.id],
    queryFn: () => buscarComentarios(post.id),
  });

  const enviar = useMutation({
    mutationFn: criarComentarioForum,
    onSuccess: () => {
      setTexto("");
      toast.success("Comentário enviado.");
      void queryClient.invalidateQueries({
        queryKey: ["forum-comentarios", post.id],
      });
    },
    onError: (err) =>
      toast.error(err instanceof Error ? err.message : "Erro ao comentar."),
  });

  const excluirComentario = useMutation({
    mutationFn: removerComentarioForum,
    onSuccess: () => {
      toast.success("Comentário removido.");
      void queryClient.invalidateQueries({
        queryKey: ["forum-comentarios", post.id],
      });
    },
    onError: (err) =>
      toast.error(err instanceof Error ? err.message : "Erro ao remover comentário."),
  });

  function submeter(e: FormEvent) {
    e.preventDefault();

    if (!texto.trim()) return;

    enviar.mutate({
      post_id: post.id,
      parent_id: null,
      author_id: acesso.user_id,
      body: texto,
    });
  }

  return (
    <div className="space-y-5">
      <Button variant="ghost" size="sm" onClick={onVoltar}>
        <ArrowLeft className="size-4" />
        Voltar ao fórum
      </Button>

      <article className="rounded-xl border bg-card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span className="uppercase tracking-wider text-gold">
                {categoria}
              </span>
              <span>·</span>
              <span className="font-mono">
                {format(
                  new Date(post.created_at),
                  "dd/MM/yyyy 'às' HH:mm",
                  { locale: ptBR },
                )}
              </span>
            </div>

            <h2 className="mt-1 font-display text-3xl font-bold uppercase tracking-wide">
              {post.title}
            </h2>
          </div>

          {(acesso.admin || post.author_id === acesso.user_id) && (
            <div className="flex gap-1">
              <Button
                variant="outline"
                size="icon"
                aria-label={post.locked ? "Destrancar" : "Trancar"}
                onClick={() => onModerar(!post.locked)}
              >
                {post.locked ? (
                  <Unlock className="size-4" />
                ) : (
                  <Lock className="size-4" />
                )}
              </Button>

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
                <AnexosForum
          topicId={post.id}
          userId={acesso.user_id}
          admin={acesso.admin}
          podeEnviar={!post.locked && (acesso.admin || post.author_id === acesso.user_id)}
        />
      </article>

      <section className="space-y-4 rounded-xl border bg-card p-5">
        <h3 className="font-display text-2xl font-bold uppercase tracking-wide">
          Comentários ({(comentarios.data ?? []).length})
        </h3>

        {comentarios.isPending ? (
          <p className="text-sm text-muted-foreground">
            Carregando comentários...
          </p>
        ) : comentarios.isError ? (
          <p className="text-sm text-destructive">
            Não foi possível carregar os comentários.
          </p>
        ) : comentarios.data.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Seja o primeiro a comentar.
          </p>
        ) : (
          <ul className="space-y-3">
            {comentarios.data.map((comentario: ComentarioForum) => (
              <li
                key={comentario.id}
                className="rounded-lg border bg-background/50 p-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="whitespace-pre-wrap text-sm">
                    {comentario.body}
                  </p>

                  {(acesso.admin ||
                    comentario.author_id === acesso.user_id) && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-7 text-muted-foreground hover:text-destructive"
                      aria-label="Excluir comentário"
                      onClick={() => {
                        if (
                          window.confirm(
                            "Deseja realmente excluir este comentário?",
                          )
                        ) {
                          excluirComentario.mutate(comentario.id);
                        }
                      }}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  )}
                </div>
                <AnexosForum
                  postId={comentario.id}
                  userId={acesso.user_id}
                  admin={acesso.admin}
                  podeEnviar={!post.locked && comentario.author_id === acesso.user_id}
                />
                <span className="mt-2 block font-mono text-[0.7rem] text-muted-foreground">
                  {format(
                    new Date(comentario.created_at),
                    "dd/MM/yyyy HH:mm",
                    { locale: ptBR },
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}

        {!post.locked ? (
          <form onSubmit={submeter} className="space-y-2 border-t pt-4">
            <div className="flex gap-2">
              <Input
                placeholder="Escreva um comentário..."
                value={texto}
                maxLength={2000}
                onChange={(e) => setTexto(e.target.value)}
              />

              <Button
                type="submit"
                disabled={enviar.isPending || !texto.trim()}
              >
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
  const [categoriaId, setCategoriaId] = useState(
    categorias[0]?.id ?? "Geral",
  );
  const [titulo, setTitulo] = useState("");
  const [corpo, setCorpo] = useState("");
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
      });

      toast.success("Publicação criada!");
      onCriado();
      onFechar();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Erro ao publicar.",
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
            Nova publicação
          </DialogTitle>

          <DialogDescription>
            Compartilhe avisos, dúvidas ou informações com a Berlin.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={enviar} className="grid gap-4">
          <div className="grid gap-1.5">
            <Label htmlFor="forum-categoria">Categoria</Label>

            <Select
              value={categoriaId}
              onValueChange={setCategoriaId}
            >
              <SelectTrigger id="forum-categoria">
                <SelectValue placeholder="Selecione uma categoria" />
              </SelectTrigger>

              <SelectContent>
                {categorias.map((categoria) => (
                  <SelectItem key={categoria.id} value={categoria.id}>
                    {categoria.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="forum-titulo">Título</Label>

            <Input
              id="forum-titulo"
              required
              maxLength={120}
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder="Título da publicação"
            />
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="forum-conteudo">Conteúdo</Label>

            <Textarea
              id="forum-conteudo"
              required
              rows={5}
              maxLength={4000}
              value={corpo}
              onChange={(e) => setCorpo(e.target.value)}
              placeholder="Escreva sua publicação..."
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
              {salvando ? "Publicando..." : "Publicar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
function AnexosForum({
  topicId,
  postId,
  userId,
  podeEnviar,
  admin,
}: {
  topicId?: string;
  postId?: string;
  userId: string;
  podeEnviar: boolean;
  admin: boolean;
}) {
  const queryClient = useQueryClient();

  const chave = postId
    ? ["forum-anexos-comentario", postId]
    : ["forum-anexos-topico", topicId];

  const anexos = useQuery({
    queryKey: chave,
    queryFn: () =>
      buscarAnexosForum(
        postId ? { post_id: postId } : topicId ? { topic_id: topicId } : {},
      ),
    enabled: Boolean(postId || topicId),
  });

  const enviar = useMutation({
    mutationFn: (arquivo: File) =>
      enviarAnexoForum({
        arquivo,
        ...(postId ? { post_id: postId } : topicId ? { topic_id: topicId } : {}),
      }),
    onSuccess: () => {
      toast.success("Arquivo enviado com sucesso.");
      void queryClient.invalidateQueries({ queryKey: chave });
    },
    onError: (erro) =>
      toast.error(
        erro instanceof Error ? erro.message : "Não foi possível enviar o arquivo.",
      ),
  });

  const remover = useMutation({
    mutationFn: removerAnexoForum,
    onSuccess: () => {
      toast.success("Anexo removido.");
      void queryClient.invalidateQueries({ queryKey: chave });
    },
    onError: (erro) =>
      toast.error(
        erro instanceof Error ? erro.message : "Não foi possível remover o anexo.",
      ),
  });

  function tamanhoArquivo(bytes: number) {
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(0)} KB`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  return (
    <div className="mt-3 space-y-3">
      {podeEnviar && (
        <div>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors hover:border-gold/50 hover:bg-muted">
            <Upload className="size-4" />
            {enviar.isPending ? "Enviando arquivo..." : "Adicionar imagem, arquivo ou áudio"}
            <input
              type="file"
              className="hidden"
              accept="image/jpeg,image/png,image/webp,image/gif,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.openxmlformats-officedocument.presentationml.presentation,text/plain,text/csv,application/zip,audio/mpeg,audio/wav,audio/ogg,audio/mp4,audio/webm,audio/x-m4a"
              disabled={enviar.isPending}
              onChange={(e) => {
                const arquivo = e.target.files?.[0];
                if (arquivo) enviar.mutate(arquivo);
                e.currentTarget.value = "";
              }}
            />
          </label>
          <p className="mt-1 text-[0.7rem] text-muted-foreground">
            Limite de 25 MB por arquivo.
          </p>
        </div>
      )}

      {anexos.isPending && (
        <p className="text-xs text-muted-foreground">Carregando anexos...</p>
      )}

      {anexos.isError && (
        <p className="text-xs text-destructive">
          Não foi possível carregar os anexos.
        </p>
      )}

      {(anexos.data ?? []).length > 0 && (
        <div className="grid gap-2 sm:grid-cols-2">
          {anexos.data?.map((anexo: AnexoForum) => (
            <div
              key={anexo.id}
              className="min-w-0 rounded-lg border bg-background p-3"
            >
              {anexo.mime_type.startsWith("image/") && anexo.url ? (
                <a href={anexo.url} target="_blank" rel="noreferrer">
                  <img
                    src={anexo.url}
                    alt={anexo.file_name}
                    className="mb-2 max-h-56 w-full rounded-md object-contain"
                  />
                </a>
              ) : anexo.mime_type.startsWith("audio/") && anexo.url ? (
                <div className="mb-2 space-y-2">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Paperclip className="size-4" />
                    Reprodução de áudio
                  </div>
                  <audio controls preload="none" className="w-full">
                    <source src={anexo.url} type={anexo.mime_type} />
                    Seu navegador não consegue reproduzir este áudio.
                  </audio>
                </div>
              ) : null}

              <div className="flex min-w-0 items-center gap-2">
                {anexo.mime_type.startsWith("image/") ? (
                  <ImageIcon className="size-4 shrink-0 text-gold" />
                ) : anexo.mime_type.startsWith("audio/") ? (
                  <Paperclip className="size-4 shrink-0 text-gold" />
                ) : (
                  <File className="size-4 shrink-0 text-gold" />
                )}

                <div className="min-w-0 flex-1">
                  {anexo.url ? (
                    <a
                      href={anexo.url}
                      target="_blank"
                      rel="noreferrer"
                      download={anexo.file_name}
                      className="block truncate text-xs font-medium hover:text-gold"
                    >
                      {anexo.file_name}
                    </a>
                  ) : (
                    <span className="block truncate text-xs font-medium">
                      {anexo.file_name}
                    </span>
                  )}
                  <span className="text-[0.7rem] text-muted-foreground">
                    {tamanhoArquivo(anexo.file_size)}
                  </span>
                </div>

                {(admin || anexo.uploaded_by === userId) && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-7 shrink-0 text-muted-foreground hover:text-destructive"
                    aria-label="Excluir anexo"
                    disabled={remover.isPending}
                    onClick={() => {
                      if (
                        window.confirm(
                          "Deseja realmente excluir este arquivo?",
                        )
                      ) {
                        remover.mutate(anexo.id);
                      }
                    }}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
