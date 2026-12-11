import { describe, expect, it } from "vitest";

import {
  CAPACIDADE_SLOTS,
  CATALOGO_SISTEMA,
  CATEGORIAS_DO_CATALOGO,
  PENALIDADE_SOBRECARGA,
  SALDO_INICIAL_LT,
  ROTULO_CATEGORIA,
  adicionarItemManual,
  comprarItem,
  estadoCarga,
  garantirInventario,
  itensPorCategoria,
  novoIdInventario,
  rotuloCarga,
  slotsUsados,
} from "./equipamentos";
import type { Equipamento, CategoriaEquipamento } from "./ficha";

/** Helper: item de inventário válido. */
function itemInv(over: Partial<Equipamento> = {}): Equipamento {
  return {
    id: "i1",
    nome: "Teste",
    categoria: "personalizado",
    quantidade: 1,
    slots: 1,
    equipado: false,
    ...over,
  };
}

/** Helper: item de catálogo (DadosItem). */
function itemCat(over: Partial<{ nome: string; categoria: CategoriaEquipamento; custoLT: number; slots: number; descricao?: string }> = {}) {
  return {
    nome: "Adaga",
    categoria: "arma_corpo" as CategoriaEquipamento,
    custoLT: 10,
    slots: 1,
    descricao: "Leve",
    ...over,
  };
}

