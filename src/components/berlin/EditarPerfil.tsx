import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { prepararAvatar, salvarPerfil } from "@/lib/perfil";

import { AvatarPerfil } from "./Avatar";

export function EditarPerfil({ inicial }: { inicial: { nome: string; avatar: string } }) {
  const queryClient = useQueryClient();
  const [nome, setNome] = useState(inicial.nome);
  const [avatar, setAvatar] = useState(inicial.avatar);

  const salvar = useMutation({
    mutationFn: salvarPerfil,
    onSuccess: () => {
      toast.success("Perfil atualizado");
      void queryClient.invalidateQueries({ queryKey: ["meu-perfil"] });
    },
    onError: () => toast.error("Não foi possível salvar o perfil."),
  });

  async function escolher(e: ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0];
    e.target.value = "";
    if (!arquivo) return;
    try {
      setAvatar(await prepararAvatar(arquivo));
    } catch (erro) {
      toast.error(erro instanceof Error ? erro.message : "Não foi possível abrir a imagem.");
    }
  }

  function enviar(e: FormEvent) {
    e.preventDefault();
    salvar.mutate({ nome, avatar });
  }

  return (
    <form onSubmit={enviar} className="space-y-4 rounded-xl border bg-card p-5 sm:p-6">
      <h3 className="font-display text-2xl font-semibold uppercase">Editar perfil</h3>
      <div className="flex flex-wrap items-center gap-4">
        <AvatarPerfil src={avatar} className="size-24" />
        <div className="min-w-0 space-y-2">
          <Label htmlFor="perfil-foto">Foto do avatar (JPG, PNG ou WEBP)</Label>
          <Input
            id="perfil-foto"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => void escolher(e)}
          />
          {avatar && (
            <Button type="button" variant="ghost" size="sm" onClick={() => setAvatar("")}>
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
