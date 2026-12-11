/**
 * Perícias: catálogo oficial, cálculo de total e regras de distribuição.
 *
 * Regras isoladas aqui (domínio puro, sem React/Firebase):
 * - Total da perícia = valor do atributo base + bônus de treinamento (0–2).
 * - Distribuição inicial de referência: 1 perícia com +2, 5 com +1, restante 0.
 *   É apenas REFERÊNCIA — nunca bloqueia ajustes livres do jogador/mestre.
 * - Cada classe tem uma perícia favorecida (destaque visual na ficha).
 */

import type { Atributos, Atributo } from "./atributos";
import { ROTULO_ATRIBUTO } from "./atributos";
import type { Classe, Pericia } from "./ficha";

/** Bônus de treinamento: 0 (sem treino), 1 (treinada), 2 (veterana). */
export type BonusPericia = 0 | 1 | 2;

export const BONUS_MAXIMO = 2;

export const ROTULO_BONUS: Record<BonusPericia, string> = {
  0: "Sem treino",
  1: "Treinada",
  2: "Veterana",
};

type DefinicaoPericia = {
  id: string;
  nome: string;
  atributoBase: Atributo;
};

/** As 29 perícias oficiais, na ordem canônica do sistema. */
const DEFINICOES: DefinicaoPericia[] = [
  { id: "acrobacia", nome: "Acrobacia", atributoBase: "corpo" },
  { id: "adestramento", nome: "Adestramento", atributoBase: "instinto" },
  { id: "artes", nome: "Artes", atributoBase: "saber" },
  { id: "atletismo", nome: "Atletismo", atributoBase: "corpo" },
  { id: "atualidades", nome: "Atualidades", atributoBase: "saber" },
  { id: "ciencias", nome: "Ciências", atributoBase: "saber" },
  { id: "crime", nome: "Crime", atributoBase: "instinto" },
  { id: "diplomacia", nome: "Diplomacia", atributoBase: "vontade" },
  { id: "enganacao", nome: "Enganação", atributoBase: "vontade" },
  { id: "enraizamento", nome: "Enraizamento", atributoBase: "vontade" },
  { id: "fortitude", nome: "Fortitude", atributoBase: "corpo" },
  { id: "furtividade", nome: "Furtividade", atributoBase: "instinto" },
  { id: "herbalismo", nome: "Herbalismo", atributoBase: "saber" },
  { id: "iniciativa", nome: "Iniciativa", atributoBase: "instinto" },
  { id: "intimidacao", nome: "Intimidação", atributoBase: "vontade" },
  { id: "intuicao", nome: "Intuição", atributoBase: "instinto" },
  { id: "investigacao", nome: "Investigação", atributoBase: "saber" },
  { id: "luta", nome: "Luta", atributoBase: "corpo" },
  { id: "medicina", nome: "Medicina", atributoBase: "saber" },
  { id: "ocultismo", nome: "Ocultismo", atributoBase: "saber" },
  { id: "percepcao", nome: "Percepção", atributoBase: "instinto" },
  { id: "pilotagem", nome: "Pilotagem", atributoBase: "instinto" },
  { id: "pontaria", nome: "Pontaria", atributoBase: "instinto" },
  { id: "profissao", nome: "Profissão", atributoBase: "saber" },
  { id: "reflexos", nome: "Reflexos", atributoBase: "instinto" },
  { id: "religiao", nome: "Religião", atributoBase: "saber" },
  { id: "sobrevivencia", nome: "Sobrevivência", atributoBase: "instinto" },
  { id: "tatica", nome: "Tática", atributoBase: "saber" },
  { id: "tecnologia", nome: "Tecnologia", atributoBase: "saber" },
];

/** Catálogo oficial completo (29 perícias), com bônus 0. */
export const PERICIAS_OFICIAIS: readonly Pericia[] = DEFINICOES.map((d) => ({
  id: d.id,
  nome: d.nome,
  atributoBase: d.atributoBase,
  bonus: 0 as BonusPericia,
}));

/** Lista inicial de perícias para uma ficha nova (todas com bônus 0). */
export function periciasIniciais(): Pericia[] {
  return PERICIAS_OFICIAIS.map((p) => ({ ...p }));
}

/** Perícia favorecida de cada classe (destaque visual). */
export const PERICIA_FAVORECIDA: Record<Classe, string> = {
  "bruxaria-natural": "herbalismo",
  "bruxaria-cosmica": "ocultismo",
  "bruxaria-domestica": "medicina",
  "bruxaria-elemental": "sobrevivencia",
  "bruxaria-caos": "enganacao",
  "cigana-natural": "sobrevivencia",
  "cigana-elemental": "percepcao",
  "cigana-caos": "intuicao",
};

