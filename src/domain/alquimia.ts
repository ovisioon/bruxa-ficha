/**
 * Alquimia: sistema de ingredientes, coleta, preparo e receitas.
 *
 * Regras isoladas aqui (domínio puro, sem React/Firebase):
 * - Ingredientes em 4 categorias: Vegetais, Minerais, Orgânicos, Sobrenaturais.
 * - Coleta: 3d6 + Instinto + Sobrevivência (CD base 12). Ferramenta apropriada remove penalidade;
 *   sem ferramenta ou ferramenta improvisada: -2 no teste.
 * - Preparo: 3d6 + Saber + Alquimia (CD da receita). Kit de alquimia remove penalidade;
 *   sem kit ou kit improvisado: -2 no teste.
 * - Regra: máximo 1 poção por rodada (ação principal).
 * - Receitas oficiais: Antídoto alquímico, Elixir restaurador, Essência de Seiva,
 *   Frasco incendiário, Fumaça obscurecedora, Tônico de resistência.
 */

import type { Atributos } from "./atributos";

/** Categorias de ingredientes alquímicos. */
export const CATEGORIAS_INGREDIENTE = [
  "vegetal",
  "mineral",
  "organico",
  "sobrenatural",
] as const;

export type CategoriaIngrediente = (typeof CATEGORIAS_INGREDIENTE)[number];

export const ROTULO_CATEGORIA_INGREDIENTE: Record<CategoriaIngrediente, string> = {
  vegetal: "Vegetais",
  mineral: "Minerais",
  organico: "Orgânicos",
  sobrenatural: "Sobrenaturais",
};

/** Ingredientes brasileiros inspirados na flora/fauna/mineralogia nacional. */
export const INGREDIENTES_BASE: readonly IngredienteBase[] = [
  // ── Vegetais ──────────────────────────────────────────────────────────
  { id: "alecrim", nome: "Alecrim", categoria: "vegetal", raridade: "comum", descricao: "Erva aromática; purifica e fortalece." },
  { id: "arnica-brasileira", nome: "Arnica-brasileira", categoria: "vegetal", raridade: "comum", descricao: "Anti-inflamatório natural; fecha ferimentos." },
  { id: "boldo", nome: "Boldo", categoria: "vegetal", raridade: "comum", descricao: "Amargo e purgante; limpa toxinas." },
  { id: "erva-cidreira", nome: "Erva-cidreira", categoria: "vegetal", raridade: "comum", descricao: "Calmante; restaura a mente e o corpo." },
  { id: "guaco", nome: "Guaco", categoria: "vegetal", raridade: "comum", descricao: "Trepa-de-sombra; expectorante e antiofídico." },
  { id: "guarana", nome: "Guaraná", categoria: "vegetal", raridade: "incomum", descricao: "Semente energética; acelera recuperação." },
  { id: "jambu", nome: "Jambu", categoria: "vegetal", raridade: "incomum", descricao: "Formigamento na língua; anestésico local." },
  { id: "resina-copaiba", nome: "Resina de copaíba", categoria: "vegetal", raridade: "raro", descricao: "Oleorresina cicatrizante e antibiótica." },
  // ── Minerais ──────────────────────────────────────────────────────────
  { id: "argila", nome: "Argila", categoria: "mineral", raridade: "comum", descricao: "Terra fina; base para emplastos e frascos." },
  { id: "carvao-vegetal", nome: "Carvão vegetal", categoria: "mineral", raridade: "comum", descricao: "Absorve venenos; filtra impurezas." },
  { id: "cristais-minerais", nome: "Cristais minerais", categoria: "mineral", raridade: "incomum", descricao: "Fragmentos de quartzo e turmalina; condutores de Seiva." },
  { id: "sal-mineral", nome: "Sal mineral", categoria: "mineral", raridade: "comum", descricao: "Preserva e estabiliza misturas." },
  // ── Orgânicos ─────────────────────────────────────────────────────────
  { id: "musgo", nome: "Musgo", categoria: "organico", raridade: "comum", descricao: "Retém umidade; curativo natural." },
  { id: "sangue-fresco", nome: "Sangue fresco", categoria: "organico", raridade: "incomum", descricao: "Vitalidade crua; perigoso se mal manipulado." },
  { id: "ossos-moidos", nome: "Ossos moídos", categoria: "organico", raridade: "comum", descricao: "Cálcio e estrutura; fixa encantamentos." },
  { id: "gordura-animal", nome: "Gordura animal", categoria: "organico", raridade: "comum", descricao: "Base para unguentos e pomadas." },
  // ── Sobrenaturais ─────────────────────────────────────────────────────
  { id: "essencia-espirito", nome: "Essência de espírito", categoria: "sobrenatural", raridade: "raro", descricao: "Resíduo de entidade; volátil e potente." },
  { id: "laco-lunar", nome: "Lágrima lunar", categoria: "sobrenatural", raridade: "raro", descricao: "Orvalho de noite de lua cheia; purificador." },
  { id: "cinza-ritual", nome: "Cinza ritual", categoria: "sobrenatural", raridade: "incomum", descricao: "Resto de oferenda queimada; carrega intenção." },
  { id: "seiva-bruta", nome: "Seiva bruta", categoria: "sobrenatural", raridade: "raro", descricao: "Sangue da floresta; fonte pura de poder." },
];

