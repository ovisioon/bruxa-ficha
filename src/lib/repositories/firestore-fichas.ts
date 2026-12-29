"use client";

/**
 * Implementação Firestore de `FichasRepository`.
 *
 * Persiste fichas na subcollection `/users/{uid}/fichas/{fichaId}`.
 * Todas as operações são escopadas pelo `usuarioId` (uid do Firebase Auth),
 * alinhado com as Security Rules (firestore.rules) que exigem request.auth.uid == uid.
 *
 * Usa `fichaConverter` para serialização tipada do agregado completo.
 */

import {
  query,
  orderBy,
  getDocs,
  getDoc,
  setDoc,
  addDoc,
  deleteDoc,
} from "firebase/firestore";

import { getFirestore, isFirestoreConfigured } from "@/lib/firestore/client";
import { fichasCol, fichaDoc } from "@/lib/firestore/collections";
import { fichaConverter } from "@/lib/firestore/converters";
import type { Atributos } from "@/domain/atributos";
import type { Ficha, StatusAtuais } from "@/domain/ficha";
import { periciasIniciais } from "@/domain/pericias";
import { SALDO_INICIAL_LT } from "@/domain/equipamentos";
import { PROVISOES_INICIAIS } from "@/domain/sobrevivencia";
import { condicoesIniciais } from "@/domain/condicoes";
import { rituaisIniciais } from "@/domain/rituais";
import { piInicial } from "@/domain/investigacao";
import { SINAIS_MATA_INICIAIS } from "@/domain/sobrevivencia";
import { ESTADO_ALQUIMIA_INICIAL } from "@/domain/alquimia";
import { ESTADO_SUCATA_INICIAL } from "@/domain/sucata";
import type { CriarFichaInput, FichasRepository } from "./types";
import { aplicarBonusClasse } from "@/domain/classes";

/** Erro padronizado do repositório. */
export class FirestoreRepositoryError extends Error {
  constructor(message: string, public readonly code?: string) {
    super(message);
    this.name = "FirestoreRepositoryError";
  }
}

/** Valores padrão para nova ficha (espelha `fichaVazia` do domínio). */
const ATRIBUTOS_ZERO: Atributos = { corpo: 0, instinto: 0, saber: 0, vontade: 0 };
const STATUS_ZERO: StatusAtuais = { vitalidade: 0, seiva: 3, sanidade: 0 };

function assertConfigured(acao: string): void {
  if (!isFirestoreConfigured()) {
    throw new FirestoreRepositoryError(
      `${acao}: Firebase não configurado. Preencha as variáveis NEXT_PUBLIC_FIREBASE_* em .env.local.`,
      "not-configured"
    );
  }
}

function handleError(acao: string, erro: unknown): never {
  console.error(`[fichas:firestore] ${acao}`, erro);

  if (erro instanceof FirestoreRepositoryError) throw erro;

  if (erro instanceof Error) {
    // Códigos comuns do Firestore
    const codigo = (erro as { code?: string }).code;
    if (codigo === "permission-denied") {
      throw new FirestoreRepositoryError(
        `${acao}: permissão negada. Verifique se está logado e as Security Rules estão publicadas.`,
        "permission-denied"
      );
    }
    if (codigo === "unavailable") {
      throw new FirestoreRepositoryError(
        `${acao}: serviço indisponível. Verifique sua conexão.`,
        "unavailable"
      );
    }
    throw new FirestoreRepositoryError(`${acao}: ${erro.message}`, codigo);
  }

  throw new FirestoreRepositoryError(`${acao}: erro desconhecido.`, "unknown");
}