/** Normaliza qualquer número para um bônus válido (0–2). */
export function limitarBonus(valor: number): BonusPericia {
  const inteiro = Math.round(valor);
  if (inteiro <= 0) return 0;
  if (inteiro >= BONUS_MAXIMO) return BONUS_MAXIMO;
  return inteiro as BonusPericia;
}

/**
 * Total da perícia = atributo base + bônus de treinamento.
 * Puro: reage automaticamente a mudanças de atributo ou bônus.
 */
export function totalPericia(atributos: Atributos, pericia: Pericia): number {
  return (atributos[pericia.atributoBase] ?? 0) + pericia.bonus;
}

/** Rótulo compacto do cálculo, ex.: "3+2". */
export function rotuloCalculoPericia(
  atributos: Atributos,
  pericia: Pericia,
): string {
  return `${atributos[pericia.atributoBase] ?? 0}+${pericia.bonus}`;
}

/** Rótulo do atributo base da perícia ("Corpo", "Instinto"…). */
export function rotuloAtributoPericia(pericia: Pericia): string {
  return ROTULO_ATRIBUTO[pericia.atributoBase];
}

/** Distribuição inicial de referência: 1× +2 e 5× +1. */
export const DISTRIBUICAO_INICIAL = {
  comDois: 1,
  comUm: 5,
} as const;

export type SituacaoDistribuicao = "dentro" | "abaixo" | "acima";

export type EstadoDistribuicao = {
  usadosDois: number;
  usadosUm: number;
  baseDois: number;
  baseUm: number;
  /** Vagas excedidas em +2 / +1 (0 se nenhuma). */
  excedenteDois: number;
  excedenteUm: number;
  /** Vagas ainda disponíveis em +2 / +1 (0 se nenhuma). */
  restanteDois: number;
  restanteUm: number;
  /** Comparação geral com a distribuição inicial de referência. */
  situacao: SituacaoDistribuicao;
};

/**
 * Compara o treinamento atual com a distribuição inicial de referência.
 * Nunca bloqueia: só descreve onde a ficha está em relação à base.
 */
export function estadoDistribuicao(pericias: Pericia[]): EstadoDistribuicao {
  const usadosDois = pericias.filter((p) => p.bonus === 2).length;
  const usadosUm = pericias.filter((p) => p.bonus === 1).length;

  const excedenteDois = Math.max(0, usadosDois - DISTRIBUICAO_INICIAL.comDois);
  const excedenteUm = Math.max(0, usadosUm - DISTRIBUICAO_INICIAL.comUm);
  const restanteDois = Math.max(0, DISTRIBUICAO_INICIAL.comDois - usadosDois);
  const restanteUm = Math.max(0, DISTRIBUICAO_INICIAL.comUm - usadosUm);

  const acima = excedenteDois > 0 || excedenteUm > 0;
  const dentro = usadosDois === DISTRIBUICAO_INICIAL.comDois && usadosUm === DISTRIBUICAO_INICIAL.comUm;

  return {
    usadosDois,
    usadosUm,
    baseDois: DISTRIBUICAO_INICIAL.comDois,
    baseUm: DISTRIBUICAO_INICIAL.comUm,
    excedenteDois,
    excedenteUm,
    restanteDois,
    restanteUm,
    situacao: acima ? "acima" : dentro ? "dentro" : "abaixo",
  };
}

/**
 * Garante que a lista de perícias contenha as 29 oficiais, na ordem canônica.
 * Preserva bônus já salvos; aceita fichas antigas com campo legado `valor`
 * (0–5, reduzido para a escala 0–2). Perícias desconhecidas (criadas por
 * versões antigas) são mantidas no fim com bônus normalizado.
 */
export function garantirPericiasOficiais(pericias: Pericia[] | null | undefined): Pericia[] {
  const salvas = new Map((pericias ?? []).map((p) => [p.id, p]));

  const bonusNormalizado = (p: Pericia): BonusPericia => {
    const legado = (p as { valor?: unknown }).valor;
    return limitarBonus(Number(p.bonus ?? legado ?? 0));
  };

  const oficiais = PERICIAS_OFICIAIS.map((oficial) => {
    const salva = salvas.get(oficial.id);
    salvas.delete(oficial.id);
    return salva
      ? { id: salva.id, nome: salva.nome, atributoBase: salva.atributoBase, bonus: bonusNormalizado(salva) }
      : { ...oficial };
  });

  const extras = (pericias ?? [])
    .filter((p) => salvas.has(p.id))
    .map((p) => ({ id: p.id, nome: p.nome, atributoBase: p.atributoBase, bonus: bonusNormalizado(p) }));

  return [...oficiais, ...extras];
}