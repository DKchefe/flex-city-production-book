import { useState, type FormEvent } from "react";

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
import {
  CARGOS,
  SITUACOES,
  rotuloSemana,
  type Cargo,
  type MembroSemana,
  type MembroValores,
  type Situacao,
} from "@/lib/livro";

const CAMPOS = [
  { chave: "bucks", rotulo: "Bucks produzidos" },
  { chave: "gp", rotulo: "GP conquistados" },
  { chave: "entregas", rotulo: "Entregas de negócios" },
  { chave: "servicos", rotulo: "Serviços realizados" },
] as const;
type Campo = (typeof CAMPOS)[number]["chave"];

const LIMITE = 1_000_000_000_000;

interface Props {
  membro: MembroSemana | null;
  semana: string;
  onFechar: () => void;
  onSalvar: (valores: MembroValores) => Promise<void> | void;
}

export function MembroDialog({ membro, semana, onFechar, onSalvar }: Props) {
  const [nome, setNome] = useState(membro?.nome ?? "");
  const [cargo, setCargo] = useState<Cargo>(membro?.cargo ?? "Novato");
  const [situacao, setSituacao] = useState<Situacao>(membro?.situacao ?? "Pendente");
  const [numeros, setNumeros] = useState<Record<Campo, string>>({
    bucks: String(membro?.bucks ?? 0),
    gp: String(membro?.gp ?? 0),
    entregas: String(membro?.entregas ?? 0),
    servicos: String(membro?.servicos ?? 0),
  });
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    const nomeLimpo = nome.trim();
    if (!nomeLimpo) return setErro("Informe o nome do jogador.");
    if (nomeLimpo.length > 60) return setErro("O nome pode ter no máximo 60 caracteres.");
    const lidos = { bucks: 0, gp: 0, entregas: 0, servicos: 0 };
    for (const campo of CAMPOS) {
      const n = Number(numeros[campo.chave].trim() || "0");
      if (!Number.isInteger(n) || n < 0 || n > LIMITE) {
        return setErro(`${campo.rotulo}: use um número inteiro, sem sinais.`);
      }
      lidos[campo.chave] = n;
    }
    setErro(null);
    setSalvando(true);
    try {
      await onSalvar({ nome: nomeLimpo, cargo, situacao, ...lidos });
      onFechar();
    } catch {
      setErro("Não foi possível salvar. Tente de novo.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Dialog open onOpenChange={(aberto) => !aberto && onFechar()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl uppercase tracking-wide">
            {membro ? "Editar integrante" : "Novo integrante"}
          </DialogTitle>
          <DialogDescription>Produção da semana de {rotuloSemana(semana)}.</DialogDescription>
        </DialogHeader>
        <form onSubmit={enviar} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="nome">Nome do jogador</Label>
            <Input
              id="nome"
              value={nome}
              maxLength={60}
              autoComplete="off"
              onChange={(e) => setNome(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="cargo">Cargo</Label>
              <Select value={cargo} onValueChange={(v) => setCargo(v as Cargo)}>
                <SelectTrigger id="cargo" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CARGOS.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="situacao">Situação da meta</Label>
              <Select value={situacao} onValueChange={(v) => setSituacao(v as Situacao)}>
                <SelectTrigger id="situacao" className="w-full">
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
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {CAMPOS.map((campo) => (
              <div key={campo.chave} className="grid gap-2">
                <Label htmlFor={campo.chave}>{campo.rotulo}</Label>
                <Input
                  id={campo.chave}
                  inputMode="numeric"
                  className="font-mono"
                  value={numeros[campo.chave]}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) =>
                    setNumeros((atual) => ({ ...atual, [campo.chave]: e.target.value }))
                  }
                />
              </div>
            ))}
          </div>
          {erro && (
            <p role="alert" className="text-sm text-destructive">
              {erro}
            </p>
          )}
          <DialogFooter className="gap-2">
            <Button type="button" variant="ghost" onClick={onFechar}>
              Cancelar
            </Button>
            <Button type="submit" disabled={salvando}>
              {salvando ? "Salvando…" : membro ? "Salvar alterações" : "Adicionar integrante"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
