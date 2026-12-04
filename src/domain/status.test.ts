import { describe, expect, it } from "vitest";

import type { Atributos } from "./atributos";
import {
  calcularSanidade,
  calcularSeiva,
  calcularStatus,
  calcularVitalidade,
} from "./status";

describe("fórmulas de status", () => {
  it("Vitalidade = 8 × Corpo", () => {
    expect(calcularVitalidade(1)).toBe(8);
    expect(calcularVitalidade(2)).toBe(16);
    expect(calcularVitalidade(5)).toBe(40);
  });

  it("Seiva = 3 + Saber + Vontade", () => {
    expect(calcularSeiva(1, 1)).toBe(5);
    expect(calcularSeiva(4, 3)).toBe(10);
    expect(calcularSeiva(0, 0)).toBe(3);
  });

  it("Sanidade = 8 × Vontade", () => {
    expect(calcularSanidade(1)).toBe(8);
    expect(calcularSanidade(2)).toBe(16);
    expect(calcularSanidade(5)).toBe(40);
  });

  it("calcula os 3 status a partir do bloco de atributos", () => {
    const atributos: Atributos = { corpo: 3, instinto: 4, saber: 2, vontade: 3 };

    expect(calcularStatus(atributos)).toEqual({
      vitalidade: 24, // 8 × 3
      seiva: 8, // 3 + 2 + 3
      sanidade: 24, // 8 × 3
    });
  });

  it("atributos independentes não afetam status alheios", () => {
    const base: Atributos = { corpo: 2, instinto: 1, saber: 2, vontade: 2 };
    const instintoAumentado = { ...base, instinto: 9 };

    // Instinto não entra em nenhuma fórmula (por ora, só afinidades de perícias).
    expect(calcularStatus(instintoAumentado)).toEqual(calcularStatus(base));
  });
});
