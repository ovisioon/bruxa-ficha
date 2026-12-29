/**
 * Defesas do personagem (Livro do Jogador, cap. 3 — Combate).
 *
 * Regras isoladas aqui (domínio puro, sem React/Firebase):
 * - Defesa Passiva = 10 + Instinto + total de Reflexos + melhor proteção equipada.
 *   Sempre ativa, não gasta ação nem reação; o atacante precisa igualar ou superar.
 * - Defesa Ativa = Defesa Passiva + 2, gastando a REAÇÃO (1 por rodada, declarada
 *   antes de saber se o ataque acerta; não acumula 2 reações no mesmo ataque):
 *   • Aparar: corpo a corpo, com arma/objeto adequado.
 *   • Bloquear: com escudo ou proteção adequada.
 *   • Esquivar: contra ataque perceptível (usa reflexos/movimentação).
 * - Resistência Sobrenatural = 10 + Vontade + total de Enraizamento.
 *   Usada contra efeitos mentais, possessões, maldições e influências
 *   sobrenaturais (a menos que a habilidade peça disputa direta).
 * - Bônus de proteções NÃO se somam entre si: apenas o maior aplica
 *   (regra de `bonusDefesaAtivo`, em equipamentos.ts).
 * - Nada aqui é armazenado na ficha: tudo é recalculado a partir de
 *   atributos, perícias e inventário (mesma filosofia de status.ts).
 */

import type { Atributos } from "./atributos";
import type { Equipamento, Pericia } from "./ficha";
import { totalPericia } from "./pericias";
import { bonusDefesaAtivo } from "./equipamentos";
import type { EstadoCondicao } from "./condicoes";

/** Base das fórmulas de defesa. */
export const BASE_DEFESA = 10;

/** Bônus da defesa ativa (Aparar/Bloquear/Esquivar) — consome a reação da rodada. */
export const BONUS_DEFESA_ATIVA = 2;

/** Modos de defesa ativa (um por rodada). Estado de CENA — nunca persistido. */
export const MODOS_DEFESA_ATIVA = ["nenhum", "aparar", "bloquear", "esquivar"] as const;

export type ModoDefesaAtiva = (typeof MODOS_DEFESA_ATIVA)[number];

export const ROTULO_MODO_DEFESA: Record<ModoDefesaAtiva, string> = {
  nenhum: "Nenhuma",
  aparar: "Aparar",
  bloquear: "Bloquear",
  esquivar: "Esquivar",
};

/** Descrição curta de cada modo (tooltip da UI). */
export const DESCRICAO_MODO_DEFESA: Record<ModoDefesaAtiva, string> = {
  nenhum: "Sem reação declarada — apenas a Defesa Passiva aplica.",
  aparar: `+${BONUS_DEFESA_ATIVA} na Defesa contra ataque corpo a corpo (com arma/objeto adequado). Usa a reação.`,
  bloquear: `+${BONUS_DEFESA_ATIVA} na Defesa usando escudo ou proteção adequada. Usa a reação.`,
  esquivar: `+${BONUS_DEFESA_ATIVA} na Defesa usando reflexos/movimentação em ataque perceptível. Usa a reação.`,
};

/** Defesas derivadas — recalculadas, nunca armazenadas. */
export type Defesas = {
  /** 10 + Instinto + Reflexos + melhor proteção equipada (sempre ativa). */
  passiva: number;
  /** Passiva + 2 — quando a reação é gasta com Aparar/Bloquear/Esquivar. */
  ativa: number;
  /** 10 + Vontade + Enraizamento (efeitos mentais/sobrenaturais). */
  resistenciaSobrenatural: number;
  /** Melhor bônus de proteção equipada (0 se nenhuma). */
  bonusProtecao: number;
};

/**
 * Calcula as defesas da ficha a partir de atributos, perícias e inventário.
 * Pura: reage automaticamente a qualquer mudança nas entradas.
 */
