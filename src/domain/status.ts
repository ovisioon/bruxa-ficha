/**
 * Barras de status derivadas dos atributos.
 * Os máximos NUNCA são armazenados: sempre recalculados a partir dos atributos,
 * para que as barras se atualizem sozinhas quando os atributos mudarem.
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
