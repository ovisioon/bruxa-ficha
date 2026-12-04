/**
 * Abstração do serviço de autenticação.
 *
 * A identidade do jogador é SEMPRE nome de usuário + senha — e-mail é um
 * detalhe interno do provedor (ver `usuario.ts`). A aplicação depende desta
 * interface, nunca de `@supabase/*` diretamente: integrar Firebase Auth no
 * futuro significa criar `lib/auth/firebase.ts` com a mesma interface.
 */

export type Session = {
  userId: string;
  username: string;
};

export interface AuthService {
  /** Entrar com nome de usuário e senha. */
  signIn(username: string, password: string): Promise<Session>;

  /** Criar conta com nome de usuário e senha. */
  signUp(username: string, password: string): Promise<Session>;

  signOut(): Promise<void>;

  /** Sessão vigente, ou `null` se deslogado. */
  getSession(): Promise<Session | null>;

  /** Observa mudanças de sessão; retorna a função de cancelamento. */
  onSessionChange(callback: (session: Session | null) => void): () => void;
}
