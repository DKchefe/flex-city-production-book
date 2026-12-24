import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { supabase } from "@/integrations/supabase/client";
import { buscarPapel, type Papel } from "@/lib/livro-dados";

export type Acesso =
  | { estado: "carregando" }
  | { estado: "fora" }
  | { estado: "dentro"; userId: string; email: string; papel: Papel | null; rever: () => void };

/** Sessão e permissão de quem está usando o livro. As regras de acesso valem no banco. */
export function useAcesso(): Acesso {
  const [usuario, setUsuario] = useState<{ id: string; email: string } | null | undefined>(
    undefined,
  );

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_evento, sessao) => {
      setUsuario(sessao ? { id: sessao.user.id, email: sessao.user.email ?? "" } : null);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const papel = useQuery({
    queryKey: ["papel", usuario?.id],
    queryFn: () => buscarPapel(usuario?.id ?? ""),
    enabled: Boolean(usuario),
  });

  if (usuario === undefined) return { estado: "carregando" };
  if (usuario === null) return { estado: "fora" };
  if (papel.isPending) return { estado: "carregando" };
  return {
    estado: "dentro",
    userId: usuario.id,
    email: usuario.email,
    papel: papel.data ?? null,
    rever: () => void papel.refetch(),
  };
}
