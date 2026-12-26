import { describe, expect, it } from "vitest";

import { ehTabelaPendente } from "@/lib/berlin-modulos";
import type { MembroSemana } from "@/lib/livro";
import {
  calcularProgressoItem,
  calcularResumoMetas,
  podeSolicitarAutoPromocao,
  type MetaIndividual,
} from "@/lib/metas";

const membroBase = (extra: Partial<MembroSemana> = {}): MembroSemana => ({
  id: "m1",
  nome: "Jogador",
  cargo: "Laranja",
  entrada: "2026-01-05",
  bucks: 0,
  gp: 250,
  entregas: 3,
  servicos: 4,
  situacao: "Pendente",
  ...extra,
});

const metaBase = (extra: Partial<MetaIndividual> = {}): MetaIndividual => ({
  id: "g1",
  member_id: "m1",
  week_start: "2026-12-21",
  title: "Meta de GP",
  category: "gp",
  metric_key: "gp",
  target_value: 400,
  current_value: 0,
  weight: 1,
  required: true,
  validated_by: null,
  validated_at: null,
  ...extra,
});

describe("cálculo de metas semanais", () => {
  it("calcula GP de Laranja sincronizado com o Caderno e permite excedente sem estourar a barra", () => {
    const parcial = calcularProgressoItem(metaBase(), membroBase({ gp: 250 }));
    expect(parcial.percentualReal).toBe(62.5);
    expect(parcial.percentualBarra).toBe(62.5);
    expect(parcial.restante).toBe(150);
    expect(parcial.concluida).toBe(false);
    expect(parcial.estado).toBe("em_andamento");

    const excedente = calcularProgressoItem(metaBase(), membroBase({ gp: 500 }));
    expect(excedente.percentualReal).toBe(125);
    expect(excedente.percentualBarra).toBe(100);
    expect(excedente.excedente).toBe(100);
    expect(excedente.restante).toBe(0);
    expect(excedente.concluida).toBe(true);
    expect(excedente.estado).toBe("concluida");
  });

  it("calcula progresso geral ponderado de Gerente limitando cada atividade a 100% na média", () => {
    const metas: MetaIndividual[] = [
      metaBase({
        id: "fin",
        title: "Finanças",
        category: "financas",
        metric_key: null,
        target_value: 10,
        current_value: 10,
        weight: 3,
      }),
      metaBase({
        id: "rot",
        title: "Rotas",
        category: "rotas",
        metric_key: null,
        target_value: 20,
        current_value: 10,
        weight: 1,
      }),
    ];
    const resumo = calcularResumoMetas(metas, membroBase({ cargo: "Gerente" }));
    // (1.0 * 3 + 0.5 * 1) / 4 = 0.875 => 87.5%
    expect(resumo.percentualGeralReal).toBe(87.5);
    expect(resumo.percentualGeralBarra).toBe(87.5);
    expect(resumo.todasObrigatoriasConcluidas).toBe(false);
    expect(resumo.estadoGeral).toBe("em_andamento");
  });

  it("identifica meta semanal concluída para Novato quando todas obrigatórias fecham", () => {
    const metas: MetaIndividual[] = [
      metaBase({ id: "ent", title: "Entregas", metric_key: "deliveries", target_value: 5 }),
      metaBase({ id: "srv", title: "Serviços", metric_key: "services", target_value: 4 }),
    ];
    const registro = membroBase({ cargo: "Novato", entregas: 5, servicos: 4 });
    const resumo = calcularResumoMetas(metas, registro);
    expect(resumo.totalObrigatorias).toBe(2);
    expect(resumo.obrigatoriasConcluidas).toBe(2);
    expect(resumo.todasObrigatoriasConcluidas).toBe(true);
    expect(resumo.estadoGeral).toBe("concluida");
  });

  it("restringe solicitação de auto-promoção a cargos iguais ou inferiores a Gerente", () => {
    expect(podeSolicitarAutoPromocao("Novato")).toBe(true);
    expect(podeSolicitarAutoPromocao("Laranja")).toBe(true);
    expect(podeSolicitarAutoPromocao("Gerente")).toBe(true);
    expect(podeSolicitarAutoPromocao("Raul")).toBe(false);
    expect(podeSolicitarAutoPromocao("Bigode")).toBe(false);
    expect(podeSolicitarAutoPromocao(null)).toBe(false);
  });

  it("detecta erros de tabelas/funções ainda não migradas no Supabase", () => {
    expect(ehTabelaPendente({ code: "PGRST205" })).toBe(true);
    expect(ehTabelaPendente({ code: "42P01" })).toBe(true);
    expect(ehTabelaPendente({ message: "Could not find the table 'public.events'" })).toBe(true);
    expect(ehTabelaPendente({ code: "42501", message: "permission denied" })).toBe(false);
  });
});