describe("catálogo de equipamentos", () => {
  it("CATALOGO_SISTEMA tem itens em todas as categorias canônicas", () => {
    for (const cat of CATEGORIAS_DO_CATALOGO) {
      const itens = itensPorCategoria(cat);
      expect(itens.length).toBeGreaterThan(0);
      for (const i of itens) {
        expect(i.categoria).toBe(cat);
        expect(i.custoLT).toBeGreaterThanOrEqual(0);
        expect(i.slots).toBeGreaterThanOrEqual(1);
        expect(i.id).toMatch(/^cat_/);
      }
    }
  });

  it("ids são únicos no catálogo", () => {
    const ids = CATALOGO_SISTEMA.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("SALDO_INICIAL_LT é 100", () => {
    expect(SALDO_INICIAL_LT).toBe(100);
  });

  it("CAPACIDADE_SLOTS é 8 e PENALIDADE_SOBRECARGA é 2", () => {
    expect(CAPACIDADE_SLOTS).toBe(8);
    expect(PENALIDADE_SOBRECARGA).toBe(2);
  });

  it("ROTULO_CATEGORIA cobre todas as categorias", () => {
    for (const cat of CATEGORIAS_DO_CATALOGO) {
      expect(ROTULO_CATEGORIA[cat]).toBeDefined();
      expect(typeof ROTULO_CATEGORIA[cat]).toBe("string");
      expect(ROTULO_CATEGORIA[cat].length).toBeGreaterThan(0);
    }
  });
});

describe("slotsUsados / estadoCarga", () => {
  it("inventário vazio: 0 slots, não sobrecarregado", () => {
    expect(slotsUsados([])).toBe(0);
    const estado = estadoCarga([]);
    expect(estado.slotsUsados).toBe(0);
    expect(estado.capacidade).toBe(8);
    expect(estado.sobrecarregado).toBe(false);
    expect(estado.excesso).toBe(0);
  });

  it("soma quantidade × slots", () => {
    const inv = [itemInv({ quantidade: 3, slots: 2 }), itemInv({ quantidade: 1, slots: 1 })];
    expect(slotsUsados(inv)).toBe(3 * 2 + 1 * 1);
  });

  it("exatamente na capacidade (8) não é sobrecarregado", () => {
    const inv = [itemInv({ quantidade: 4, slots: 2 })]; // 8 slots
    const estado = estadoCarga(inv);
    expect(estado.slotsUsados).toBe(8);
    expect(estado.sobrecarregado).toBe(false);
    expect(estado.excesso).toBe(0);
  });

  it("acima da capacidade ativa sobrecarga com excesso correto", () => {
    const inv = [itemInv({ quantidade: 5, slots: 2 })]; // 10 slots
    const estado = estadoCarga(inv);
    expect(estado.slotsUsados).toBe(10);
    expect(estado.sobrecarregado).toBe(true);
    expect(estado.excesso).toBe(2);
  });

  it("rotuloCarga formata 'usados/capacidade'", () => {
    expect(rotuloCarga(estadoCarga([]))).toBe("0/8");
    expect(rotuloCarga(estadoCarga([itemInv({ quantidade: 3, slots: 2 })]))).toBe("6/8");
    expect(rotuloCarga(estadoCarga([itemInv({ quantidade: 5, slots: 2 })]))).toBe("10/8");
  });
});

describe("comprarItem", () => {
  const inventarioBase: Equipamento[] = [];

  it("sucesso: subtrai saldo, adiciona item novo ao inventário", () => {
    const r = comprarItem(100, inventarioBase, itemCat({ nome: "Adaga", custoLT: 10, slots: 1 }));
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.saldoLT).toBe(90);
      expect(r.inventario).toHaveLength(1);
      expect(r.inventario[0].nome).toBe("Adaga");
      expect(r.inventario[0].quantidade).toBe(1);
      expect(r.inventario[0].slots).toBe(1);
      expect(r.inventario[0].custoLT).toBe(10);
    }
  });

  it("falha: saldo insuficiente não muda estado (função pura)", () => {
    const r = comprarItem(5, inventarioBase, itemCat({ custoLT: 10 }));
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.motivo).toContain("Saldo insuficiente");
      expect(r.motivo).toContain("10 LT");
      expect(r.motivo).toContain("5 LT");
    }
  });

  it("agrupa itens iguais (mesmo nome + categoria) incrementando quantidade", () => {
    const r1 = comprarItem(100, [], itemCat({ nome: "Adaga", categoria: "arma_corpo", custoLT: 10, slots: 1 }));
    expect(r1.ok).toBe(true);
    const r2 = comprarItem(r1.ok ? r1.saldoLT : 100, r1.ok ? r1.inventario : [], itemCat({ nome: "Adaga", categoria: "arma_corpo", custoLT: 10, slots: 1 }));
    expect(r2.ok).toBe(true);
    if (r2.ok) {
      expect(r2.inventario).toHaveLength(1);
      expect(r2.inventario[0].quantidade).toBe(2);
      expect(r2.saldoLT).toBe(80);
    }
  });

  it("itens com mesmo nome mas categoria diferente NÃO agrupam", () => {
    const r1 = comprarItem(100, [], itemCat({ nome: "Faca", categoria: "arma_corpo", custoLT: 10, slots: 1 }));
    const r2 = comprarItem(r1.ok ? r1.saldoLT : 100, r1.ok ? r1.inventario : [], itemCat({ nome: "Faca", categoria: "ferramenta", custoLT: 10, slots: 1 }));
    expect(r2.ok).toBe(true);
    if (r2.ok) {
      expect(r2.inventario).toHaveLength(2);
    }
  });

  it("preserva campos do catálogo (custoLT, slots, descricao) na entrada criada", () => {
    const r = comprarItem(100, [], itemCat({ nome: "Espada", custoLT: 50, slots: 3, descricao: "Corte limpo" }));
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.inventario[0].custoLT).toBe(50);
      expect(r.inventario[0].slots).toBe(3);
      expect(r.inventario[0].descricao).toBe("Corte limpo");
      expect(r.inventario[0].equipado).toBe(false);
    }
  });

  it("não permite saldo negativo (bloqueia antes)", () => {
    const r = comprarItem(5, [], itemCat({ custoLT: 10 }));
    expect(r.ok).toBe(false);
  });
});

