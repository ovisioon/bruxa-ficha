/**
 * Nome de usuário: a única credencial de identidade visível para o jogador.
 *
 * O Supabase Auth exige um campo de e-mail, então geramos um e-mail SINTÉTICO
 * interno (`<username>@<DOMINIO_INTERNO>`) por baixo dos panos. O usuário nunca
 * vê ou informa um e-mail. Uma implementação futura (ex.: Firebase Auth)
 * aplica o mesmo mapeamento dentro do próprio módulo.
 */

/** Domínio reservado da aplicação — nunca recebe e-mails reais. */
export const DOMINIO_INTERNO = "ficha-bruxaria.interno";

export const USERNAME_MIN = 3;
export const USERNAME_MAX = 24;

/** Trim + minúsculas: usernames são case-insensitive. */
export function normalizarUsername(input: string): string {
  return input.trim().toLowerCase();
}

/** Retorna a mensagem de erro se inválido, ou `null` se válido. */
export function validarUsername(username: string): string | null {
  if (username.length < USERNAME_MIN || username.length > USERNAME_MAX) {
    return `O nome de usuário deve ter entre ${USERNAME_MIN} e ${USERNAME_MAX} caracteres.`;
  }
  if (!/^[a-z0-9._-]+$/.test(username)) {
    return "Use apenas letras sem acento, números, ponto, hífen ou sublinhado.";
  }
  return null;
}

/** Mensagem de erro da senha, ou `null` se válida. */
export function validarSenha(senha: string): string | null {
  if (senha.length < 6) {
    return "A senha deve ter pelo menos 6 caracteres.";
  }
  return null;
}

/** Mapeia nome de usuário → e-mail sintético usado no provedor de auth. */
export function emailInterno(username: string): string {
  return `${username}@${DOMINIO_INTERNO}`;
}

/** Recupera o nome de usuário de um e-mail sintético; `null` se for outro e-mail. */
export function usernameDoEmailInterno(email: string | null | undefined): string | null {
  if (!email) return null;
  const separado = email.split("@");
  if (separado.length !== 2 || separado[1] !== DOMINIO_INTERNO) return null;
  return separado[0];
}
