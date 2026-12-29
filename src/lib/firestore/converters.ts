"use client";

/**
 * Firestore Data Converters para o modelo de domínio `Ficha`.
 *
 * - `toFirestore`: remove `id` (chave do documento) e garante tipos serializáveis.
 * - `fromFirestore`: reconstrói `Ficha` completa com `id` do documento.
 *
 * Todos os campos são armazenados como tipos primitivos/arrays/objetos planos
 * compatíveis com Firestore (sem classes, Map, Set, undefined, etc.).
 */

import {
  FirestoreDataConverter,
  type DocumentData,
  type QueryDocumentSnapshot,
  type SnapshotOptions,
  Timestamp,
} from "firebase/firestore";

/** Remove chaves com undefined em níveis recursivos — evita FirestoreError: Unsupported field value: undefined */
function removerUndefined<T>(obj: T): T {
  if (obj === null || obj === undefined) return obj;
  if (Array.isArray(obj)) {
    return obj.map((item) => removerUndefined(item)) as unknown as T;
  }
  if (typeof obj === "object") {
    const result: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(obj)) {
      if (value !== undefined) {
        result[key] = removerUndefined(value);
      }
    }
    return result as unknown as T;
  }
  return obj;
}

import type { Ficha, Pericia } from "@/domain/ficha";
import { migrarClasseLegada } from "@/domain/ficha";
import { garantirPericiasOficiais } from "@/domain/pericias";
import { garantirInventario } from "@/domain/equipamentos";
import { garantirProvisoes, limitarCansaco } from "@/domain/sobrevivencia";
import { garantirCondicoes } from "@/domain/condicoes";
import { garantirRituais } from "@/domain/rituais";
import { garantirPI } from "@/domain/investigacao";

/** Conversor para a subcollection `/users/{uid}/fichas/{fichaId}`. */
export const fichaConverter: FirestoreDataConverter<Ficha> = {
  /**
   * Serializa Ficha → DocumentData para escrita no Firestore.
   * Remove `id` (é a chave do doc) e converte datas para Timestamp.
   */
  toFirestore(ficha: Ficha): DocumentData {
    const { id: _id, ...data } = ficha;
    // Sanitiza undefined em todos os níveis antes de gravar
    const sanitizada = removerUndefined(data);
    return {
      ...sanitizada,
      // Firestore prefere Timestamp para datas; mantemos string ISO no domínio
      // mas gravamos como Timestamp para queries de ordenação nativas.
      criadaEm: Timestamp.fromDate(new Date(ficha.criadaEm)),
      atualizadaEm: Timestamp.fromDate(new Date(ficha.atualizadaEm)),
    };
  },

  /**
   * Desserializa DocumentSnapshot → Ficha.
   * Injeta `id` do documento e converte Timestamps de volta para ISO strings.
   */
  fromFirestore(
    snapshot: QueryDocumentSnapshot<DocumentData, SnapshotOptions>,
  ): Ficha {
    const data = snapshot.data();
    // Migra classes legadas ("bruxarias"/"ciganas") para as 8 tradições.
    const classe = migrarClasseLegada(data.classe);
    // Compatibilidade: lê `lt` (novo) ou `um` (legado)
    const lt = typeof data.lt === "number" ? data.lt : (typeof data.um === "number" ? data.um : 0);
    // Alquimia e Sucata (novos campos)
    const alquimia = (data.alquimia && typeof data.alquimia === "object" && Array.isArray((data.alquimia as { ingredientes: unknown[] }).ingredientes))
      ? data.alquimia as { ingredientes: { id: string; quantidade: number }[] }
      : { ingredientes: [] };
    const sucata = (data.sucata && typeof data.sucata === "object" && Array.isArray((data.sucata as { materiais: unknown[] }).materiais))
      ? data.sucata as { materiais: { id: string; quantidade: number }[] }
      : { materiais: [] };
    return {
      id: snapshot.id,
      usuarioId: data.usuarioId,
      nome: data.nome,
      classe,
      afinidadeElemental: data.afinidadeElemental ?? null,
      retrato: data.retrato ?? null,
      lt,
      atributos: data.atributos ?? { corpo: 0, instinto: 0, saber: 0, vontade: 0 },
      statusAtuais: data.statusAtuais ?? { vitalidade: 0, seiva: 0, sanidade: 0 },
      cansaco: limitarCansaco(data.cansaco ?? 0),
      provisoes: garantirProvisoes(data.provisoes),
      // Garante as 29 perícias oficiais na ordem canônica (normaliza fichas
      // antigas salvas com lista vazia ou com o campo legado `valor`).
      pericias: garantirPericiasOficiais((data.pericias ?? null) as Pericia[] | null),
      equipamentos: garantirInventario(data.equipamentos ?? null),
      sobrevivencia: data.sobrevivencia ?? [],
      // Garante as 10 condições oficiais na ordem canônica (normaliza fichas
      // antigas salvas com lista vazia ou com o shape legado por severidade).
      condicoes: garantirCondicoes(data.condicoes),
      // Garante rituais da tradição da classe do personagem.
      rituais: garantirRituais(data.rituais, classe),
      // Garante PI (Pontos Investigativos) pool compartilhado.
      investigacao: garantirPI(data.investigacao),
      // Sinais da Mata observados (array de objetos simples, compatível com Firestore).
      sinaisMata: Array.isArray(data.sinaisMata) ? data.sinaisMata : [],
      // Alquimia e Sucata
      alquimia,
      sucata,
      // Converte Timestamp → ISO string para consistência no domínio
      criadaEm: data.criadaEm?.toDate?.()?.toISOString() ?? new Date().toISOString(),
      atualizadaEm: data.atualizadaEm?.toDate?.()?.toISOString() ?? new Date().toISOString(),
    };
  },
};

/** Conversor simples para o documento de perfil do usuário (`/users/{uid}`). */
export const userProfileConverter = {
  toFirestore(profile: { username: string; email?: string; createdAt: Date }) {
    return {
      username: profile.username,
      email: profile.email ?? null,
      createdAt: Timestamp.fromDate(profile.createdAt),
    };
  },
  fromFirestore(snapshot: QueryDocumentSnapshot) {
    const data = snapshot.data();
    return {
      uid: snapshot.id,
      username: data.username,
      email: data.email ?? null,
      createdAt: data.createdAt?.toDate?.() ?? new Date(),
    };
  },
};