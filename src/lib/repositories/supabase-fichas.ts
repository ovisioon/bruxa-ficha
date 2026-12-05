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
import type { Classe, Ficha, StatusAtuais } from "@/domain/ficha";

import type { CriarFichaInput, FichasRepository } from "./types";

type FichaRow = {
  id: string;
  usuario_id: string;
  nome: string;
  classe: string | null;
  atributos: Atributos | null;
  status_atuais: StatusAtuais | null;
  criada_em: string;
  atualizada_em: string;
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
    atributos: row.atributos ?? { ...ATRIBUTOS_ZERO },
    statusAtuais: row.status_atuais ?? { ...STATUS_ZERO },
    criadaEm: row.criada_em,
    atualizadaEm: row.atualizada_em,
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
          atributos: ficha.atributos,
          status_atuais: ficha.statusAtuais,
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