import { describe, expect, it } from "vitest";

import {
  alternarCondicao,
  CATALOGO_CONDICOES,
  condicoesAtivas,
  condicoesIniciais,
  condicoesPorGrupo,
  definirDuracao,
  garantirCondicoes,
  REGRA_GERAL_PENALIDADES,
  ROTULO_GRUPO_CONDICAO,
  type EstadoCondicao,
} from "./condicoes";

describe("catálogo de condições", () => {
  it("tem exatamente 10 condições com ids únicos", () => {
    expect(CATALOGO_CONDICOES).toHaveLength(10);
    const ids = CATALOGO_CONDICOES.map((c) => c.id);
    expect(new Set(ids).size).toBe(10);
  });

  it("contém as 6 condições físicas esperadas", () => {
    const nomes = CATALOGO_CONDICOES.filter((c) => c.grupo === "fisica").map((c) => c.nome);
    expect(nomes).toEqual([
      "Caído",
      "Ferido",
      "Preso",
      "Sangrando",
      "Envenenado",
      "Atordoado",
    ]);
  });

  it("contém as 4 condições mentais e sobrenaturais esperadas", () => {
    const nomes = CATALOGO_CONDICOES.filter((c) => c.grupo === "mental").map((c) => c.nome);
    expect(nomes).toEqual([
      "Amedrontado",
      "Enfeitiçado",
      "Perturbado",
      "Possuído",
    ]);
  });

  it("toda condição tem efeitos e encerramento preenchidos", () => {
    for (const condicao of CATALOGO_CONDICOES) {
      expect(condicao.efeitos.length).toBeGreaterThan(0);
      expect(condicao.encerramento.length).toBeGreaterThan(0);
      expect(condicao.nome.length).toBeGreaterThan(0);
    }
  });

  it("rótulos de grupo cobrem os dois grupos", () => {
    expect(ROTULO_GRUPO_CONDICAO.fisica).toBe("Físicas");
    expect(ROTULO_GRUPO_CONDICAO.mental).toBe("Mentais e Sobrenaturais");
  });

  it("regra geral menciona não-acumulação e coexistência", () => {
    expect(REGRA_GERAL_PENALIDADES).toContain("não se acumulam");
    expect(REGRA_GERAL_PENALIDADES).toContain("coexistem");
  });
});

describe("condicoesIniciais", () => {
  it("devolve as 10 condições desligadas e sem duração", () => {
    const iniciais = condicoesIniciais();
    expect(iniciais).toHaveLength(10);
    for (const estado of iniciais) {
      expect(estado.ativa).toBe(false);
      expect(estado.duracao).toBe("");
    }
  });

  it("segue a ordem canônica do catálogo", () => {
    expect(condicoesIniciais().map((c) => c.id)).toEqual(
      CATALOGO_CONDICOES.map((c) => c.id),
    );
  });
});

describe("garantirCondicoes", () => {
  it("entrada inválida (null, número, objeto) → lista inicial", () => {
    expect(garantirCondicoes(null)).toEqual(condicoesIniciais());
    expect(garantirCondicoes(undefined)).toEqual(condicoesIniciais());
    expect(garantirCondicoes(42)).toEqual(condicoesIniciais());
    expect(garantirCondicoes({})).toEqual(condicoesIniciais());
  });

  it("lista vazia (fichas antigas) → lista inicial completa", () => {
    expect(garantirCondicoes([])).toEqual(condicoesIniciais());
  });

  it("preserva estado válido de entradas ligadas", () => {
    const bruta = [
      { id: "sangrando", ativa: true, duracao: "3 rodadas" },
      { id: "possuido", ativa: true, duracao: "1 cena" },
    ];
    const resultado = garantirCondicoes(bruta);

    expect(resultado).toHaveLength(10);
    const sangrando = resultado.find((c) => c.id === "sangrando");
    const possuido = resultado.find((c) => c.id === "possuido");
    const ferido = resultado.find((c) => c.id === "ferido");

    expect(sangrando).toEqual({ id: "sangrando", ativa: true, duracao: "3 rodadas" });
    expect(possuido).toEqual({ id: "possuido", ativa: true, duracao: "1 cena" });
    expect(ferido).toEqual({ id: "ferido", ativa: false, duracao: "" });
  });

  it("descarta ids desconhecidos e entradas malformadas", () => {
    const bruta = [
      { id: "sangrando", ativa: true, duracao: "" },
      { id: "inexistente", ativa: true, duracao: "x" },
      null,
      "lixo",
      123,
      { nome: "Sem id", ativa: true },
    ];
    const resultado = garantirCondicoes(bruta);

    expect(resultado).toHaveLength(10);
    expect(resultado.filter((c) => c.ativa).map((c) => c.id)).toEqual(["sangrando"]);
  });

  it("normaliza tipos inválidos em ativa/duracao", () => {
    const bruta = [
      { id: "caido", ativa: "sim", duracao: 42 }, // tipos errados
      { id: "ferido", ativa: true }, // sem duracao
    ];
    const resultado = garantirCondicoes(bruta);

    expect(resultado.find((c) => c.id === "caido")).toEqual({
      id: "caido",
      ativa: false,
      duracao: "",
    });
    expect(resultado.find((c) => c.id === "ferido")).toEqual({
      id: "ferido",
      ativa: true,
      duracao: "",
    });
  });

  it("aceita o shape legado (sem ativa/duracao) mapeando por id", () => {
    const legada = [
      { id: "envenenado", nome: "Envenenado", descricao: "...", severidade: "grave" },
    ];
    const resultado = garantirCondicoes(legada);
    expect(resultado).toHaveLength(10);
    expect(resultado.find((c) => c.id === "envenenado")).toEqual({
      id: "envenenado",
      ativa: false,
      duracao: "",
    });
  });

  it("devolve as condições na ordem canônica mesmo com entrada embaralhada", () => {
    const bruta = [
      { id: "possuido", ativa: true, duracao: "" },
      { id: "caido", ativa: true, duracao: "" },
    ];
    expect(garantirCondicoes(bruta).map((c) => c.id)).toEqual(
      CATALOGO_CONDICOES.map((c) => c.id),
    );
  });
});

