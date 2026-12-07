import { describe, expect, it } from "vitest";

import { ATRIBUTOS, type Atributos } from "./atributos";
import { CLASSES } from "./ficha";
import {
  BONUS_MAXIMO,
  DISTRIBUICAO_INICIAL,
  PERICIA_FAVORECIDA,
  PERICIAS_OFICIAIS,
  estadoDistribuicao,
  garantirPericiasOficiais,
  limitarBonus,
  periciasIniciais,
  rotuloAtributoPericia,
  rotuloCalculoPericia,
  totalPericia,
} from "./pericias";
import type { Pericia } from "./ficha";

/** Perícia auxiliar para testes. */
function pericia(id: string, bonus: number): Pericia {
  const oficial = PERICIAS_OFICIAIS.find((p) => p.id === id);
  if (!oficial) throw new Error(`Perícia desconhecida: ${id}`);
  return { ...oficial, bonus: limitarBonus(bonus) };
}

describe("catálogo de perícias", () => {
  it("registra exatamente 29 perícias oficiais", () => {
    expect(PERICIAS_OFICIAIS).toHaveLength(29);
    expect(periciasIniciais()).toHaveLength(29);
  });

  it("tem ids únicos", () => {
    const ids = PERICIAS_OFICIAIS.map((p) => p.id);
    expect(new Set(ids).size).toBe(29);
  });

  it("todas as perícias têm atributo base válido e bônus 0", () => {
    for (const p of PERICIAS_OFICIAIS) {
      expect(ATRIBUTOS).toContain(p.atributoBase);
      expect(p.bonus).toBe(0);
    }
  });

  it("cobre as 29 perícias com seus atributos base corretos", () => {
    const porId = new Map(PERICIAS_OFICIAIS.map((p) => [p.id, p.atributoBase]));
    const esperados: Array<[string, (typeof ATRIBUTOS)[number]]> = [
      ["acrobacia", "corpo"],
      ["adestramento", "instinto"],
      ["artes", "saber"],
      ["atletismo", "corpo"],
      ["atualidades", "saber"],
      ["ciencias", "saber"],
      ["crime", "instinto"],
      ["diplomacia", "vontade"],
      ["enganacao", "vontade"],
      ["enraizamento", "vontade"],
      ["fortitude", "corpo"],
      ["furtividade", "instinto"],
      ["herbalismo", "saber"],
      ["iniciativa", "instinto"],
      ["intimidacao", "vontade"],
      ["intuicao", "instinto"],
      ["investigacao", "saber"],
      ["luta", "corpo"],
      ["medicina", "saber"],
      ["ocultismo", "saber"],
      ["percepcao", "instinto"],
      ["pilotagem", "instinto"],
      ["pontaria", "instinto"],
      ["profissao", "saber"],
      ["reflexos", "instinto"],
      ["religiao", "saber"],
      ["sobrevivencia", "instinto"],
      ["tatica", "saber"],
      ["tecnologia", "saber"],
    ];
    expect(porId.size).toBe(esperados.length);
    for (const [id, atributo] of esperados) {
      expect(porId.get(id), id).toBe(atributo);
    }
  });

  it("cada classe tem perícia favorecida válida do catálogo", () => {
    const ids = new Set(PERICIAS_OFICIAIS.map((p) => p.id));
    for (const classe of CLASSES) {
      expect(ids).toContain(PERICIA_FAVORECIDA[classe]);
    }
  });

  it("periciasIniciais retorna cópias independentes", () => {
    const a = periciasIniciais();
    const b = periciasIniciais();
    a[0].bonus = 2;
    expect(b[0].bonus).toBe(0);
    expect(PERICIAS_OFICIAIS[0].bonus).toBe(0);
  });
});

describe("limitarBonus", () => {
  it("mantém valores válidos", () => {
    expect(limitarBonus(0)).toBe(0);
    expect(limitarBonus(1)).toBe(2 - 1);
    expect(limitarBonus(2)).toBe(BONUS_MAXIMO);
  });

  it("limita abaixo de 0 e acima do máximo", () => {
    expect(limitarBonus(-3)).toBe(0);
    expect(limitarBonus(5)).toBe(BONUS_MAXIMO);
  });

  it("arredonda não inteiros", () => {
    expect(limitarBonus(1.6)).toBe(2);
    expect(limitarBonus(0.4)).toBe(0);
  });
});

describe("totalPericia", () => {
  const atributos: Atributos = { corpo: 3, instinto: 4, saber: 2, vontade: 1 };

  it("total = atributo base + bônus", () => {
    expect(totalPericia(atributos, pericia("luta", 0))).toBe(3);
    expect(totalPericia(atributos, pericia("luta", 2))).toBe(5);
    expect(totalPericia(atributos, pericia("percepcao", 1))).toBe(5);
    expect(totalPericia(atributos, pericia("ocultismo", 2))).toBe(4);
  });

  it("reage imediatamente a mudanças do atributo base", () => {
    const p = pericia("luta", 1);
    const novo: Atributos = { ...atributos, corpo: 5 };
    expect(totalPericia(novo, p)).toBe(6);
  });
});

