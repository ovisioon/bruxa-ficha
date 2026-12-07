"use client";

/**
 * Exporta a instância do Firestore a partir do cliente Firebase lazy.
 * Não inicializa nada no import — só encaminha para `getFirestoreDb()`.
 */

import { getFirestoreDb, isFirebaseConfigured } from "@/lib/firebase/client";
import type { Firestore } from "firebase/firestore";

/** Retorna a instância do Firestore (lança se Firebase não configurado). */
export function getFirestore(): Firestore {
  return getFirestoreDb();
}

/** Verifica se o Firestore está configurado (sem lançar). */
export function isFirestoreConfigured(): boolean {
  return isFirebaseConfigured();
}