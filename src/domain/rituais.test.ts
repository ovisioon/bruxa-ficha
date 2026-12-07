import { describe, expect, it } from "vitest";

import {
  CATALOGO_RITUAIS,
  GRUPO_DA_TRADICAO,
  ROTULO_TRADICAO,
  TRADICOES,
  TRADICOES_POR_GRUPO,
  alternarUsadoNaCena,
  conjurarRitual,
  definicaoRitual,
  garantirRituais,
  foiUsadoNaCena,
  marcarUsadoNaCena,
  quantosUsadosNaCena,
  resetarUsadosNaCena,
  rituaisDaTradicao,
  rituaisDoGrupo,
  rituaisIniciais,
  tradicoesDoGrupo,
  type EstadoRitual,
  type Tradicao,
} from "./rituais";

describe("catálogo de rituais", () => {
  it("tem 8 tradições oficiais", () => {
    expect(TRADICOES).toHaveLength(8);
    expect(new Set(TRADICOES).size).toBe(8);
  });

  it("rótulos cobrem todas as tradições", () => {
    for (const t of TRADICOES) {
      expect(ROTULO_TRADICAO[t]).toBeDefined();
      expect(typeof ROTULO_TRADICAO[t]).toBe("string");
      expect(ROTULO_TRADICAO[t].length).toBeGreaterThan(0);
    }
  });

  it("grupos mágicos: 5 bruxarias + 3 ciganas = 8", () => {
    expect(TRADICOES_POR_GRUPO.bruxarias).toHaveLength(5);
    expect(TRADICOES_POR_GRUPO.ciganas).toHaveLength(3);
    const todas = [...TRADICOES_POR_GRUPO.bruxarias, ...TRADICOES_POR_GRUPO.ciganas];
    expect(new Set(todas).size).toBe(8);
  });

  it("GRUPO_DA_TRADICAO mapeia cada tradição ao grupo correto", () => {
    for (const t of TRADICOES_POR_GRUPO.bruxarias) {
      expect(GRUPO_DA_TRADICAO[t]).toBe("bruxarias");
    }
    for (const t of TRADICOES_POR_GRUPO.ciganas) {
      expect(GRUPO_DA_TRADICAO[t]).toBe("ciganas");
    }
  });

  it("CATALOGO_RITUAIS tem 30 rituais com IDs únicos", () => {
    expect(CATALOGO_RITUAIS).toHaveLength(30);
    const ids = CATALOGO_RITUAIS.map((r) => r.id);
    expect(new Set(ids).size).toBe(30);
  });

  it("cada ritual tem todos os campos obrigatórios preenchidos", () => {
    for (const r of CATALOGO_RITUAIS) {
      expect(r.nome.length).toBeGreaterThan(0);
      expect(TRADICOES.includes(r.tradicao)).toBe(true);
      expect(r.nivel).toBeGreaterThanOrEqual(1);
      expect(r.nivel).toBeLessThanOrEqual(5);
      expect(r.custoSeiva).toBeGreaterThanOrEqual(1);
      expect(r.tempoConjuracao.length).toBeGreaterThan(0);
      expect(r.alcance.length).toBeGreaterThan(0);
      expect(r.duracao.length).toBeGreaterThan(0);
      expect(r.teste.length).toBeGreaterThan(0);
      expect(r.efeito.length).toBeGreaterThan(0);
    }
  });

  it("distribuição por tradição confere", () => {
    const porTradicao: Record<Tradicao, number> = {
      "bruxaria-natural": 0,
      "bruxaria-cosmica": 0,
      "bruxaria-domestica": 0,
      "bruxaria-elemental": 0,
      "bruxaria-caos": 0,
      "cigana-natural": 0,
      "cigana-elemental": 0,
      "cigana-caos": 0,
    };
    for (const r of CATALOGO_RITUAIS) porTradicao[r.tradicao]++;
    expect(porTradicao["bruxaria-natural"]).toBe(5);
    expect(porTradicao["bruxaria-cosmica"]).toBe(4);
    expect(porTradicao["bruxaria-domestica"]).toBe(4);
    expect(porTradicao["bruxaria-elemental"]).toBe(5);
    expect(porTradicao["bruxaria-caos"]).toBe(4);
    expect(porTradicao["cigana-natural"]).toBe(3);
    expect(porTradicao["cigana-elemental"]).toBe(3);
    expect(porTradicao["cigana-caos"]).toBe(2);
  });
});