describe("alternarCondicao", () => {
  it("liga apenas a condição alvo", () => {
    const lista = condicoesIniciais();
    const nova = alternarCondicao(lista, "preso", true);

    expect(nova.find((c) => c.id === "preso")?.ativa).toBe(true);
    expect(nova.filter((c) => c.ativa)).toHaveLength(1);
  });

  it("desliga a condição alvo", () => {
    const lista = alternarCondicao(condicoesIniciais(), "preso", true);
    const nova = alternarCondicao(lista, "preso", false);

    expect(nova.find((c) => c.id === "preso")?.ativa).toBe(false);
    expect(nova.filter((c) => c.ativa)).toHaveLength(0);
  });

  it("é pura: não muta a lista original", () => {
    const lista = condicoesIniciais();
    alternarCondicao(lista, "sangrando", true);

    expect(lista.every((c) => !c.ativa)).toBe(true);
  });

  it("preserva a duração anotada ao alternar", () => {
    const lista = definirDuracao(condicoesIniciais(), "preso", "até se soltar");
    const nova = alternarCondicao(lista, "preso", true);

    expect(nova.find((c) => c.id === "preso")).toEqual({
      id: "preso",
      ativa: true,
      duracao: "até se soltar",
    });
  });
});

describe("definirDuracao", () => {
  it("define a duração apenas da condição alvo", () => {
    const lista = alternarCondicao(condicoesIniciais(), "sangrando", true);
    const nova = definirDuracao(lista, "sangrando", "2 rodadas");

    expect(nova.find((c) => c.id === "sangrando")?.duracao).toBe("2 rodadas");
    expect(nova.find((c) => c.id === "caido")?.duracao).toBe("");
    expect(nova.find((c) => c.id === "sangrando")?.ativa).toBe(true);
  });

  it("é pura: não muta a lista original", () => {
    const lista: EstadoCondicao[] = condicoesIniciais();
    definirDuracao(lista, "caido", "1 rodada");

    expect(lista.find((c) => c.id === "caido")?.duracao).toBe("");
  });
});

describe("condicoesAtivas e condicoesPorGrupo", () => {
  it("condicoesAtivas filtra apenas as ligadas", () => {
    let lista = condicoesIniciais();
    lista = alternarCondicao(lista, "caido", true);
    lista = alternarCondicao(lista, "amedrontado", true);

    expect(condicoesAtivas(lista).map((c) => c.id)).toEqual(["caido", "amedrontado"]);
  });

  it("condicoesPorGrupo devolve 6 físicas e 4 mentais com definição + estado", () => {
    const lista = condicoesIniciais();

    const fisicas = condicoesPorGrupo(lista, "fisica");
    const mentais = condicoesPorGrupo(lista, "mental");

    expect(fisicas).toHaveLength(6);
    expect(mentais).toHaveLength(4);
    for (const par of [...fisicas, ...mentais]) {
      expect(par.definicao.id).toBe(par.estado.id);
      expect(par.definicao.efeitos.length).toBeGreaterThan(0);
    }
  });
});
