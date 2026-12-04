/**
 * Implementação Supabase de `AuthProvider`.
 * Para adotar Firebase no futuro, crie `firebase.ts` com a mesma interface.
 */

import type { Session as SupabaseSession } from "@supabase/supabase-js";

import { createClient } from "@/lib/supabase/client";

import type { AuthProvider, Session } from "./types";

function toSession(supabaseSession: SupabaseSession | null): Session | null {
  if (!supabaseSession?.user) return null;
  return {
    userId: supabaseSession.user.id,
    email: supabaseSession.user.email ?? null,
  };
}

export function createSupabaseAuthProvider(): AuthProvider {
  const supabase = createClient();

  return {
    async signIn(email, password) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;

      const session = toSession(data.session);
      if (!session) throw new Error("Sessão não retornada após entrar.");
      return session;
    },

    async signUp(email, password) {
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) throw error;

      const session = toSession(data.session);
      if (!session) {
        throw new Error("Confirme o e-mail para concluir o cadastro.");
      }
      return session;
    },

    async signOut() {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    },

    async getSession() {
      const { data } = await supabase.auth.getSession();
      return toSession(data.session);
    },

    onSessionChange(callback) {
      const { data } = supabase.auth.onAuthStateChange((_event, session) => {
        callback(toSession(session));
      });
      return () => data.subscription.unsubscribe();
    },
  };
}
