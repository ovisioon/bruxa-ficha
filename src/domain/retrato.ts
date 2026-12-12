/**
 * Helpers de retrato do personagem (validação de URL e iniciais de fallback).
 *
 * Compartilhados entre a ficha (`/fichas/[id]`) e a listagem (`/fichas`)
 * para renderizar miniaturas de forma consistente, sem dependências externas.
 */

/**
 * Verifica se a URL é uma imagem http(s) válida (não vazia, sem espaços).
 * URLs inválidas caem no avatar de fallback com iniciais.
 */
export function isUrlRetratoValida(url: string | null | undefined): boolean {
  if (!url || typeof url !== "string") return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const u = new URL(trimmed);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Iniciais do nome para o avatar de fallback (1–2 letras maiúsculas).
 * Ex.: "Corvo da Nevoa" → "CN"; "Lyra" → "L"; vazio → "?".
 */
export function iniciaisRetrato(nome?: string | null): string {
  if (!nome) return "?";
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return "?";
  if (partes.length === 1) return partes[0][0].toUpperCase();
  return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
}
