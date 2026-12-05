/**
 * Implementação Supabase de `FichasRepository`.
 *
 * Todas as operações são filtradas por `usuario_id` (auth.uid via RLS), de modo
 * que um usuário nunca enxerga ou altera fichas de outra conta.
 *
 * Os erros do PostgREST são registrados no console (com código, detalhes e
 * dica) e relançados com uma mensagem legível — evita mascarar a causa real.
 */

import { createClient } from "@/lib/supabase/client";
import type { Atributos } from "@/domain/atributos";
import type { Classe, Ficha, StatusAtuais, Condicao, Pericia, Equipamento, RecursoSobrevivencia, Ritual } from "@/domain/ficha";

import type { CriarFichaInput, FichasRepository } from "./types";

type RetratoRow = {
  url: string | null;
  alt: string | null;
} | null;

type FichaRow = {
  id: string;
  usuario_id: string;
  nome: string;
  classe: string | null;
  retrato: RetratoRow;
  um: number | null;
  atributos: Atributos | null;
  status_atuais: StatusAtuais | null;
  pericias: PericiaRow[] | null;
  equipamentos: EquipamentoRow[] | null;
  sobrevivencia: RecursoSobrevivenciaRow[] | null;
  condicoes: CondicaoRow[] | null;
  rituais: RitualRow[] | null;
  criada_em: string;
  atualizada_em: string;
};

type PericiaRow = {
  id: string;
  nome: string;
  atributo_base: string;
  valor: number;
  especializacao: string | null;
};

type EquipamentoRow = {
  id: string;
  nome: string;
  quantidade: number;
  descricao: string | null;
  equipado: boolean;
  peso: number | null;
};

type RecursoSobrevivenciaRow = {
  id: string;
  nome: string;
  quantidade: number;
  unidade: string;
};

type CondicaoRow = {
  id: string;
  nome: string;
  descricao: string;
  severidade: string;
  fonte: string | null;
};

type RitualRow = {
  id: string;
  nome: string;
  classe: string;
  custo_seiva: number;
  descricao: string;
  nivel: number;
  preparado: boolean;
};

/** Erro do PostgREST (formato estável entre versões). */
type SupabaseError = {
  message?: string;
  code?: string;
  details?: string;
  hint?: string;
};

/**
 * Extrai uma mensagem útil de qualquer erro vindo do Supabase, registrando o
 * objeto completo no console para diagnóstico.
 */
export function explicarErroSupabase(
  acao: string,
  erro: SupabaseError,
): Error {
  console.error(`[fichas] ${acao}`, {
    message: erro.message,
    code: erro.code,
    details: erro.details,
    hint: erro.hint,
    bruto: erro,
  });

  const partes = [erro.message || "Erro desconhecido do Supabase"];
  if (erro.details) partes.push(`detalhes: ${erro.details}`);
  if (erro.hint) partes.push(`dica: ${erro.hint}`);
  if (erro.code) partes.push(`código: ${erro.code}`);

  return new Error(`${acao}: ${partes.join(" · ")}`);
}

const ATRIBUTOS_ZERO: Atributos = {
  corpo: 0,
  instinto: 0,
  saber: 0,
  vontade: 0,
};

const STATUS_ZERO: StatusAtuais = {
  vitalidade: 0,
  seiva: 0,
  sanidade: 0,
};

function mapRowToFicha(row: FichaRow): Ficha {
  return {
    id: row.id,
    usuarioId: row.usuario_id,
    nome: row.nome,
    classe: (row.classe ?? null) as Classe | null,
    retrato: row.retrato
      ? { url: row.retrato.url ?? "", alt: row.retrato.alt ?? "" }
      : null,
    um: row.um ?? 0,
    atributos: row.atributos ?? { ...ATRIBUTOS_ZERO },
    statusAtuais: row.status_atuais ?? { ...STATUS_ZERO },
    pericias: (row.pericias ?? []).map(mapRowToPericia),
    equipamentos: (row.equipamentos ?? []).map(mapRowToEquipamento),
    sobrevivencia: (row.sobrevivencia ?? []).map(mapRowToRecurso),
    condicoes: (row.condicoes ?? []).map(mapRowToCondicao),
    rituais: (row.rituais ?? []).map(mapRowToRitual),
    criadaEm: row.criada_em,
    atualizadaEm: row.atualizada_em,
  };
}

function mapRowToPericia(row: PericiaRow): Ficha["pericias"][0] {
  return {
    id: row.id,
    nome: row.nome,
    atributoBase: row.atributo_base as keyof Atributos,
    valor: row.valor,
    especializacao: row.especializacao ?? undefined,
  };
}