export function createFirestoreFichasRepository(): FichasRepository {
  return {
    /** Lista todas as fichas do usuário, ordenadas por atualização mais recente. */
    async listarPorUsuario(usuarioId: string): Promise<Ficha[]> {
      assertConfigured("listarPorUsuario");
      try {
        const db = getFirestore();
        const colRef = fichasCol(db, usuarioId).withConverter(fichaConverter);
        const q = query(colRef, orderBy("atualizadaEm", "desc"));
        const snapshot = await getDocs(q);
        return snapshot.docs.map((d) => d.data());
      } catch (erro) {
        handleError("Não foi possível carregar as fichas", erro);
      }
    },

    /** Obtém uma ficha específica do usuário; `null` se não existir. */
    async obter(usuarioId: string, fichaId: string): Promise<Ficha | null> {
      assertConfigured("obter");
      try {
        const db = getFirestore();
        const docRef = fichaDoc(db, usuarioId, fichaId).withConverter(fichaConverter);
        const snapshot = await getDoc(docRef);
        return snapshot.exists() ? snapshot.data() : null;
      } catch (erro) {
        handleError("Não foi possível abrir a ficha", erro);
      }
    },

    /** Cria uma nova ficha vazia para o usuário e retorna o agregado completo. */
    async criar(input: CriarFichaInput): Promise<Ficha> {
      assertConfigured("criar");
      try {
        const db = getFirestore();
        const colRef = fichasCol(db, input.usuarioId).withConverter(fichaConverter);

        const agora = new Date().toISOString();
        let attrs = { ...ATRIBUTOS_ZERO };
        attrs = aplicarBonusClasse(attrs, input.classe ?? null);
        const statusMax = { ...STATUS_ZERO, seiva: 3 };

        const novaFicha: Omit<Ficha, "id"> = {
          usuarioId: input.usuarioId,
          nome: input.nome,
          classe: input.classe ?? null,
          afinidadeElemental: null,
          retrato: null,
          lt: SALDO_INICIAL_LT,
          atributos: attrs,
          statusAtuais: { ...statusMax },
          cansaco: 0,
          provisoes: PROVISOES_INICIAIS,
          pericias: periciasIniciais(),
          equipamentos: [],
          sobrevivencia: [],
          condicoes: condicoesIniciais(),
          rituais: rituaisIniciais(input.classe ?? null),
          investigacao: piInicial(),
          sinaisMata: SINAIS_MATA_INICIAIS,
          alquimia: ESTADO_ALQUIMIA_INICIAL,
          sucata: ESTADO_SUCATA_INICIAL,
          criadaEm: agora,
          atualizadaEm: agora,
        };

        // addDoc gera ID automático; o converter remove `id` na escrita
        const docRef = await addDoc(colRef, novaFicha as Ficha);

        // Retorna a ficha completa com o ID gerado
        return { ...novaFicha, id: docRef.id };
      } catch (erro) {
        handleError("Não foi possível criar a ficha", erro);
      }
    },

/** Remove valores undefined e null antes de salvar — o toFirestore rejeita undefined. */
    async salvar(ficha: Ficha): Promise<void> {
      assertConfigured("salvar");
      try {
        const db = getFirestore();
        const docRef = fichaDoc(db, ficha.usuarioId, ficha.id).withConverter(fichaConverter);

        // Destructuring explícito — apenas campos conhecidos do tipo Ficha.
        // Isso evita que undefined de componentes internos (useState, etc.) sejam
        // espalhados para o Firestore via toFirestore().
        const {
          id, usuarioId, nome, lt, atributos, statusAtuais, cansaco, provisoes,
          pericias, equipamentos, sobrevivencia, condicoes, rituais, investigacao,
          sinaisMata, alquimia, sucata, criadaEm, atualizadaEm,
          classe, afinidadeElemental, retrato, vinculoNatural,
        } = ficha;

        const dadosParaSalvar: Ficha = {
          id,
          usuarioId,
          nome,
          lt,
          atributos,
          statusAtuais,
          cansaco,
          provisoes,
          pericias,
          equipamentos,
          sobrevivencia,
          condicoes,
          rituais,
          investigacao,
          sinaisMata,
          alquimia,
          sucata,
          criadaEm,
          atualizadaEm: new Date().toISOString(),
          classe,
          afinidadeElemental,
          retrato: retrato ?? null,
          vinculoNatural: vinculoNatural ?? null,
        };

        // setDoc com merge=true atualiza apenas os campos fornecidos
        await setDoc(docRef, dadosParaSalvar, { merge: true });
      } catch (erro) {
        handleError("Não foi possível salvar a ficha", erro);
      }
    },

    /** Remove a ficha do usuário. */
    async remover(usuarioId: string, fichaId: string): Promise<void> {
      assertConfigured("remover");
      try {
        const db = getFirestore();
        const docRef = fichaDoc(db, usuarioId, fichaId);
        await deleteDoc(docRef);
      } catch (erro) {
        handleError("Não foi possível remover a ficha", erro);
      }
    },
  };
}