describe("rótulos", () => {
  it("rótulo do cálculo no formato atributo+bonus", () => {
    expect(rotuloCalculoPericia({ corpo: 3, instinto: 0, saber: 0, vontade: 0 }, pericia("luta", 2))).toBe("3+2");
  });

  it("rótulo do atributo base capitalizado", () => {
    expect(rotuloAtributoPericia(pericia("furtividade", 0))).toBe("Instinto");
    expect(rotuloAtributoPericia(pericia("diplomacia", 0))).toBe("Vontade");
  });
});

describe("estadoDistribuicao (referência: 1×+2, 5×+1)", () => {
  it("ficha nova, sem treinos, está abaixo da referência", () => {
    const estado = estadoDistribuicao(periciasIniciais());
    expect(estado.situacao).toBe("abaixo");
    expect(estado.restanteDois).toBe(1);
    expect(estado.restanteUm).toBe(5);
    expect(estado.excedenteDois).toBe(0);
    expect(estado.excedenteUm).toBe(0);
  });

  it("distribuição exata da referência está dentro", () => {
    const pericias = periciasIniciais();
    pericias[0].bonus = 2;
    for (let i = 1; i <= 5; i += 1) pericias[i].bonus = 1;

    const estado = estadoDistribuicao(pericias);
    expect(estado.situacao).toBe("dentro");
    expect(estado.usadosDois).toBe(DISTRIBUICAO_INICIAL.comDois);
    expect(estado.usadosUm).toBe(DISTRIBUICAO_INICIAL.comUm);
  });

  it("exceder vagas marca acima sem bloquear (sempre descreve)", () => {
    const pericias = periciasIniciais();
    for (let i = 0; i < 4; i += 1) pericias[i].bonus = 2;
    for (let i = 4; i < 12; i += 1) pericias[i].bonus = 1;

    const estado = estadoDistribuicao(pericias);
    expect(estado.situacao).toBe("acima");
    expect(estado.excedenteDois).toBe(3);
    expect(estado.excedenteUm).toBe(3);
  });

  it("mais +1 que a referência, mas +2 dentro, também é acima", () => {
    const pericias = periciasIniciais();
    pericias[0].bonus = 2;
    for (let i = 1; i <= 7; i += 1) pericias[i].bonus = 1;

    const estado = estadoDistribuicao(pericias);
    expect(estado.situacao).toBe("acima");
    expect(estado.excedenteDois).toBe(0);
    expect(estado.excedenteUm).toBe(2);
  });
});

describe("garantirPericiasOficiais (migração de fichas antigas)", () => {
  it("preenche lista vazia com as 29 oficiais", () => {
    const resultado = garantirPericiasOficiais([]);
    expect(resultado).toHaveLength(29);
    expect(resultado.every((p) => p.bonus === 0)).toBe(true);
  });

  it("aceita null/undefined (campo ausente no Firestore)", () => {
    expect(garantirPericiasOficiais(null)).toHaveLength(29);
    expect(garantirPericiasOficiais(undefined)).toHaveLength(29);
  });

  it("preserva bônus já salvos e a ordem canônica", () => {
    const salvas: Pericia[] = [
      { ...pericia("ocultismo", 2) },
      { ...pericia("intuicao", 1) },
    ];
    const resultado = garantirPericiasOficiais(salvas);

    expect(resultado).toHaveLength(29);
    expect(resultado[0].id).toBe("acrobacia"); // ordem canônica mantida
    const ocultismo = resultado.find((p) => p.id === "ocultismo");
    const intuicao = resultado.find((p) => p.id === "intuicao");
    expect(ocultismo?.bonus).toBe(2);
    expect(intuicao?.bonus).toBe(1);
  });

  it("converte o campo legado `valor` (0–5) para a escala 0–2", () => {
    const legadas = [
      { id: "luta", nome: "Luta", atributoBase: "corpo", valor: 4 } as unknown as Pericia,
      { id: "crime", nome: "Crime", atributoBase: "instinto", valor: 1 } as unknown as Pericia,
    ];
    const resultado = garantirPericiasOficiais(legadas);
    expect(resultado.find((p) => p.id === "luta")?.bonus).toBe(2);
    expect(resultado.find((p) => p.id === "crime")?.bonus).toBe(1);
  });

  it("mantém perícias desconhecidas no fim da lista", () => {
    const salvas: Pericia[] = [
      { id: "antiga", nome: "Antiga", atributoBase: "saber", bonus: 1 },
    ];
    const resultado = garantirPericiasOficiais(salvas);
    expect(resultado).toHaveLength(30);
    expect(resultado[resultado.length - 1].id).toBe("antiga");
    expect(resultado[resultado.length - 1].bonus).toBe(1);
  });
});