export type IngredienteBase = {
  id: string;
  nome: string;
  categoria: CategoriaIngrediente;
  raridade: "comum" | "incomum" | "raro";
  descricao: string;
};

/** Ingrediente no inventário alquímico do personagem (quantidade por entrada). */
export type IngredienteInventario = {
  id: string; // igual ao id do ingrediente base
  quantidade: number;
};

/** Estado do inventário alquímico (lista de ingredientes com quantidade). */
export type EstadoAlquimia = {
  ingredientes: IngredienteInventario[];
};

/** Estado inicial vazio de alquimia. */
export const ESTADO_ALQUIMIA_INICIAL: EstadoAlquimia = {
  ingredientes: [],
};

/** CD base para coleta de ingredientes. */
export const CD_COLETA_BASE = 12;

/** Penalidade sem ferramenta apropriada (coleta ou preparo). */
export const PENALIDADE_SEM_FERRAMENTA = -2;

/** Resultado de um teste de coleta. */
export type ResultadoColeta = {
  sucesso: boolean;
  total: number;        // 3d6 + Instinto + Sobrevivência
  somaDados: number;    // apenas os 3d6
  bonus: number;        // Instinto + Sobrevivência (+ ferramenta)
  ingredienteId: string;
  quantidade: number;   // 1 se sucesso, 0 se falha
  descricao: string;
};

/**
 * Rola teste de coleta de ingrediente (3d6 + Instinto + Sobrevivência).
 * @param instinto Valor do atributo Instinto (0–5)
 * @param sobrevivencia Bônus da perícia Sobrevivência (0–2)
 * @param temFerramenta Se tem ferramenta apropriada (kit de alquimia, bolsa de coleta, etc.)
 * @param cd Dificuldade (padrão 12; pode variar por raridade/região)
 */
export function testarColeta(
  instinto: number,
  sobrevivencia: number,
  temFerramenta: boolean,
  cd: number = CD_COLETA_BASE,
): ResultadoColeta {
  const d1 = Math.floor(Math.random() * 6) + 1;
  const d2 = Math.floor(Math.random() * 6) + 1;
  const d3 = Math.floor(Math.random() * 6) + 1;
  const somaDados = d1 + d2 + d3;

  const bonusFerramenta = temFerramenta ? 0 : PENALIDADE_SEM_FERRAMENTA;
  const bonus = instinto + sobrevivencia + bonusFerramenta;
  const total = somaDados + bonus;
  const sucesso = total >= cd;

  return {
    sucesso,
    total,
    somaDados,
    bonus,
    ingredienteId: "",
    quantidade: sucesso ? 1 : 0,
    descricao: sucesso
      ? `Coleta bem-sucedida (${somaDados}+${bonus}=${total} ≥ CD ${cd})`
      : `Falha na coleta (${somaDados}+${bonus}=${total} < CD ${cd})`,
  };
}

/** Receita alquímica oficial. */
export type ReceitaAlquimia = {
  id: string;
  nome: string;
  categoria: "pocao" | "essencia" | "fruto" | "outro";
  cd: number;                    // CD do teste de preparo (3d6 + Saber + Alquimia)
  ingredientes: { ingredienteId: string; quantidade: number }[];
  efeito: string;                // Descrição mecânica do efeito
  duracao?: string;              // Ex.: "1 cena", "1 hora", "instantâneo"
  slots: number;                 // Slots de carga do item resultante (por unidade)
};

