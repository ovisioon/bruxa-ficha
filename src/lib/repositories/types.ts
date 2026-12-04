/**
 * Abstração da persistência de fichas.
 *
 * A aplicação depende desta interface — nunca de `@supabase/*` diretamente.
 * Trocar/adicionar banco (ex.: Firebase) significa criar outra implementação.
 */

import type { Classe, Ficha } from "@/domain/ficha";

export type CriarFichaInput = {
  usuarioId: string;
  nome: string;
  classe: Classe | null;
};

export interface FichasRepository {
  /** Todas as fichas da conta (lista para o mestre de campanhas). */
  listarPorUsuario(usuarioId: string): Promise<Ficha[]>;

  /** Uma ficha da conta; `null` se não existir ou não for do usuário. */
  obter(usuarioId: string, fichaId: string): Promise<Ficha | null>;

  criar(input: CriarFichaInput): Promise<Ficha>;

  /** Salva o agregado completo (atributos, status atuais, etc.). */
  salvar(ficha: Ficha): Promise<void>;

  remover(usuarioId: string, fichaId: string): Promise<void>;
}
