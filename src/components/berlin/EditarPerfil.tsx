
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { prepararAvatar, salvarPerfil } from "@/lib/perfil";

import { AvatarPerfil } from "./Avatar";

export function EditarPerfil({
  inicial,
  memberId,
}: {
  inicial: { nome: string; avatar: string };
  memberId?: string | null;
}) {
  const queryClient = useQueryClient();
  const [nome, setNome] = useState(inicial.nome);
  const [arquivo, setArquivo] = useState<File | null | undefined>(undefined);
  const [preview, setPreview] = useState(inicial.avatar);

  useEffect(() => {
    if (!arquivo) return;

    const url = URL.createObjectURL(arquivo);
    setPreview(url);

    return () => URL.revokeObjectURL(url);
  }, [arquivo]);

  const salvar = useMutation({
    mutationFn: async () => {
      if (!memberId) {
        throw new Error("Sua conta não está vinculada a um integrante.");
      }

      await salvarPerfil({
        nome,
        memberId,
        ...(arquivo !== undefined ? { avatar: arquivo } : {}),
      });
    },
    onSuccess: () => {
      toast.success("Perfil atualizado");
      void queryClient.invalidateQueries({ queryKey: ["meu-perfil"] });
      setArquivo(undefined);
    },
    onError: (erro) => {
      toast.error(
        erro instanceof Error ? erro.message : "Não foi possível salvar o perfil.",
      );
    },
  });

  async function escolher(e: ChangeEvent<HTMLInputElement>) {
    const selecionado = e.target.files?.[0];
    e.target.value = "";

    if (!selecionado) return;

    try {
      setArquivo(await prepararAvatar(selecionado));
    } catch (erro) {
      toast.error(
        erro instanceof Error ? erro.message : "Não foi possível abrir a imagem.",
      );
    }
  }

  function enviar(e: FormEvent) {
    e.preventDefault();
    salvar.mutate();
  }

  function removerFoto() {
    setArquivo(null);
    setPreview("");
  }

  return (
    <form onSubmit={enviar} className="space-y-4 rounded-xl border bg-card p-5 sm:p-6">
      <h3 className="font-display text-2xl font-semibold uppercase">
        Editar perfil
      </h3>

      <div className="flex flex-wrap items-center gap-4">
        <AvatarPerfil src={preview} className="size-24" />

        <div className="min-w-0 space-y-2">
          <Label htmlFor="perfil-foto">
            Foto do avatar (JPG, PNG ou WEBP)
          </Label>

          <Input
            id="perfil-foto"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => void escolher(e)}
          />

          {preview && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={removerFoto}
            >
              Remover foto
            </Button>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="perfil-nome">Apelido</Label>
        <Input
          id="perfil-nome"
          maxLength={32}
          value={nome}
          onChange={(e) => setNome(e.target.value)}
        />
      </div>

      <Button type="submit" disabled={salvar.isPending}>
        {salvar.isPending ? "Salvando…" : "Salvar perfil"}
      </Button>
    </form>
  );
}