/** Catálogo oficial de receitas alquímicas. */
export const RECEITAS_ALQUIMIA: readonly ReceitaAlquimia[] = [
  {
    id: "antidoto-alquimico",
    nome: "Antídoto alquímico",
    categoria: "pocao",
    cd: 14,
    ingredientes: [
      { ingredienteId: "boldo", quantidade: 1 },
      { ingredienteId: "carvao-vegetal", quantidade: 1 },
      { ingredienteId: "sal-mineral", quantidade: 1 },
    ],
    efeito: "Neutraliza venenos e toxinas no organismo. Remove a condição Envenenado e concede vantagem no próximo teste contra veneno nas próximas 24h.",
    duracao: "Instantâneo",
    slots: 1,
  },
  {
    id: "elixir-restaurador",
    nome: "Elixir restaurador",
    categoria: "pocao",
    cd: 15,
    ingredientes: [
      { ingredienteId: "arnica-brasileira", quantidade: 1 },
      { ingredienteId: "erva-cidreira", quantidade: 1 },
      { ingredienteId: "guarana", quantidade: 1 },
      { ingredienteId: "mel", quantidade: 1 }, // ingrediente "comum" implícito
    ],
    efeito: "Recupera 1d6 de Vitalidade e remove 1 nível de Cansaço (mínimo 0).",
    duracao: "Instantâneo",
    slots: 1,
  },
  {
    id: "essencia-seiva",
    nome: "Essência de Seiva",
    categoria: "essencia",
    cd: 18,
    ingredientes: [
      { ingredienteId: "seiva-bruta", quantidade: 1 },
      { ingredienteId: "cristais-minerais", quantidade: 1 },
      { ingredienteId: "laco-lunar", quantidade: 1 },
    ],
    efeito: "Recupera 2 de Seiva (máximo do máximo). Pode ser usada para potencializar rituais (+1 no teste de rituais na cena).",
    duracao: "Instantâneo",
    slots: 1,
  },
  {
    id: "frasco-incendiario",
    nome: "Frasco incendiário",
    categoria: "fruto",
    cd: 13,
    ingredientes: [
      { ingredienteId: "resina-copaiba", quantidade: 1 },
      { ingredienteId: "carvao-vegetal", quantidade: 2 },
      { ingredienteId: "gordura-animal", quantidade: 1 },
    ],
    efeito: "Arma de arremesso (alcance curto). Causa 2d6 de dano de fogo em área (2m). Alvos na área testam Acrobacia CD 12 para metade.",
    duracao: "Instantâneo (uso único)",
    slots: 1,
  },
  {
    id: "fumaca-obscurecedora",
    nome: "Fumaça obscurecedora",
    categoria: "fruto",
    cd: 12,
    ingredientes: [
      { ingredienteId: "musgo", quantidade: 2 },
      { ingredienteId: "cinza-ritual", quantidade: 1 },
      { ingredienteId: "argila", quantidade: 1 },
    ],
    efeito: "Cria nuvem de fumaça densa (raio 4m) por 1 rodada. Bloqueia linha de visão; testes de Percepção e ataque à distância dentro/sobre a nuvem têm Desvantagem.",
    duracao: "1 rodada",
    slots: 1,
  },
  {
    id: "tonico-resistencia",
    nome: "Tônico de resistência",
    categoria: "pocao",
    cd: 16,
    ingredientes: [
      { ingredienteId: "jambu", quantidade: 1 },
      { ingredienteId: "guaco", quantidade: 1 },
      { ingredienteId: "ossos-moidos", quantidade: 1 },
      { ingredienteId: "alecrim", quantidade: 1 },
    ],
    efeito: "Concede +1 em testes de Corpo e Vontade por 1 hora. Reduz dano de frio/calor/veneno em 1 (mínimo 0) no mesmo período.",
    duracao: "1 hora",
    slots: 1,
  },
];

/** Resultado de um teste de preparo alquímico. */
export type ResultadoPreparo = {
  sucesso: boolean;
  total: number;        // 3d6 + Saber + Alquimia
  somaDados: number;    // apenas os 3d6
  bonus: number;        // Saber + Alquimia (+ kit)
  receitaId: string;
  quantidadeProduzida: number; // 1 se sucesso, 0 se falha
  descricao: string;
};

/**
 * Rola teste de preparo alquímico (3d6 + Saber + Alquimia).
 * @param saber Valor do atributo Saber (0–5)
 * @param alquimia Bônus da perícia Alquimia/Ciências/Medicina (0–2, usa o maior aplicável)
 * @param temKit Se tem Kit de alquimia equipado
 * @param cd Dificuldade da receita
 */
