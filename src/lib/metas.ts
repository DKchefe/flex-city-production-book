import type { Cargo, MembroSemana } from "./livro";

export type CategoriaMeta =
  | "bucks"
  | "gp"
  | "deliveries"
  | "services"
  | "participation"
  | "financas"
  | "rotas"
  | "seguros"
  | "recrutamento"
  | "atividades"
  | "custom";

export type MetricaSincronizada = "bucks" | "gp" | "deliveries" | "services";

export interface MetaIndividual {
  id: string;
  member_id: string;
  week_start: string;
  title: string;
  category: CategoriaMeta;
  metric_key: MetricaSincronizada | null;
  target_value: number;
  current_value: number;
  weight: number;
  required: boolean;
  validated_by: string | null;
  validated_at: string | null;
}

export interface ProgressoItem {
  id: string;
  titulo: string;
  categoria: CategoriaMeta;
  atual: number;
  meta: number;
  restante: number;
  excedente: number;
  percentualReal: number;
  percentualBarra: number;
  peso: number;
  obrigatoria: boolean;
  concluida: boolean;
  estado: "concluida" | "em_andamento" | "pendente";
}

export interface ResumoMetas {
  itens: ProgressoItem[];
  percentualGeralReal: number;
  percentualGeralBarra: number;
  totalObrigatorias: number;
  obrigatoriasConcluidas: number;
  todasObrigatoriasConcluidas: boolean;
  estadoGeral: "concluida" | "em_andamento" | "pendente";
}

export const CATEGORIAS_META: { valor: CategoriaMeta; rotulo: string }[] = [
  { valor: "gp", rotulo: "GP" },
  { valor: "bucks", rotulo: "Bucks" },
  { valor: "deliveries", rotulo: "Entregas de negócios" },
  { valor: "services", rotulo: "Serviços realizados" },
  { valor: "participation", rotulo: "Participação em atividades" },
  { valor: "financas", rotulo: "Gerenciamento de finanças" },
  { valor: "rotas", rotulo: "Gerenciamento de rotas" },
  { valor: "seguros", rotulo: "Gerenciamento de seguros" },
  { valor: "recrutamento", rotulo: "Recrutamento" },
  { valor: "atividades", rotulo: "Organização de atividades" },
  { valor: "custom", rotulo: "Personalizada" },
];

export function valorAtualSincronizado(
  meta: MetaIndividual,
  registroSemana: MembroSemana | null,
): number {
  if (!meta.metric_key || !registroSemana) return meta.current_value;
  switch (meta.metric_key) {
    case "bucks":
      return Math.max(meta.current_value, registroSemana.bucks);
    case "gp":
      return Math.max(meta.current_value, registroSemana.gp);
    case "deliveries":
      return Math.max(meta.current_value, registroSemana.entregas);
    case "services":
      return Math.max(meta.current_value, registroSemana.servicos);
  }
}

/**
 * Calcula o progresso individual de uma meta.
 * Permite excedente acima de 100% em `percentualReal` e `excedente`,
 * mantendo `percentualBarra` limitado a 100% para não estourar a barra visual.
 */
export function calcularProgressoItem(
  meta: MetaIndividual,
  registroSemana: MembroSemana | null,
): ProgressoItem {
  const atual = Math.max(0, valorAtualSincronizado(meta, registroSemana));
  const alvo = Math.max(1, meta.target_value);
  const percentualReal = Number(((atual / alvo) * 100).toFixed(1));
  const percentualBarra = Math.min(100, percentualReal);
  const restante = Math.max(0, alvo - atual);
  const excedente = Math.max(0, atual - alvo);
  const concluida = atual >= alvo;
  const estado: ProgressoItem["estado"] = concluida
    ? "concluida"
    : atual > 0
      ? "em_andamento"
      : "pendente";

  return {
    id: meta.id,
    titulo: meta.title,
    categoria: meta.category,
    atual,
    meta: alvo,
    restante,
    excedente,
    percentualReal,
    percentualBarra,
    peso: meta.weight > 0 ? meta.weight : 1,
    obrigatoria: meta.required,
    concluida,
    estado,
  };
}

/**
 * Calcula o resumo ponderado das metas semanais de um integrante.
 * Gerentes usam os pesos individuais configurados pela administração.
 * Cada item individual é limitado a 100% na média ponderada para que uma
 * meta estourada não esconda outra responsabilidade pendente.
 */
export function calcularResumoMetas(
  metas: MetaIndividual[],
  registroSemana: MembroSemana | null,
): ResumoMetas {
  const itens = metas.map((m) => calcularProgressoItem(m, registroSemana));
  if (itens.length === 0) {
    return {
      itens: [],
      percentualGeralReal: 0,
      percentualGeralBarra: 0,
      totalObrigatorias: 0,
      obrigatoriasConcluidas: 0,
      todasObrigatoriasConcluidas: false,
      estadoGeral: "pendente",
    };
  }

  let somaPesos = 0;
  let somaPonderada = 0;
  for (const item of itens) {
    somaPesos += item.peso;
    somaPonderada += Math.min(1, item.atual / item.meta) * item.peso;
  }

  const percentualGeralReal =
    somaPesos > 0 ? Number(((somaPonderada / somaPesos) * 100).toFixed(1)) : 0;
  const percentualGeralBarra = Math.min(100, percentualGeralReal);
  const obrigatorias = itens.filter((i) => i.obrigatoria);
  const obrigatoriasConcluidas = obrigatorias.filter((i) => i.concluida).length;
  const todasObrigatoriasConcluidas =
    obrigatorias.length > 0 && obrigatoriasConcluidas === obrigatorias.length;

  const estadoGeral: ResumoMetas["estadoGeral"] =
    todasObrigatoriasConcluidas || percentualGeralBarra >= 100
      ? "concluida"
      : percentualGeralBarra > 0
        ? "em_andamento"
        : "pendente";

  return {
    itens,
    percentualGeralReal,
    percentualGeralBarra,
    totalObrigatorias: obrigatorias.length,
    obrigatoriasConcluidas,
    todasObrigatoriasConcluidas,
    estadoGeral,
  };
}

export function podeSolicitarAutoPromocao(cargo: Cargo | string | null): boolean {
  if (!cargo) return false;
  const normalizado = cargo.toLocaleLowerCase("pt-BR");
  return normalizado === "gerente" || normalizado === "laranja" || normalizado === "novato";
}
