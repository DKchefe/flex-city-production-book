import { useState, type FormEvent } from "react";
import { CheckCircle2, Link2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { vincularDiscord } from "@/lib/discord-vinculo";

export function DiscordTab() {
  const [code, setCode] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [vinculado, setVinculado] = useState(false);

  async function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const valor = code.trim().toUpperCase();

    if (!/^[A-Z0-9]{8}$/.test(valor)) {
      toast.error("Digite o código de 8 caracteres recebido no Discord.");
      return;
    }

    setEnviando(true);
    try {
      const resultado = await vincularDiscord({ data: { code: valor } });

      if (resultado === "success") {
        setVinculado(true);
        setCode("");
        toast.success("Sua conta Discord foi vinculada à Berlin!");
      } else if (resultado === "already_linked") {
        toast.error("Esta conta do site ou Discord já está vinculada.");
      } else {
        toast.error("Código inválido, expirado ou já utilizado. Gere outro no Discord.");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível concluir o vínculo.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-gold">
          Berlin · Integrações
        </p>
        <h2 className="mt-2 font-display text-3xl font-bold uppercase tracking-wide sm:text-4xl">
          Discord <span className="text-gold">Berlin</span>
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Conecte sua conta do Discord à sua conta da Central Berlin.
        </p>
      </div>

      <section className="rounded-xl border bg-card p-5 sm:p-6">
        {vinculado ? (
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 size-6 shrink-0 text-emerald-500" />
            <div>
              <h3 className="font-display text-xl font-bold uppercase">Conta vinculada</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Sua conta Discord foi conectada com sucesso à sua conta da Berlin.
              </p>
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-gold/30 bg-gold/10">
                <ShieldCheck className="size-5 text-gold" />
              </div>
              <div>
                <h3 className="font-display text-xl font-bold uppercase">Vincular minha conta</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  No Discord da Berlin, utilize o comando <strong>/vincular</strong>. O bot enviará
                  um código temporário por mensagem privada.
                </p>
              </div>
            </div>

            <form onSubmit={enviar} className="mt-6 space-y-3">
              <label htmlFor="berlin-discord-code" className="text-sm font-medium">
                Código de vinculação
              </label>
              <Input
                id="berlin-discord-code"
                autoComplete="one-time-code"
                autoCapitalize="characters"
                maxLength={8}
                placeholder="Ex.: A2BC3D4E"
                className="h-12 text-center font-mono text-lg uppercase tracking-[0.3em]"
                value={code}
                onChange={(event) => setCode(event.target.value.replace(/[^a-zA-Z0-9]/g, "").slice(0, 8).toUpperCase())}
                disabled={enviando}
              />
              <Button type="submit" className="w-full" disabled={enviando || code.length !== 8}>
                <Link2 className="size-4" />
                {enviando ? "Validando código…" : "Vincular conta Discord"}
              </Button>
              <p className="text-xs text-muted-foreground">
                O código expira em 10 minutos e só pode ser utilizado uma vez.
              </p>
            </form>
          </>
        )}
      </section>
    </div>
  );
}
