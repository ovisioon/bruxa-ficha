"use client";

/**
 * Ponte React do módulo de autenticação: expõe a sessão e as ações do
 * `AuthService` via contexto. A UI nunca fala com o provedor diretamente —
 * trocar Supabase por Firebase muda só a implementação injetada aqui.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { createFirebaseAuthService } from "./firebase-auth";
import type { AuthService, Session } from "./types";

type AuthContexto = {
  sessao: Session | null;
  /** `true` até a primeira leitura de sessão terminar. */
  carregando: boolean;
  entrar(username: string, password: string): Promise<void>;
  cadastrar(username: string, password: string): Promise<void>;
  sair(): Promise<void>;
};

const Contexto = createContext<AuthContexto | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [servico] = useState<AuthService>(() => createFirebaseAuthService());
  const [sessao, setSessao] = useState<Session | null>(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    let ativo = true;

    servico
      .getSession()
      .catch(() => null) // sem .env.local configurado: aparece deslogado
      .then((s) => {
        if (!ativo) return;
        setSessao(s);
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    const cancelar = servico.onSessionChange((s) => {
      if (ativo) setSessao(s);
    });

    return () => {
      ativo = false;
      cancelar();
    };
  }, [servico]);

  const entrar = useCallback(
    async (username: string, password: string) => {
      setSessao(await servico.signIn(username, password));
    },
    [servico],
  );

  const cadastrar = useCallback(
    async (username: string, password: string) => {
      setSessao(await servico.signUp(username, password));
    },
    [servico],
  );

  const sair = useCallback(async () => {
    await servico.signOut();
  }, [servico]);

  const valor = useMemo<AuthContexto>(
    () => ({ sessao, carregando, entrar, cadastrar, sair }),
    [sessao, carregando, entrar, cadastrar, sair],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useAuth(): AuthContexto {
  const ctx = useContext(Contexto);
  if (!ctx) {
    throw new Error("useAuth deve ser usado dentro de <AuthProvider>.");
  }
  return ctx;
}
