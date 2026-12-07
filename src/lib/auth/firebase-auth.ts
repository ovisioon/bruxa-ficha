"use client";

/**
 * Implementação Firebase Auth de `AuthService` (nome de usuário + senha).
 *
 * O Firebase Auth exige e-mail; usamos o mesmo mapeamento do Supabase:
 * `<username>@ficha-bruxaria.com` (ver `usuario.ts`).
 * O username é armazenado em `displayName` do perfil do usuário Firebase.
 */

import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  updateProfile,
  setPersistence,
  browserLocalPersistence,
  type User,
  type Auth,
} from "firebase/auth";

import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase/client";
import type { AuthService, Session } from "./types";
import {
  emailInterno,
  usernameDoEmailInterno,
  normalizarUsername,
  validarUsername,
  validarSenha,
} from "./usuario";

/** Erros comuns do Firebase Auth traduzidos para a linguagem do jogador. */
const MENSAGENS_DE_ERRO: Record<string, string> = {
  "auth/invalid-credential": "Nome de usuário ou senha incorretos.",
  "auth/wrong-password": "Nome de usuário ou senha incorretos.",
  "auth/user-not-found": "Nome de usuário ou senha incorretos.",
  "auth/email-already-in-use": "Este nome de usuário já está em uso.",
  "auth/weak-password": "A senha deve ter pelo menos 6 caracteres.",
  "auth/too-many-requests": "Muitas tentativas seguidas. Aguarde um momento.",
  "auth/user-disabled": "Esta conta está suspensa.",
  "auth/invalid-email": "Este nome de usuário não pode ser cadastrado. Verifique o nome e tente novamente.",
  "auth/operation-not-allowed": "Autenticação por e-mail/senha não está habilitada no console Firebase.",
};

function traduzirErro(erro: unknown): Error {
  if (erro instanceof Error) {
    const codigo = (erro as { code?: string }).code;
    if (codigo && MENSAGENS_DE_ERRO[codigo]) {
      return new Error(MENSAGENS_DE_ERRO[codigo]);
    }
    return erro;
  }
  return new Error("Erro de autenticação desconhecido.");
}

function toSession(user: User | null): Session | null {
  if (!user) return null;

  // Username vem do displayName (gravado no cadastro); fallback: e-mail sintético.
  const username =
    typeof user.displayName === "string" && user.displayName.length > 0
      ? user.displayName
      : usernameDoEmailInterno(user.email);

  if (!username) return null;
  return { userId: user.uid, username };
}

export function createFirebaseAuthService(): AuthService {
  let authInstance: Auth | null = null;

  function auth(): Auth {
    if (!isFirebaseConfigured()) {
      throw new Error(
        "Firebase não configurado: preencha as 6 variáveis NEXT_PUBLIC_FIREBASE_* em .env.local."
      );
    }
    if (!authInstance) {
      authInstance = getFirebaseAuth();
      // Persistência local (localStorage) para sobreviver a F5 / fechar aba
      setPersistence(authInstance, browserLocalPersistence).catch((e) => {
        console.warn("[auth] Falha ao definir persistência local:", e);
      });
    }
    return authInstance;
  }

  return {
    async signIn(username, password) {
      const normUsername = normalizarUsername(username);
      const email = emailInterno(normUsername);

      try {
        const { user } = await signInWithEmailAndPassword(auth(), email, password);
        const session = toSession(user);
        if (!session) throw new Error("Não foi possível iniciar a sessão.");
        return session;
      } catch (erro) {
        throw traduzirErro(erro);
      }
    },

    async signUp(username, password) {
      const normUsername = normalizarUsername(username);

      // Validação de domínio (mesma do Supabase)
      const erroUsername = validarUsername(normUsername);
      if (erroUsername) throw new Error(erroUsername);

      const erroSenha = validarSenha(password);
      if (erroSenha) throw new Error(erroSenha);

      const email = emailInterno(normUsername);

      try {
        const { user } = await createUserWithEmailAndPassword(auth(), email, password);

        // Grava username no displayName para recuperação futura
        await updateProfile(user, { displayName: normUsername });

        const session = toSession(user);
        if (!session) {
          throw new Error("Cadastro criado, mas não foi possível obter a sessão.");
        }
        return session;
      } catch (erro) {
        throw traduzirErro(erro);
      }
    },

    async signOut() {
      try {
        await firebaseSignOut(auth());
      } catch (erro) {
        throw traduzirErro(erro);
      }
    },

    async getSession() {
      if (!isFirebaseConfigured()) return null;
      const user = auth().currentUser;
      return toSession(user);
    },

    onSessionChange(callback) {
      if (!isFirebaseConfigured()) return () => {};

      const unsubscribe = onAuthStateChanged(auth(), (user) => {
        callback(toSession(user));
      });
      return unsubscribe;
    },
  };
}