/**
 * Implementação Supabase de `FichasRepository`.
 *
 * Todas as operações são filtradas por `usuario_id` (auth.uid via RLS), de modo
 * que um usuário nunca enxerga ou altera fichas de outra conta.
 */

import { createClient } from "@/lib/supabase/client";
import type { Atributos } from "@/domain/atributos";
import type { Ficha, StatusAtuais } from "@/domain/ficha";

import type { CriarFichaInput, FichasRepository } from "./types";

type FichaRow = {
  id: string;
  usuario_id: string;
  nome: string;
  classe: string | null;
  atributos: Atributos;
  status_atuais: StatusAtuais | null;
  criada_em: string;
  atualizada_em: string;
};

function mapRowToFicha(row: FichaRow): Ficha {
  return {
    id: row.id,
    usuarioId: row.usuario_id,
    nome: row.nome,
    classe: (row.classe ?? null) as "bruxarias" | "ciganas" | null,
    atributos: row.atributos,
    statusAtuais: row.status_atuais ?? {
      vitalidade: 0,
      seiva: 0,
      sanidade: 0,
    },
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

      if (error) throw error;
      return (data ?? []).map(mapRowToFicha);
    },

    async obter(usuarioId, fichaId) {
      const supabase = createClient();

      const { data, error } = await supabase
        .from("fichas")
        .select("*")
        .eq("id", fichaId)
        .eq("usuario_id", usuarioId)
        .single();

      if (error) throw error;
      return data ? mapRowToFicha(data) : null;
    },

    async criar(input) {
      const supabase = createClient();

      const atributos: Atributos = {
        corpo: 0,
        instinto: 0,
        saber: 0,
        vontade: 0,
      };

      const { data, error } = await supabase
        .from("fichas")
        .insert({
          usuario_id: input.usuarioId,
          nome: input.nome,
          classe: input.classe ?? null,
          atributos,
          status_atuais: null,
        })
        .select()
        .single();

      if (error) throw error;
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

      if (error) throw error;
    },

    async remover(usuarioId, fichaId) {
      const supabase = createClient();

      const { error } = await supabase
        .from("fichas")
        .delete()
        .eq("id", fichaId)
        .eq("usuario_id", usuarioId);

      if (error) throw error;
    },
  };
}
