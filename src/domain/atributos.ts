/**
 * Os 4 atributos centrais do sistema.
 * Fonte: Livro do Jogador (resumo fornecido) — Corpo, Instinto, Saber, Vontade.
 */

export const ATRIBUTOS = ["corpo", "instinto", "saber", "vontade"] as const;

export type Atributo = (typeof ATRIBUTOS)[number];

/** Valor de cada atributo, indexado pelo identificador do atributo. */
export type Atributos = Record<Atributo, number>;

/** Rótulos de exibição (os identificadores já são os termos de jogo). */
export const ROTULO_ATRIBUTO: Record<Atributo, string> = {
  corpo: "Corpo",
  instinto: "Instinto",
  saber: "Saber",
  vontade: "Vontade",
};