function mapRowToEquipamento(row: EquipamentoRow): Ficha["equipamentos"][0] {
  return {
    id: row.id,
    nome: row.nome,
    quantidade: row.quantidade,
    descricao: row.descricao ?? undefined,
    equipado: row.equipado,
    peso: row.peso ?? undefined,
  };
}

function mapRowToRecurso(row: RecursoSobrevivenciaRow): Ficha["sobrevivencia"][0] {
  return {
    id: row.id,
    nome: row.nome,
    quantidade: row.quantidade,
    unidade: row.unidade,
  };
}

function mapRowToCondicao(row: CondicaoRow): Ficha["condicoes"][0] {
  return {
    id: row.id,
    nome: row.nome,
    descricao: row.descricao,
    severidade: row.severidade as Condicao["severidade"],
    fonte: row.fonte ?? undefined,
  };
}

function mapRowToRitual(row: RitualRow): Ficha["rituais"][0] {
  return {
    id: row.id,
    nome: row.nome,
    classe: row.classe as Classe,
    custoSeiva: row.custo_seiva,
    descricao: row.descricao,
    nivel: row.nivel,
    preparado: row.preparado,
  };
}

export function createSupabaseFichasRepository(): FichasRepository {
  return {
    async listarPorUsuario(usuarioId) {
      const supabase = createClient();

      const { data, error } = await supabase
        .from("fichas")
        .select("*")
        .eq("usuario_id", usuarioId)
        .order("atualizada_em", { ascending: false });

      if (error) throw explicarErroSupabase("Não foi possível carregar as fichas", error);
      return (data ?? []).map(mapRowToFicha);
    },

    async obter(usuarioId, fichaId) {
      const supabase = createClient();

      const { data, error } = await supabase
        .from("fichas")
        .select("*")
        .eq("id", fichaId)
        .eq("usuario_id", usuarioId)
        .maybeSingle();

      if (error) throw explicarErroSupabase("Não foi possível abrir a ficha", error);
      return data ? mapRowToFicha(data) : null;
    },

    async criar(input) {
      const supabase = createClient();

      const { data, error } = await supabase
        .from("fichas")
        .insert({
          usuario_id: input.usuarioId,
          nome: input.nome,
          classe: input.classe ?? null,
          um: 0,
          atributos: { corpo: 0, instinto: 0, saber: 0, vontade: 0 },
          status_atuais: { vitalidade: 0, seiva: 3, sanidade: 0 },
          pericias: [],
          equipamentos: [],
          sobrevivencia: [],
          condicoes: [],
          rituais: [],
        })
        .select()
        .single();

      if (error) throw explicarErroSupabase("Não foi possível criar a ficha", error);
      return mapRowToFicha(data);
    },

    async salvar(ficha) {
      const supabase = createClient();

      const { error } = await supabase
        .from("fichas")
        .update({
          nome: ficha.nome,
          classe: ficha.classe ?? null,
          retrato: ficha.retrato
            ? { url: ficha.retrato.url, alt: ficha.retrato.alt }
            : null,
          um: ficha.um,
          atributos: ficha.atributos,
          status_atuais: ficha.statusAtuais,
          pericias: ficha.pericias.map((p) => ({
            id: p.id,
            nome: p.nome,
            atributo_base: p.atributoBase,
            valor: p.valor,
            especializacao: p.especializacao ?? null,
          })),
          equipamentos: ficha.equipamentos.map((e) => ({
            id: e.id,
            nome: e.nome,
            quantidade: e.quantidade,
            descricao: e.descricao ?? null,
            equipado: e.equipado,
            peso: e.peso ?? null,
          })),
          sobrevivencia: ficha.sobrevivencia.map((r) => ({
            id: r.id,
            nome: r.nome,
            quantidade: r.quantidade,
            unidade: r.unidade,
          })),
          condicoes: ficha.condicoes.map((c) => ({
            id: c.id,
            nome: c.nome,
            descricao: c.descricao,
            severidade: c.severidade,
            fonte: c.fonte ?? null,
          })),
          rituais: ficha.rituais.map((r) => ({
            id: r.id,
            nome: r.nome,
            classe: r.classe,
            custo_seiva: r.custoSeiva,
            descricao: r.descricao,
            nivel: r.nivel,
            preparado: r.preparado,
          })),
          atualizada_em: new Date().toISOString(),
        })
        .eq("id", ficha.id)
        .eq("usuario_id", ficha.usuarioId);

      if (error) throw explicarErroSupabase("Não foi possível salvar a ficha", error);
    },

    async remover(usuarioId, fichaId) {
      const supabase = createClient();

      const { error } = await supabase
        .from("fichas")
        .delete()
        .eq("id", fichaId)
        .eq("usuario_id", usuarioId);

      if (error) throw explicarErroSupabase("Não foi possível remover a ficha", error);
    },
  };
}