describe("definicaoRitual e buscas", () => {
  it("encontra ritual existente", () => {
    const r = definicaoRitual("comunhao-natureza");
    expect(r).toBeDefined();
    expect(r?.nome).toBe("Comunhão com a Natureza");
    expect(r?.tradicao).toBe("bruxaria-natural");
  });

  it("retorna undefined para ID inexistente", () => {
    expect(definicaoRitual("inexistente")).toBeUndefined();
  });

  it("rituaisDaTradicao retorna apenas daquela tradição, ordenados por nível", () => {
    const nat = rituaisDaTradicao("bruxaria-natural");
    expect(nat).toHaveLength(5);
    for (let i = 1; i < nat.length; i++) {
      expect(nat[i].nivel).toBeGreaterThanOrEqual(nat[i - 1].nivel);
    }
  });

  it("rituaisDoGrupo agrupa corretamente", () => {
    const brux = rituaisDoGrupo("bruxarias");
    const cig = rituaisDoGrupo("ciganas");
    expect(brux.length + cig.length).toBe(30);
    for (const r of brux) expect(GRUPO_DA_TRADICAO[r.tradicao]).toBe("bruxarias");
    for (const r of cig) expect(GRUPO_DA_TRADICAO[r.tradicao]).toBe("ciganas");
  });

  it("tradicoesDoGrupo devolve as tradições do grupo", () => {
    expect(tradicoesDoGrupo("bruxarias")).toHaveLength(5);
    expect(tradicoesDoGrupo("ciganas")).toHaveLength(3);
  });
});

describe("estado de rituais na ficha", () => {
  const tradicao: Tradicao = "bruxaria-natural";
  const base = rituaisIniciais(tradicao);

  it("rituaisIniciais cria entradas para todos os rituais da tradição, nenhum usado na cena", () => {
    expect(base).toHaveLength(5);
    expect(base.every((r) => r.usadoNaCena === false)).toBe(true);
    expect(base.every((r) => definicaoRitual(r.id)?.tradicao === tradicao)).toBe(true);
  });

  it("tradicao null → lista vazia", () => {
    expect(rituaisIniciais(null)).toEqual([]);
  });
});

describe("garantirRituais — normalização", () => {
  const tradicao: Tradicao = "bruxaria-natural";

  it("entrada inválida → lista inicial", () => {
    expect(garantirRituais(null, tradicao)).toEqual(rituaisIniciais(tradicao));
    expect(garantirRituais(undefined, tradicao)).toEqual(rituaisIniciais(tradicao));
    expect(garantirRituais("lixo", tradicao)).toEqual(rituaisIniciais(tradicao));
    expect(garantirRituais({}, tradicao)).toEqual(rituaisIniciais(tradicao));
  });

  it("lista vazia → lista inicial completa", () => {
    expect(garantirRituais([], tradicao)).toEqual(rituaisIniciais(tradicao));
  });

  it("preserva o indicador 'usado na cena' válido", () => {
    const bruta = [
      { id: "comunhao-natureza", usadoNaCena: true },
      { id: "fala-dos-animais", usadoNaCena: false },
    ];
    const res = garantirRituais(bruta, tradicao);
    expect(res.find((r) => r.id === "comunhao-natureza")).toEqual({
      id: "comunhao-natureza",
      usadoNaCena: true,
    });
    expect(res.find((r) => r.id === "fala-dos-animais")).toEqual({
      id: "fala-dos-animais",
      usadoNaCena: false,
    });
    // os demais 3 vêm do inicial (false)
    expect(res.filter((r) => !r.usadoNaCena)).toHaveLength(4);
  });

  it("descarta IDs de outras tradições e entradas malformadas", () => {
    const bruta = [
      { id: "comunhao-natureza", usadoNaCena: true },
      { id: "olho-das-estrelas", usadoNaCena: true }, // bruxaria-cosmica
      null,
      123,
      { nome: "sem id" },
    ];
    const res = garantirRituais(bruta, tradicao);
    expect(res).toHaveLength(5);
    expect(res.filter((r) => r.usadoNaCena).map((r) => r.id)).toEqual(["comunhao-natureza"]);
  });

  it("normaliza tipos inválidos em usadoNaCena", () => {
    const bruta = [
      { id: "comunhao-natureza", usadoNaCena: "sim" },
      { id: "fala-dos-animais" }, // sem o campo
    ];
    const res = garantirRituais(bruta, tradicao);
    expect(res.find((r) => r.id === "comunhao-natureza")?.usadoNaCena).toBe(false);
    expect(res.find((r) => r.id === "fala-dos-animais")?.usadoNaCena).toBe(false);
  });

  it("mudança de tradição reseta para a nova", () => {
    const antiga = garantirRituais(
      [{ id: "comunhao-natureza", usadoNaCena: true }],
      "bruxaria-natural",
    );
    const nova = garantirRituais(antiga, "bruxaria-cosmica");
    expect(nova).toHaveLength(4); // bruxaria-cosmica tem 4
    expect(nova.every((r) => !r.usadoNaCena)).toBe(true);
  });
});

