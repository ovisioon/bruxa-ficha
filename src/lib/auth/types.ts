/**
 * Abstração do provedor de autenticação.
 *
 * A aplicação depende desta interface — nunca de `@supabase/*` diretamente.
 * Assim, integrar/adoaptar Firebase no futuro significa criar
 * `lib/auth/firebase.ts` implementando a mesma interface, sem tocar na UI.
 */

export type Session = {
  userId: string;
  email: string | null;
};

export interface AuthProvider {
  /** Entrar com e-mail/senha (fluxo inicial da etapa de autenticação). */
  signIn(email: string, password: string): Promise<Session>;

  /** Criar conta com e-mail/senha. */
  signUp(email: string, password: string): Promise<Session>;

  signOut(): Promise<void>;

  /** Sessão vigente, ou `null` se deslogado. */
  getSession(): Promise<Session | null>;

  /** Observa mudanças de sessão; retorna a função de cancelamento. */
  onSessionChange(callback: (session: Session | null) => void): () => void;
}
