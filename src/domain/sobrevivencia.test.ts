import { describe, expect, it } from "vitest";

import {
  ESTADOS_PROVISOES,
  NIVEIS_CANSSACO,
  NIVEL_CANSSACO_MAXIMO,
  PENALIDADE_NIVEL_2,
  PROVISOES_INICIAIS,
  REGRA_NIVEL_CANSSACO,
  REGRA_PROVISOES,
  ROTULO_NIVEL_CANSSACO,
  ROTULO_PROVISOES,
  garantirProvisoes,
  limitarCansaco,
  mudarCansaco,
  provisoesEmRisco,
} from "./sobrevivencia";

describe("limitarCansaco", () => {
  it("clampa valores dentro de [0, 3]", () => {
    expect(limitarCansaco(-5)).toBe(0);
    expect(limitarCansaco(-1)).toBe(0);
    expect(limitarCansaco(0)).toBe(0);
    expect(limitarCansaco(1)).toBe(1);
    expect(limitarCansaco(2)).toBe(2);
    expect(limitarCansaco(3)).toBe(3);
    expect(limitarCansaco(4)).toBe(3);
    expect(limitarCansaco(100)).toBe(3);
  });

  it("arredonda decimais antes de clampar", () => {
    expect(limitarCansaco(1.4)).toBe(1);
    expect(limitarCansaco(1.5)).toBe(2);
    expect(limitarCansaco(2.9)).toBe(3);
    expect(limitarCansaco(3.2)).toBe(3);
  });

  it("não-finitos → 0", () => {
    expect(limitarCansaco(NaN)).toBe(0);
    expect(limitarCansaco(Infinity)).toBe(0);
    expect(limitarCansaco(-Infinity)).toBe(0);
  });
});

describe("mudarCansaco — transições e drenagem de Vitalidade", () => {
  it("subir 1 nível sem drenar (0→1, 1→2)", () => {
    const r1 = mudarCansaco(0, 10, 1);
    expect(r1).toEqual({ cansaco: 1, vitalidade: 10, drenouVitalidade: false });

    const r2 = mudarCansaco(1, 10, 1);
    expect(r2).toEqual({ cansaco: 2, vitalidade: 10, drenouVitalidade: false });
  });

  it("entrar no nível 3 drena 1 de Vitalidade (2→3)", () => {
    const r = mudarCansaco(2, 10, 1);
    expect(r).toEqual({ cansaco: 3, vitalidade: 9, drenouVitalidade: true });
  });

  it("pulo direto 0→3 também drena 1", () => {
    const r = mudarCansaco(0, 10, 3);
    expect(r).toEqual({ cansaco: 3, vitalidade: 9, drenouVitalidade: true });
  });

  it("já no nível 3: subir mais NÃO reaplica drenagem", () => {
    const r = mudarCansaco(3, 10, 1);
    expect(r).toEqual({ cansaco: 3, vitalidade: 10, drenouVitalidade: false });
  });

  it("já no nível 3: mudar outro campo (delta 0) não reaplica", () => {
    const r = mudarCansaco(3, 10, 0);
    expect(r).toEqual({ cansaco: 3, vitalidade: 10, drenouVitalidade: false });
  });

  it("descer de nível nunca recupera Vitalidade perdida", () => {
    const r = mudarCansaco(3, 9, -1); // 3→2
    expect(r).toEqual({ cansaco: 2, vitalidade: 9, drenouVitalidade: false });
  });

  it("piso de Vitalidade em 0 ao drenar", () => {
    const r = mudarCansaco(2, 0, 1);
    expect(r).toEqual({ cansaco: 3, vitalidade: 0, drenouVitalidade: true });
  });

  it("piso de Vitalidade em 0 quando já estava em 0", () => {
    const r = mudarCansaco(2, -5, 1);
    expect(r).toEqual({ cansaco: 3, vitalidade: 0, drenouVitalidade: true });
  });
});

describe("constantes e rótulos de Cansaço", () => {
  it("NIVEIS_CANSSACO cobre [0,1,2,3]", () => {
    expect(NIVEIS_CANSSACO).toEqual([0, 1, 2, 3]);
  });

  it("NIVEL_CANSSACO_MAXIMO === 3", () => {
    expect(NIVEL_CANSSACO_MAXIMO).toBe(3);
  });

  it("PENALIDADE_NIVEL_2 === 2", () => {
    expect(PENALIDADE_NIVEL_2).toBe(2);
  });

  it("ROTULO_NIVEL_CANSSACO tem 4 chaves com strings não vazias", () => {
    for (const n of NIVEIS_CANSSACO) {
      const r = ROTULO_NIVEL_CANSSACO[n];
      expect(typeof r).toBe("string");
      expect(r.length).toBeGreaterThan(0);
    }
  });

  it("REGRA_NIVEL_CANSSACO descreve cada nível", () => {
    expect(REGRA_NIVEL_CANSSACO[0]).toContain("Sem penalidades");
    expect(REGRA_NIVEL_CANSSACO[1]).toContain("Sinais narrativos");
    expect(REGRA_NIVEL_CANSSACO[2]).toContain("−2");
    expect(REGRA_NIVEL_CANSSACO[3]).toContain("Debilitado");
  });
});

describe("Provisões — estados e regras", () => {
  it("ESTADOS_PROVISOES são 3 e na ordem esperada", () => {
    expect(ESTADOS_PROVISOES).toEqual(["abundantes", "baixas", "esgotadas"]);
  });

  it("PROVISOES_INICIAIS === 'abundantes'", () => {
    expect(PROVISOES_INICIAIS).toBe("abundantes");
  });

  it("ROTULO_PROVISOES cobre os 3 estados", () => {
    for (const e of ESTADOS_PROVISOES) {
      expect(ROTULO_PROVISOES[e]).toBeDefined();
      expect(typeof ROTULO_PROVISOES[e]).toBe("string");
    }
  });

  it("REGRA_PROVISOES descreve consumo/viagem por estado", () => {
    expect(REGRA_PROVISOES.abundantes).toContain("normalmente");
    expect(REGRA_PROVISOES.baixas).toContain("Racionamento");
    expect(REGRA_PROVISOES.esgotadas).toContain("automaticamente 1 nível");
  });

  it("garantirProvisoes normaliza inválidos para 'abundantes'", () => {
    expect(garantirProvisoes("abundantes")).toBe("abundantes");
    expect(garantirProvisoes("baixas")).toBe("baixas");
    expect(garantirProvisoes("esgotadas")).toBe("esgotadas");
    expect(garantirProvisoes("inexistente")).toBe("abundantes");
    expect(garantirProvisoes(null)).toBe("abundantes");
    expect(garantirProvisoes(undefined)).toBe("abundantes");
    expect(garantirProvisoes(123 as unknown)).toBe("abundantes");
  });

  it("provisoesEmRisco é true apenas para 'esgotadas'", () => {
    expect(provisoesEmRisco("abundantes")).toBe(false);
    expect(provisoesEmRisco("baixas")).toBe(false);
    expect(provisoesEmRisco("esgotadas")).toBe(true);
  });
});
