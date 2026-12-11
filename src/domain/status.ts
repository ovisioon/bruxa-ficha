/**
 * Barras de status derivadas dos atributos.
 * Os máximos NUNCA são armazenados: sempre recalculados a partir dos atributos,
 * para que as barras se atualizem sozinhas quando os atributos mudarem.
 *
 * Regras de status zero (consequências de atingir 0):
 * - Vitalidade 0: Inconsciente e Morrendo (inicia contagem de morte).
 * - Sanidade 0: Colapso Mental (quebra psicológica, o Mestre assume narrativamente).
 * - Seiva 0: Incapaz de pagar custos mágicos/sobrenaturais de Seiva.
 */

import type { Atributos } from "./atributos";

/** Vitalidade = 8 × Corpo — resistência física. */
export function calcularVitalidade(corpo: number): number {
  return 8 * corpo;
}

/** Seiva = 3 + Saber + Vontade — recurso para magia e rituais. */
export function calcularSeiva(saber: number, vontade: number): number {
  return 3 + saber + vontade;
}

/** Sanidade = 8 × Vontade — resistência ao horror. */
export function calcularSanidade(vontade: number): number {
  return 8 * vontade;
}

export type StatusDerivados = {
  vitalidade: number;
  seiva: number;
  sanidade: number;
};

/** Calcula os 3 status máximos a partir do bloco completo de atributos. */
export function calcularStatus(atributos: Atributos): StatusDerivados {
  return {
    vitalidade: calcularVitalidade(atributos.corpo),
    seiva: calcularSeiva(atributos.saber, atributos.vontade),
    sanidade: calcularSanidade(atributos.vontade),
  };
}

// ── Consequências de status zero ────────────────────────────────────────

export type StatusZero =
  | "vitalidade-zero"
  | "sanidade-zero"
  | "seiva-zero";

export const ROTULO_STATUS_ZERO: Record<StatusZero, string> = {
  "vitalidade-zero": "Inconsciente e Morrendo",
  "sanidade-zero": "Colapso Mental",
  "seiva-zero": "Sem Seiva",
};

export const EFEITO_STATUS_ZERO: Record<StatusZero, string> = {
  "vitalidade-zero":
    "Vitalidade chegou a 0: o personagem fica INCONSCIENTE e começa a MORRER. No início de cada turno, faz teste de morte (Corpo CD 12). Sucesso: estabiliza (continua inconsciente). Falha: piora. 3 falhas = morte. Estabilização por aliado: Medicina CD 12 ou cura mágica.",
  "sanidade-zero":
    "Sanidade chegou a 0: COLAPSO MENTAL. O personagem sofre uma quebra psicológica — o Mestre assume o controle narrativo (fuga, catatonia, surto, amnésia, etc.). Recuperação exige terapia, ritual, ou arco narrativo dedicado.",
  "seiva-zero":
    "Seiva chegou a 0: o personagem NÃO PODE pagar custos de Seiva para rituais, magias ou habilidades sobrenaturais que exijam Seiva. Pode recuperar Seiva via descanso, Vínculo Natural, poções, ou rituais específicos.",
};

/** Verifica quais status estão em zero e retorna lista de consequências ativas. */
export function verificarStatusZero(
  statusAtuais: { vitalidade: number; seiva: number; sanidade: number },
): StatusZero[] {
  const resultados: StatusZero[] = [];
  if (statusAtuais.vitalidade <= 0) resultados.push("vitalidade-zero");
  if (statusAtuais.sanidade <= 0) resultados.push("sanidade-zero");
  if (statusAtuais.seiva <= 0) resultados.push("seiva-zero");
  return resultados;
}

/** true se o personagem pode gastar Seiva (tem pelo menos 1). */
export function podeGastarSeiva(seivaAtual: number, custo: number): boolean {
  return seivaAtual >= custo && custo > 0;
}

/** Mensagem de aviso quando tenta gastar Seiva sem ter. */
export function avisoSeivaInsuficiente(seivaAtual: number, custo: number): string {
  if (seivaAtual <= 0) {
    return `Sem Seiva (${seivaAtual}): não pode conjurar rituais nem usar habilidades que custem Seiva. Recupere Seiva via descanso, Vínculo Natural, ou itens.`;
  }
  return `Seiva insuficiente: precisa de ${custo}, você tem ${seivaAtual}.`;
}