describe("adicionarItemManual (item personalizado, sem custo)", () => {
  it("adiciona item novo com quantidade informada", () => {
    const inv = adicionarItemManual([], itemCat({ nome: "Poção", categoria: "personalizado", custoLT: 0, slots: 1 }), 3);
    expect(inv).toHaveLength(1);
    expect(inv[0].quantidade).toBe(3);
    expect(inv[0].custoLT).toBe(0);
    expect(inv[0].slots).toBe(1);
  });

  it("agrupa se já existe mesmo nome+categoria", () => {
    const base = [itemInv({ nome: "Poção", categoria: "personalizado", quantidade: 2, slots: 1 })];
    const inv = adicionarItemManual(base, itemCat({ nome: "Poção", categoria: "personalizado", custoLT: 0, slots: 1 }), 3);
    expect(inv).toHaveLength(1);
    expect(inv[0].quantidade).toBe(5);
  });

  it("força quantidade mínima 1", () => {
    const inv = adicionarItemManual([], itemCat({ nome: "X", categoria: "personalizado", custoLT: 0, slots: 1 }), 0);
    expect(inv[0].quantidade).toBe(1);
    const inv2 = adicionarItemManual([], itemCat({ nome: "X", categoria: "personalizado", custoLT: 0, slots: 1 }), -5);
    expect(inv2[0].quantidade).toBe(1);
  });
});

describe("garantirInventario (normalização de dados legados)", () => {
  /**
   * Simula um registro legado/corrompido do Firestore (campos ausentes ou
   * inválidos). Contorna o sistema de tipos sem recorrer a `any`.
   */
  const legado = (sobre: Record<string, unknown>): Equipamento =>
    ({ ...itemInv(), ...sobre }) as unknown as Equipamento;

  it("null/undefined → []", () => {
    expect(garantirInventario(null)).toEqual([]);
    expect(garantirInventario(undefined)).toEqual([]);
  });

  it("entrada sem categoria → 'personalizado'", () => {
    const inv = garantirInventario([legado({ categoria: undefined })]);
    expect(inv[0].categoria).toBe("personalizado");
  });

  it("categoria desconhecida → 'personalizado'", () => {
    const inv = garantirInventario([legado({ categoria: "alienigena" })]);
    expect(inv[0].categoria).toBe("personalizado");
  });

  it("quantidade ≤ 0 ou inválida → 1", () => {
    expect(garantirInventario([{ ...itemInv(), quantidade: 0 }])[0].quantidade).toBe(1);
    expect(garantirInventario([{ ...itemInv(), quantidade: -3 }])[0].quantidade).toBe(1);
    expect(garantirInventario([{ ...itemInv(), quantidade: NaN }])[0].quantidade).toBe(1);
  });

  it("slots ausentes → 1 (padrão); inválidos negativos → 0", () => {
    expect(garantirInventario([legado({ slots: undefined })])[0].slots).toBe(1);
    expect(garantirInventario([{ ...itemInv(), slots: -1 }])[0].slots).toBe(0);
    expect(garantirInventario([{ ...itemInv(), slots: 1.6 }])[0].slots).toBe(2); // arredonda
  });

  it("gera id se ausente", () => {
    const inv = garantirInventario([legado({ id: undefined })]);
    expect(inv[0].id).toMatch(/^inv_legado_0$/);
  });

  it("preserva campos válidos (equipado, descricao, custoLT)", () => {
    const inv = garantirInventario([{
      ...itemInv(),
      equipado: true,
      descricao: "Teste",
      custoLT: 42,
    }]);
    expect(inv[0].equipado).toBe(true);
    expect(inv[0].descricao).toBe("Teste");
    expect(inv[0].custoLT).toBe(42);
  });
});

describe("novoIdInventario", () => {
  it("gera ids únicos", () => {
    const ids = new Set();
    for (let i = 0; i < 100; i += 1) ids.add(novoIdInventario());
    expect(ids.size).toBe(100);
  });
});
