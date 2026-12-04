/**
 * Entidade central do sistema: uma ficha de personagem pertencente a uma conta.
 * Abas (perícias, equipamentos, sobrevivência, condições, rituais) serão
 * agregadas aqui nas próximas etapas, cada qual com seu módulo em domain/.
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

export type Ficha = {
  id: string;
  /** Conta dona da ficha (um usuário pode ter várias — mestre de campanhas). */
  usuarioId: string;
  nome: string;
  classe: Classe | null;
  atributos: Atributos;
  statusAtuais: StatusAtuais;
  /** Datas em ISO 8601. */
  criadaEm: string;
  atualizadaEm: string;
};

/** Máximos derivados dos atributos — alias de domínio para `calcularStatus`. */
export function statusMaximos(atributos: Atributos): StatusDerivados {
  return calcularStatus(atributos);
}
