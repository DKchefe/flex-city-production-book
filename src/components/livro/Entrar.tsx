import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";

type Modo = "entrar" | "criar" | "recuperar";

const TEXTOS: Record<Modo, { titulo: string; botao: string }> = {
  entrar: { titulo: "Entrar na central", botao: "Entrar" },
  criar: { titulo: "Criar conta Berlin", botao: "Criar conta" },
  recuperar: { titulo: "Recuperar senha", botao: "Enviar link" },
};

export function Entrar() {
  const [modo, setModo] = useState<Modo>("entrar");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [aviso, setAviso] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  function trocar(novo: Modo) {
    setModo(novo);
    setErro(null);
    setAviso(null);
  }

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setAviso(null);
    setEnviando(true);
    try {
      if (modo === "entrar") {
        const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
        if (error) setErro("E-mail ou senha incorretos, ou o e-mail ainda não foi confirmado.");
      } else if (modo === "criar") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password: senha,
          options: { emailRedirectTo: `${window.location.origin}/auth` },
        });
        if (error)
          setErro("Não foi possível criar a conta. Confira o e-mail e use uma senha mais forte.");
        else if (!data.session)
          setAviso("Conta criada. Abra o link que enviamos ao seu e-mail para confirmar.");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) setErro("Não foi possível enviar o link. Tente de novo em instantes.");
        else setAviso("Se o e-mail tiver conta, o link para trocar a senha foi enviado.");
      }
    } finally {
      setEnviando(false);
    }
  }

  async function google() {
    const resultado = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: `${window.location.origin}/auth`,
    });
    if (resultado.error) toast.error("Não foi possível entrar com o Google.");
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-sm flex-col justify-center px-4 py-10">
      <p className="font-mono text-xs uppercase tracking-[0.35em] text-gold">Berlin · Flex City</p>
      <h1 className="font-display text-6xl font-bold uppercase leading-[0.88] tracking-tight">
        Central de
        <br />
        <span className="text-primary">Gerenciamento</span>
      </h1>
      <div className="mt-8 rounded-lg border border-border/90 bg-card p-5 shadow-xl shadow-black/40">
        <h2 className="font-display text-2xl font-semibold uppercase tracking-wide">
          {TEXTOS[modo].titulo}
        </h2>
        <form onSubmit={enviar} className="mt-4 grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="email">E-mail</Label>
            <Input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          {modo !== "recuperar" && (
            <div className="grid gap-2">
              <Label htmlFor="senha">Senha</Label>
              <Input
                id="senha"
                type="password"
                required
                minLength={8}
                autoComplete={modo === "criar" ? "new-password" : "current-password"}
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
              />
            </div>
          )}
          {erro && (
            <p role="alert" className="text-sm text-destructive">
              {erro}
            </p>
          )}
          {aviso && (
            <p role="status" className="text-sm text-primary">
              {aviso}
            </p>
          )}
          <Button type="submit" disabled={enviando}>
            {enviando ? "Aguarde…" : TEXTOS[modo].botao}
          </Button>
        </form>

        {modo !== "recuperar" && (
          <>
            <div className="my-4 flex items-center gap-3 text-xs uppercase tracking-wider text-muted-foreground">
              <span className="h-px flex-1 bg-border" /> ou{" "}
              <span className="h-px flex-1 bg-border" />
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={google}
              className="w-full gap-2.5 border-[#8E918F] bg-[#131314] px-3 text-sm font-medium text-[#E3E3E3] hover:bg-[#131314]/80 hover:text-[#E3E3E3]"
            >
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                />
              </svg>
              Continuar com o Google
            </Button>
          </>
        )}

        <div className="mt-5 grid gap-1 text-sm">
          {modo !== "entrar" && (
            <button
              type="button"
              className="text-left text-gold hover:underline"
              onClick={() => trocar("entrar")}
            >
              Já tenho conta
            </button>
          )}
          {modo !== "criar" && (
            <button
              type="button"
              className="text-left text-gold hover:underline"
              onClick={() => trocar("criar")}
            >
              Criar conta de integrante
            </button>
          )}
          {modo === "entrar" && (
            <button
              type="button"
              className="text-left text-muted-foreground hover:underline"
              onClick={() => trocar("recuperar")}
            >
              Esqueci minha senha
            </button>
          )}
        </div>
      </div>
      <p className="mt-4 text-xs text-muted-foreground">
        Após entrar, contas novas solicitam vínculo por nick e aguardam confirmação de Bigode ou
        Raul.
      </p>
    </main>
  );
}