export function testarPreparo(
  saber: number,
  alquimia: number,
  temKit: boolean,
  cd: number,
): ResultadoPreparo {
  const d1 = Math.floor(Math.random() * 6) + 1;
  const d2 = Math.floor(Math.random() * 6) + 1;
  const d3 = Math.floor(Math.random() * 6) + 1;
  const somaDados = d1 + d2 + d3;

  const bonusKit = temKit ? 0 : PENALIDADE_SEM_FERRAMENTA;
  const bonus = saber + alquimia + bonusKit;
  const total = somaDados + bonus;
  const sucesso = total >= cd;

  return {
    sucesso,
    total,
    somaDados,
    bonus,
    receitaId: "",
    quantidadeProduzida: sucesso ? 1 : 0,
    descricao: sucesso
      ? `Preparo bem-sucedido (${somaDados}+${bonus}=${total} ≥ CD ${cd})`
      : `Falha no preparo (${somaDados}+${bonus}=${total} < CD ${cd}) — ingredientes consumidos`,
  };
}

/** Verifica se o personagem tem os ingredientes necessários para uma receita. */
export function podePreparar(
  estado: EstadoAlquimia,
  receita: ReceitaAlquimia,
): { ok: boolean; faltando: { ingredienteId: string; nome: string; necessario: number; tem: number }[] } {
  const faltando = receita.ingredientes
    .map((ing) => {
      const item = estado.ingredientes.find((i) => i.id === ing.ingredienteId);
      const tem = item?.quantidade ?? 0;
      return { ...ing, tem, ok: tem >= ing.quantidade };
    })
    .filter((i) => !i.ok);

  return {
    ok: faltando.length === 0,
    faltando: faltando.map((f) => ({
      ingredienteId: f.ingredienteId,
      nome: INGREDIENTES_BASE.find((b) => b.id === f.ingredienteId)?.nome ?? f.ingredienteId,
      necessario: f.quantidade,
      tem: f.tem,
    })),
  };
}

/** Consome ingredientes do inventário alquímico para uma receita. */
export function consumirIngredientes(
  estado: EstadoAlquimia,
  receita: ReceitaAlquimia,
): EstadoAlquimia {
  const novosIngredientes = estado.ingredientes.map((item) => {
    const req = receita.ingredientes.find((r) => r.ingredienteId === item.id);
    if (!req) return item;
    return { ...item, quantidade: Math.max(0, item.quantidade - req.quantidade) };
  }).filter((i) => i.quantidade > 0);

  return { ...estado, ingredientes: novosIngredientes };
}

/** Adiciona ingredientes ao inventário alquímico (agrupa por id). */
export function adicionarIngredientes(
  estado: EstadoAlquimia,
  adicoes: { ingredienteId: string; quantidade: number }[],
): EstadoAlquimia {
  const mapa = new Map(estado.ingredientes.map((i) => [i.id, i.quantidade]));
  for (const a of adicoes) {
    const atual = mapa.get(a.ingredienteId) ?? 0;
    mapa.set(a.ingredienteId, atual + Math.max(1, Math.round(a.quantidade)));
  }
  const ingredientes = Array.from(mapa.entries()).map(([id, quantidade]) => ({ id, quantidade }));
  return { ...estado, ingredientes };
}

/** Remove ingredientes do inventário alquímico (descarte/uso livre). */
export function removerIngredientes(
  estado: EstadoAlquimia,
  remocoes: { ingredienteId: string; quantidade: number }[],
): EstadoAlquimia {
  const mapa = new Map(estado.ingredientes.map((i) => [i.id, i.quantidade]));
  for (const r of remocoes) {
    const atual = mapa.get(r.ingredienteId) ?? 0;
    const nova = Math.max(0, atual - Math.max(1, Math.round(r.quantidade)));
    if (nova > 0) mapa.set(r.ingredienteId, nova);
    else mapa.delete(r.ingredienteId);
  }
  const ingredientes = Array.from(mapa.entries()).map(([id, quantidade]) => ({ id, quantidade }));
  return { ...estado, ingredientes };
}

/** Obtém a quantidade de um ingrediente no inventário. */
export function obterQuantidadeIngrediente(estado: EstadoAlquimia, ingredienteId: string): number {
  return estado.ingredientes.find((i) => i.id === ingredienteId)?.quantidade ?? 0;
}

/** Regras de referência para UI/tooltip. */
export const REGRA_ALQUIMIA_COLETA = `Coleta: 3d6 + Instinto + Sobrevivência (CD ${CD_COLETA_BASE}). Sem ferramenta apropriada: ${PENALIDADE_SEM_FERRAMENTA}.`;
export const REGRA_ALQUIMIA_PREPARO = `Preparo: 3d6 + Saber + Alquimia/Ciências/Medicina (CD da receita). Sem Kit de alquimia: ${PENALIDADE_SEM_FERRAMENTA}. Máx. 1 poção por rodada (ação principal).`;
export const REGRA_ALQUIMIA_GERAL = `${REGRA_ALQUIMIA_COLETA} ${REGRA_ALQUIMIA_PREPARO}`;