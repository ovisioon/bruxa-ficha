/**
 * Implementação Supabase de `AuthService` (nome de usuário + senha).
 *
 * O e-mail exigido pelo Supabase é gerado internamente a partir do username
 * (ver `usuario.ts`) e nunca sai deste módulo. Para adotar Firebase Auth no
 * futuro, crie `firebase.ts` implementando a mesma interface.
 */

import type { AuthError, Session as SupabaseSession } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";

import { createClient } from "@/lib/supabase/client";

import type { AuthService, Session } from "./types";
import { emailInterno, usernameDoEmailInterno } from "./usuario";

/** Erros comuns do provedor traduzidos para a linguagem do jogador. */
const MENSAGENS_DE_ERRO: Record<string, string> = {
  invalid_credentials: "Nome de usuário ou senha incorretos.",
  invalid_login_credentials: "Nome de usuário ou senha incorretos.",
  user_already_exists: "Este nome de usuário já está em uso.",
  email_not_confirmed:
    "Cadastro aguardando confirmação de e-mail. Desative 'Confirm email' no painel Supabase (Authentication → Sign In / Providers) para usar só nome de usuário.",
  weak_password: "A senha deve ter pelo menos 6 caracteres.",
  over_request_rate_limit: "Muitas tentativas seguidas. Aguarde um momento.",
  user_banned: "Esta conta está suspensa.",
  email_address_invalid: "Este nome de usuário não pode ser cadastrado. Verifique o nome e tente novamente.",
  over_email_send_rate_limit: "Muitos cadastros seguidos. Aguarde alguns minutos e tente de novo.",
};

function traduzirErro(erro: AuthError): Error {
  return new Error(MENSAGENS_DE_ERRO[erro.code ?? ""] ?? erro.message);
}

function toSession(
  supabaseSession: SupabaseSession | null,
): Session | null {
  const user = supabaseSession?.user;
  if (!user) return null;

  // Fonte preferencial: metadado gravado no cadastro; fallback: e-mail sintético.
  const username =
    typeof user.user_metadata?.username === "string" &&
    user.user_metadata.username.length > 0
      ? user.user_metadata.username
      : usernameDoEmailInterno(user.email);

  if (!username) return null;
  return { userId: user.id, username };
}

function configurado(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

export function createSupabaseAuthService(): AuthService {
  // Cliente criado sob demanda: o app renderiza (inclusive na pré-renderização
  // do build) mesmo sem .env.local — a configuração só é exigida ao usar auth.
  let cliente: SupabaseClient | null = null;

  function client(): SupabaseClient {
    cliente ??= createClient();
    return cliente;
  }

  return {
    async signIn(username, password) {
      const { data, error } = await client().auth.signInWithPassword({
        email: emailInterno(username),
        password,
      });
      if (error) throw traduzirErro(error);

      const session = toSession(data.session);
      if (!session) throw new Error("Não foi possível iniciar a sessão.");
      return session;
    },

    async signUp(username, password) {
      const { data, error } = await client().auth.signUp({
        email: emailInterno(username),
        password,
        options: { data: { username } },
      });
      if (error) throw traduzirErro(error);

      const session = toSession(data.session);
      if (!session) {
        throw new Error(
          "Cadastro criado, mas o projeto exige confirmação de e-mail. Desative 'Confirm email' no painel Supabase (Authentication → Sign In / Providers).",
        );
      }
      return session;
    },

    async signOut() {
      const { error } = await client().auth.signOut();
      if (error) throw error;
    },

    async getSession() {
      if (!configurado()) return null;
      const { data } = await client().auth.getSession();
      return toSession(data.session);
    },

    onSessionChange(callback) {
      if (!configurado()) return () => {};
      const { data } = client().auth.onAuthStateChange((_event, session) => {
        callback(toSession(session));
      });
      return () => data.subscription.unsubscribe();
    },
  };
}