export function calcularDefesas(
  atributos: Atributos,
  pericias: Pericia[],
  inventario: Equipamento[],
): Defesas {
  const reflexos = pericias.find((p) => p.id === "reflexos");
  const enraizamento = pericias.find((p) => p.id === "enraizamento");
  const bonusProtecao = bonusDefesaAtivo(inventario);

  const passiva =
    BASE_DEFESA +
    (atributos.instinto ?? 0) +
    (reflexos ? totalPericia(atributos, reflexos) : 0) +
    bonusProtecao;

  return {
    passiva,
    ativa: passiva + BONUS_DEFESA_ATIVA,
    resistenciaSobrenatural:
      BASE_DEFESA + (atributos.vontade ?? 0) + (enraizamento ? totalPericia(atributos, enraizamento) : 0),
    bonusProtecao,
  };
}

/** Rótulos compactos do cálculo, ex.: "10 + 2 + 3 + 1" (base + atributo + perícia + proteção). */
export function rotuloCalculoDefesaPassiva(atributos: Atributos, pericias: Pericia[], inventario: Equipamento[]): string {
  const reflexos = pericias.find((p) => p.id === "reflexos");
  const partes = [String(BASE_DEFESA), String(atributos.instinto ?? 0), String(reflexos ? totalPericia(atributos, reflexos) : 0)];
  const protecao = bonusDefesaAtivo(inventario);
  if (protecao > 0) partes.push(String(protecao));
  return partes.join(" + ");
}

export function rotuloCalculoResistenciaSobrenatural(atributos: Atributos, pericias: Pericia[]): string {
  const enraizamento = pericias.find((p) => p.id === "enraizamento");
  return [String(BASE_DEFESA), String(atributos.vontade ?? 0), String(enraizamento ? totalPericia(atributos, enraizamento) : 0)].join(" + ");
}

/**
 * Condições que interferem na defesa, com o efeito aplicável.
 * Não altera os números (dependem do tipo de ataque) — apenas alerta a UI:
 * - Atordoado: não pode usar reação → defesa ativa indisponível.
 * - Caído: ataques corpo a corpo contra o alvo recebem +2 (à distância não).
 * - Preso: não pode esquivar de ataques que exijam deslocamento.
 */
export function avisosCondicaoDefesa(condicoes: EstadoCondicao[]): string[] {
  const ativa = (id: string) => condicoes.some((c) => c.id === id && c.ativa);
  const avisos: string[] = [];
  if (ativa("atordoado")) {
    avisos.push("Atordoado: não pode usar reação — Defesa Ativa indisponível.");
  }
  if (ativa("caido")) {
    avisos.push("Caído: ataques corpo a corpo contra você recebem +2 (à distância não).");
  }
  if (ativa("preso")) {
    avisos.push("Preso: não pode esquivar de ataques que exijam deslocamento.");
  }
  return avisos;
}

/** Ids de condição que BLOQUEIAM a defesa ativa (reação indisponível). */
export function condicoesQueBloqueiamReacao(condicoes: EstadoCondicao[]): boolean {
  return condicoes.some((c) => c.id === "atordoado" && c.ativa);
}

/** Regras de referência para UI/tooltip. */
export const REGRA_DEFESA_PASSIVA = `Defesa Passiva = ${BASE_DEFESA} + Instinto + Reflexos + proteção equipada. Sempre ativa; não gasta ação nem reação. O atacante precisa igualar ou superar.`;
export const REGRA_DEFESA_ATIVA = `Defesa Ativa = Defesa Passiva + ${BONUS_DEFESA_ATIVA}, gastando a reação (1 por rodada), declarada antes de saber se o ataque acerta. Aparar (corpo a corpo), Bloquear (escudo) ou Esquivar (ataque perceptível).`;
export const REGRA_RESISTENCIA_SOBRENATURAL = `Resistência Sobrenatural = ${BASE_DEFESA} + Vontade + Enraizamento. Contra efeitos mentais, possessões, maldições e influências sobrenaturais.`;
export const REGRA_DEFESAS_GERAL = `${REGRA_DEFESA_PASSIVA} ${REGRA_DEFESA_ATIVA} ${REGRA_RESISTENCIA_SOBRENATURAL}`;