describe("conjurarRitual — validação e gasto de Seiva", () => {
  it("sucesso quando Seiva >= custo", () => {
    const r = conjurarRitual("comunhao-natureza", 5); // custo 1
    expect(r.sucesso).toBe(true);
    expect(r.seivaResultante).toBe(4);
    expect(r.aviso).toBeUndefined();
  });

  it("piso 0: Seiva exata = custo → 0", () => {
    const r = conjurarRitual("meteoro-menor", 3); // custo 3
    expect(r.sucesso).toBe(true);
    expect(r.seivaResultante).toBe(0);
  });

  it("bloqueia quando Seiva < custo, com aviso explícito", () => {
    const r = conjurarRitual("furia-das-raizes", 2); // custo 5
    expect(r.sucesso).toBe(false);
    expect(r.seivaResultante).toBe(2);
    expect(r.aviso).toContain("insuficiente");
    expect(r.aviso).toContain("Fúria das Raízes");
    expect(r.aviso).toContain("5");
    expect(r.aviso).toContain("2");
  });

  it("ritual inexistente → falha", () => {
    const r = conjurarRitual("nao-existe", 10);
    expect(r.sucesso).toBe(false);
    expect(r.aviso).toContain("não encontrado");
  });

  it("custo 0 não existe no catálogo (todos >= 1)", () => {
    for (const r of CATALOGO_RITUAIS) {
      expect(r.custoSeiva).toBeGreaterThanOrEqual(1);
    }
  });
});

describe("indicador 'usado na cena'", () => {
  const tradicao: Tradicao = "bruxaria-natural";
  let lista: EstadoRitual[] = [];

  it("marcarUsadoNaCena marca como usado (idempotente)", () => {
    lista = rituaisIniciais(tradicao);
    lista = marcarUsadoNaCena(lista, "comunhao-natureza");
    expect(foiUsadoNaCena(lista, "comunhao-natureza")).toBe(true);
    lista = marcarUsadoNaCena(lista, "comunhao-natureza");
    expect(lista).toHaveLength(5); // não duplica entradas
    expect(foiUsadoNaCena(lista, "comunhao-natureza")).toBe(true);
  });

  it("alternarUsadoNaCena liga e desliga", () => {
    lista = alternarUsadoNaCena(lista, "fala-dos-animais");
    expect(foiUsadoNaCena(lista, "fala-dos-animais")).toBe(true);
    lista = alternarUsadoNaCena(lista, "fala-dos-animais");
    expect(foiUsadoNaCena(lista, "fala-dos-animais")).toBe(false);
  });

  it("quantosUsadosNaCena conta os marcados", () => {
    lista = marcarUsadoNaCena(lista, "comunhao-natureza");
    lista = marcarUsadoNaCena(lista, "pele-de-casca");
    expect(quantosUsadosNaCena(lista)).toBe(2);
  });

  it("resetarUsadosNaCena limpa todos, preservando os rituais", () => {
    lista = resetarUsadosNaCena(lista);
    expect(quantosUsadosNaCena(lista)).toBe(0);
    expect(lista).toHaveLength(5);
  });

  it("são puras: não mutam a lista original", () => {
    const original = rituaisIniciais(tradicao);
    marcarUsadoNaCena(original, "comunhao-natureza");
    expect(foiUsadoNaCena(original, "comunhao-natureza")).toBe(false);
  });
});