/**
 * Nomes de collections e helpers de referência tipados para Firestore.
 *
 * Estrutura:
 *   /users/{uid}                    → documento do perfil do usuário
 *   /users/{uid}/fichas/{fichaId}   → subcollection de fichas do usuário
 *
 * As Security Rules (firestore.rules) exigem request.auth.uid == uid
 * para qualquer operação nessas paths.
 */

import { collection, doc, type Firestore, type CollectionReference, type DocumentReference } from "firebase/firestore";
import type { Ficha } from "@/domain/ficha";

/** Nome da collection raiz de usuários. */
export const USERS_COLLECTION = "users" as const;

/** Nome da subcollection de fichas dentro de cada usuário. */
export const FICHAS_SUBCOLLECTION = "fichas" as const;

/** Referência tipada à collection de fichas de um usuário. */
export function fichasCol(firestore: Firestore, uid: string): CollectionReference<Ficha> {
  return collection(firestore, USERS_COLLECTION, uid, FICHAS_SUBCOLLECTION) as CollectionReference<Ficha>;
}

/** Referência tipada a uma ficha específica. */
export function fichaDoc(firestore: Firestore, uid: string, fichaId: string): DocumentReference<Ficha> {
  return doc(firestore, USERS_COLLECTION, uid, FICHAS_SUBCOLLECTION, fichaId) as DocumentReference<Ficha>;
}

/** Referência ao documento de perfil do usuário. */
export function userDoc(firestore: Firestore, uid: string): DocumentReference {
  return doc(firestore, USERS_COLLECTION, uid);
}