import { addDays, addWeeks, format, parseISO, startOfWeek } from "date-fns";
import { ptBR } from "date-fns/locale";

export const CARGOS = ["Bigode", "Raul", "Gerente", "Laranja", "Novato"] as const;
export type Cargo = (typeof CARGOS)[number];

export const SITUACOES = ["Pendente", "Meta cumprida", "Inativo"] as const;
export type Situacao = (typeof SITUACOES)[number];

export const ABAS_BERLIN = [
  "inicio",
  "caderno",
  "eventos",
  "forum",
  "chat",
  "discord",
  "promocao",
  "consulta",
  "perfil",
  "admin",
] as const;
export type AbaBerlin = (typeof ABAS_BERLIN)[number];

export function normalizarAba(valor: unknown, isAdmin: boolean): AbaBerlin {
  if (
    valor === "inicio" ||
    valor === "caderno" ||
    valor === "eventos" ||
    valor === "forum" ||
    valor === "chat" ||
    valor === "discord" ||
    valor === "promocao" ||
    valor === "consulta" ||
    valor === "perfil"
  ) {
    return valor;
  }
  if (valor === "admin" && isAdmin) return "admin";
  return "inicio";
}

export const METRICAS = [
  { chave: "bucks", rotulo: "Bucks" },
  { chave: "gp", rotulo: "GP" },
  { chave: "entregas", rotulo: "Entregas" },
  { chave: "servicos", rotulo: "Serviços" },
] as const;
export type Metrica = (typeof METRICAS)[number]["chave"];

export interface Producao {
  bucks: number;
  gp: number;
  entregas: number;
  servicos: number;
  situacao: Situacao;
}

export interface MembroSemana extends Producao {
  id: string;
  nome: string;
  cargo: Cargo;
  /** Data de entrada na organização (aaaa-mm-dd). */
  entrada: string;
  setor?: string;
  responsavelId?: string | null;
}

export interface MembroValores extends Producao {
  nome: string;
  cargo: Cargo;
  setor?: string;
  responsavelId?: string | null;
}

export interface HistoricoSemana extends Producao {
  semana: string;
  atualizadoEm: string;
}

export interface FiltrosLivro {
  busca: string;
  situacao: "Todos" | Situacao;
  cargo: "Todos" | Cargo;
  setor: string;
  responsavelId: string;
}

export const PRODUCAO_VAZIA: Producao = {
  bucks: 0,
  gp: 0,
  entregas: 0,
  servicos: 0,
  situacao: "Pendente",
};

const FORMATO_DIA = "yyyy-MM-dd";

/** Segunda-feira da semana em que a data cai. */
export function semanaDe(data: Date): string {
  return format(startOfWeek(data, { weekStartsOn: 1 }), FORMATO_DIA);
}

export function hojeISO(): string {
  return format(new Date(), FORMATO_DIA);
}

export function normalizarSemana(valor: string | undefined): string | undefined {
  if (!valor || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) return undefined;
  const data = parseISO(valor);
  if (Number.isNaN(data.getTime())) return undefined;
  return semanaDe(data);
}

export function moverSemana(semana: string, quantidade: number): string {
  return format(addWeeks(parseISO(semana), quantidade), FORMATO_DIA);
}

export function fimDaSemana(semana: string): string {
  return format(addDays(parseISO(semana), 6), FORMATO_DIA);
}

export function rotuloSemana(semana: string): string {
  const inicio = parseISO(semana);
  const fim = addDays(inicio, 6);
  return `${format(inicio, "d MMM", { locale: ptBR })} – ${format(fim, "d MMM yyyy", { locale: ptBR })}`;
}

/** Entrou na organização durante a semana indicada. */
export function ehNovo(entrada: string, semana: string): boolean {
  return entrada >= semana && entrada <= fimDaSemana(semana);
}

/** Ranking da semana: inativos e quem não produziu ficam de fora. */
export function ranking<T extends MembroSemana>(membros: T[], metrica: Metrica): T[] {
  return membros
    .filter((m) => m.situacao !== "Inativo" && m[metrica] > 0)
    .sort(
      (a, b) =>
        b[metrica] - a[metrica] || b.bucks - a.bucks || a.nome.localeCompare(b.nome, "pt-BR"),
    );
}

export function resumo(membros: MembroSemana[], semana: string) {
  const ativos = membros.filter((m) => m.situacao !== "Inativo");
  return {
    total: membros.length,
    novos: membros.filter((m) => ehNovo(m.entrada, semana)).length,
    ativos: ativos.length,
    metas: membros.filter((m) => m.situacao === "Meta cumprida").length,
    bucks: membros.reduce((s, m) => s + m.bucks, 0),
    gp: membros.reduce((s, m) => s + m.gp, 0),
  };
}

export function filtrarMembros<T extends MembroSemana>(membros: T[], filtros: FiltrosLivro): T[] {
  const termo = filtros.busca.trim().toLocaleLowerCase("pt-BR");
  return membros.filter((m) => {
    if (filtros.situacao !== "Todos" && m.situacao !== filtros.situacao) return false;
    if (filtros.cargo !== "Todos" && m.cargo !== filtros.cargo) return false;
    if (filtros.setor !== "Todos") {
      const setorMembro = (m.setor ?? "").trim();
      if (filtros.setor === "__sem_setor__") {
        if (setorMembro !== "") return false;
      } else if (
        setorMembro.toLocaleLowerCase("pt-BR") !== filtros.setor.toLocaleLowerCase("pt-BR")
      ) {
        return false;
      }
    }
    if (filtros.responsavelId !== "Todos") {
      const resp = m.responsavelId ?? null;
      if (filtros.responsavelId === "__sem_responsavel__") {
        if (resp !== null) return false;
      } else if (resp !== filtros.responsavelId) {
        return false;
      }
    }
    if (termo && !m.nome.toLocaleLowerCase("pt-BR").includes(termo)) return false;
    return true;
  });
}

export function setoresUnicos(membros: MembroSemana[]): string[] {
  const set = new Set<string>();
  for (const m of membros) {
    const s = (m.setor ?? "").trim();
    if (s) set.add(s);
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b, "pt-BR"));
}

const numero = new Intl.NumberFormat("pt-BR");
export const formatar = (n: number) => numero.format(n);
export const formatarBucks = (n: number) => `$ ${numero.format(n)}`;
