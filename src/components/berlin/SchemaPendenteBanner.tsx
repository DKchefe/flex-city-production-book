import { Database } from "lucide-react";

export function SchemaPendenteBanner({
  modulo,
  tabelas,
}: {
  modulo: string;
  tabelas: string;
}) {
  return (
    <div
      role="status"
      className="flex items-start gap-3 rounded-xl border border-gold/35 bg-gold/[0.06] p-4 text-sm"
    >
      <Database className="mt-0.5 size-5 shrink-0 text-gold" />
      <div className="min-w-0 space-y-1">
        <p className="font-medium text-foreground">
          {modulo}: aguardando criação das tabelas no Lovable
        </p>
        <p className="text-xs leading-relaxed text-muted-foreground">
          A interface e as permissões já estão conectadas ao mesmo banco Supabase (prontas para o
          app mobile). Aplique a migration no editor do Lovable ({tabelas}) para ativar leitura e
          gravação em tempo real sem dados fictícios.
        </p>
      </div>
    </div>
  );
}
