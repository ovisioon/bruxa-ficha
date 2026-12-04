/**
 * Implementação Supabase de `FichasRepository` — esqueleto da etapa 1.
 *
 * A tabela `fichas`, o mapeamento linha → entidade e as políticas RLS
 * (cada usuário só acessa as próprias fichas) entram na etapa de persistência.
 */

import type { FichasRepository } from "./types";

export function createSupabaseFichasRepository(): FichasRepository {
  throw new Error(
    "FichasRepository: implementação chega na etapa de persistência (tabela `fichas` + RLS).",
  );
}
