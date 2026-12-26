import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Trocar senha — Livro de Produção" },
      { name: "description", content: "Defina uma nova senha para entrar no Livro de Produção." },
      { property: "og:title", content: "Trocar senha — Livro de Produção" },
      {
        property: "og:description",
        content: "Defina uma nova senha para entrar no Livro de Produção.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: TrocarSenha,
});

function TrocarSenha() {
  const navigate = useNavigate();
  const [pronto, setPronto] = useState<boolean | null>(null);
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    const veioDoLink = window.location.hash.includes("type=recovery");
    const { data } = supabase.auth.onAuthStateChange((evento, sessao) => {
      if (evento === "PASSWORD_RECOVERY" || (veioDoLink && sessao)) setPronto(true);
      else if (evento === "INITIAL_SESSION" && !veioDoLink) setPronto(false);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setEnviando(true);
    const { error } = await supabase.auth.updateUser({ password: senha });
    setEnviando(false);
    if (error)
      return setErro(
        "Não foi possível trocar a senha. Use uma senha mais forte ou peça um novo link.",
      );
    toast.success("Senha trocada");
    await navigate({ to: "/livro" });
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-sm flex-col justify-center px-4 py-10">
      <h1 className="font-display text-4xl font-bold uppercase leading-none">Nova senha</h1>
      {pronto === false ? (
        <p className="mt-4 text-sm text-muted-foreground">
          Este link não é válido ou já expirou.{" "}
          <Link to="/auth" className="text-primary hover:underline">
            Voltar ao livro
          </Link>{" "}
          e pedir um novo em “Esqueci minha senha”.
        </p>
      ) : (
        <form onSubmit={enviar} className="mt-6 grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="nova-senha">Nova senha</Label>
            <Input
              id="nova-senha"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
            />
          </div>
          {erro && (
            <p role="alert" className="text-sm text-destructive">
              {erro}
            </p>
          )}
          <Button type="submit" disabled={enviando || !pronto}>
            {enviando ? "Salvando…" : "Salvar nova senha"}
          </Button>
        </form>
      )}
    </main>
  );
}
