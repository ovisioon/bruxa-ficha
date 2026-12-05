/**
 * Entidade central do sistema: uma ficha de personagem pertencente a uma conta.
 * Abas (perícias, equipamentos, sobrevivência, condições, rituais) agregadas aqui.
 */

import type { Atributos } from "./atributos";
import { calcularStatus, type StatusDerivados } from "./status";

/** A classe define a lista de rituais disponíveis (aba Rituais & Magia). */
export const CLASSES = ["bruxarias", "ciganas"] as const;

export type Classe = (typeof CLASSES)[number];

export const ROTULO_CLASSE: Record<Classe, string> = {
  bruxarias: "Bruxarias",
  ciganas: "Ciganas",
};

/** Pontos atuais de cada barra (gasto/dano). Máximos são sempre derivados. */
export type StatusAtuais = {
  vitalidade: number;
  seiva: number;
  sanidade: number;
};

/** Perícia: nome, atributo base, valor (0-5), especialização opcional. */
export type Pericia = {
  id: string;
  nome: string;
  atributoBase: keyof Atributos;
  valor: number; // 0-5
  especializacao?: string;
};

/** Item de equipamento. */
export type Equipamento = {
  id: string;
  nome: string;
  quantidade: number;
  descricao?: string;
  equipado: boolean;
  peso?: number; // em kg
};

/** Recurso de sobrevivência (comida, água, bandagens, etc.). */
export type RecursoSobrevivencia = {
  id: string;
  nome: string;
  quantidade: number;
  unidade: string; // "un", "kg", "L", "dia"
};

/** Condição/aflição ativa no personagem. */
export type Condicao = {
  id: string;
  nome: string;
  descricao: string;
  severidade: "leve" | "moderada" | "grave" | "critica";
  fonte?: string; // ex.: "ritual", "combate", "doença"
};

/** Ritual conhecido pelo personagem. */
export type Ritual = {
  id: string;
  nome: string;
  classe: Classe;
  custoSeiva: number;
  descricao: string;
  nivel: number; // 1-5
  preparado: boolean; // se está preparado para uso imediato
};

/** Foto/retrato do personagem. */
export type Retrato = {
  url: string;
  alt: string;
};

/** Ficha completa — estado único para toda a aplicação. */
export type Ficha = {
  id: string;
  /** Conta dona da ficha (um usuário pode ter várias — mestre de campanhas). */
  usuarioId: string;
  nome: string;
  classe: Classe | null;
  /** URL da imagem de retrato (opcional). */
  retrato?: Retrato | null;
  /** Saldo de UM (Unidade Monetária). */
  um: number;
  atributos: Atributos;
  /** Status atuais (podem ser menores que os máximos por dano/gasto). */
  statusAtuais: StatusAtuais;
  /** Perícias conhecidas. */
  pericias: Pericia[];
  /** Equipamentos possuídos. */
  equipamentos: Equipamento[];
  /** Recursos de sobrevivência. */
  sobrevivencia: RecursoSobrevivencia[];
  /** Condições/aflições ativas. */
  condicoes: Condicao[];
  /** Rituais conhecidos. */
  rituais: Ritual[];
  /** Datas em ISO 8601. */
  criadaEm: string;
  atualizadaEm: string;
};

/** Ficha vazia com valores padrão — usada ao criar nova. */
export function fichaVazia(usuarioId: string, nome: string, classe: Classe | null): Ficha {
  const attrsZero: Atributos = { corpo: 0, instinto: 0, saber: 0, vontade: 0 };
  const statusZero = calcularStatus(attrsZero);
  const agora = new Date().toISOString();
  return {
    id: "", // será preenchido pelo banco
    usuarioId,
    nome,
    classe,
    retrato: null,
    um: 0,
    atributos: attrsZero,
    statusAtuais: statusZero,
    pericias: [],
    equipamentos: [],
    sobrevivencia: [],
    condicoes: [],
    rituais: [],
    criadaEm: agora,
    atualizadaEm: agora,
  };
}

/** Máximos derivados dos atributos — alias de domínio para `calcularStatus`. */
export function statusMaximos(atributos: Atributos): StatusDerivados {
  return calcularStatus(atributos);
}
