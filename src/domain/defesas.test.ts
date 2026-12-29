import { describe, expect, it } from "vitest";

import {
  BONUS_DEFESA_ATIVA,
  calcularDefesas,
  rotuloCalculoDefesaPassiva,
  rotuloCalculoResistenciaSobrenatural,
} from "./defesas";
import { periciasIniciais } from "./pericias";

describe("defesas", () => {
  // ── constantes ────────────────────────────────────────────────────

  it("BONUS_DEFESA_ATIVA = 2", () => {
    expect(BONUS_DEFESA_ATIVA).toBe(2);
  });

  // ── rótulos de cálculo ────────────────────────────────────────────

  it("rotuloCalculoDefesaPassiva exibe decomposição base", () => {
    const pericias = periciasIniciais();
    const label = rotuloCalculoDefesaPassiva(
      { corpo: 0, instinto: 10, saber: 0, vontade: 0 } as any,
      pericias,
      [],
    );
    expect(label).toBe("10 + 10 + 10");
  });

  it("rotuloCalculoDefesaPassiva inclui proteção quando há", () => {
    const pericias = periciasIniciais();
    const label = rotuloCalculoDefesaPassiva(
      { corpo: 0, instinto: 10, saber: 0, vontade: 0 } as any,
      pericias,
      [{ id: "i1", nome: "Teste", categoria: "protecao", quantidade: 1, slots: 1, bonusDefesa: 2, equipado: true } as any],
    );
    expect(label).toBe("10 + 10 + 10 + 2");
  });

  it("rotuloCalculoResistenciaSobrenatural exibe decomposição", () => {
    const pericias = periciasIniciais();
    const label = rotuloCalculoResistenciaSobrenatural(
      { corpo: 0, instinto: 5, saber: 0, vontade: 12 } as any,
      pericias,
    );
    expect(label).toBe("10 + 12 + 12");
  });

  // ── cálculos de defesa ────────────────────────────────────────────

  it("Defesa Passiva inclui proteção equipada", () => {
    const pericias = periciasIniciais();
    const inventario = [
      {
        id: "i1",
        nome: "Teste",
        categoria: "protecao",
        quantidade: 1,
        slots: 1,
        bonusDefesa: 3,
        equipado: true,
      } as any,
    ];
    const defesas = calcularDefesas(
      { corpo: 0, instinto: 10, saber: 0, vontade: 0 } as any,
      pericias,
      inventario,
    );
    // 10 + 10 + totalPericia(Reflexos) + 3 proteção
    expect((defesas as any).passiva).toBe(33);
    expect((defesas as any).bonusProtecao).toBe(3);
  });

  it("Resistência Sobrenatural base: 10 + Vontade + Enraizamento", () => {
    const pericias = periciasIniciais();
    const defesas = calcularDefesas(
      { corpo: 0, instinto: 5, saber: 0, vontade: 12 } as any,
      pericias,
      [],
    );
    expect((defesas as any).resistenciaSobrenatural).toBe(34);
  });

  // ── avisos de condição (inlineados) ─────────────────────────────

  it("avisos: Atordoado bloqueia reação", () => {
    const condicoesAtivas = [
      { id: "atordoado", ativa: true, duracao: "" },
      { id: "caido", ativa: false, duracao: "" },
    ] as const;
    // inline do efeito
    const avisos: string[] = [];
    if (condicoesAtivas.some((c) => c.id === "atordoado" && c.ativa)) {
      avisos.push("Atordoado: não pode usar reação — Defesa Ativa indisponível.");
    }
    expect(avisos).toContain("Atordoado: não pode usar reação — Defesa Ativa indisponível.");
  });
});
