/**
 * Sucata e Fabricação: materiais, desmontagem, coleta e receitas de fabricação.
 *
 * Regras isoladas aqui (domínio puro, sem React/Firebase):
 * - Materiais em 8 tipos: Borracha, Couro, Fios e cabos, Madeira, Metal, Pedra, Pano, Plástico, Vidro.
 * - Coleta de sucata: 3d6 + Instinto + Percepção (CDs 10/12/15/18 por raridade).
 * - Desmontagem: 3d6 + Saber + Ciências (CDs 10/12/15/18). Ferramentas apropriadas removem penalidade.
 * - Fabricação: receitas com custos em materiais + teste (3d6 + Saber + Profissão/Alquimia).
 * - Qualidades de item: Improvisado (padrão), Reforçado (custo extra, +1 slot, benefício), Superior (raro, feito por mestre).
 */

import type { Atributos } from "./atributos";

/** Tipos de materiais de sucata. */
export const TIPOS_MATERIAL = [
  "borracha",
  "couro",
  "fios_cabos",
  "madeira",
  "metal",
  "pedra",
  "pano",
  "plastico",
  "vidro",
] as const;

export type TipoMaterial = (typeof TIPOS_MATERIAL)[number];

export const ROTULO_MATERIAL: Record<TipoMaterial, string> = {
  borracha: "Borracha",
  couro: "Couro",
  fios_cabos: "Fios e cabos",
  madeira: "Madeira",
  metal: "Metal",
  pedra: "Pedra",
  pano: "Pano",
  plastico: "Plástico",
  vidro: "Vidro",
};

/** Raridade do material (define CD de coleta/desmontagem). */
export type RaridadeMaterial = "comum" | "incomum" | "raro" | "precioso";

/** Material base (definição do sistema). */
export const MATERIAIS_BASE: readonly MaterialBase[] = [
  // Comuns (CD 10)
  { id: "madeira", nome: "Madeira", tipo: "madeira", raridade: "comum", descricao: "Troncos, galhos, tábuas; base de estruturas e cabos." },
  { id: "pedra", nome: "Pedra", tipo: "pedra", raridade: "comum", descricao: "Rocha, cascalho, seixos; peso e dureza." },
  { id: "pano", nome: "Pano", tipo: "pano", raridade: "comum", descricao: "Tecidos, lonas, fibras; flexível e leve." },
  { id: "fios_cabos", nome: "Fios e cabos", tipo: "fios_cabos", raridade: "comum", descricao: "Cordas, arames, cabos de aço; tração e amarração." },

  // Incomuns (CD 12)
  { id: "metal_comum", nome: "Metal comum", tipo: "metal", raridade: "incomum", descricao: "Ferro, aço doce, latão; estrutura resistente." },
  { id: "couro", nome: "Couro", tipo: "couro", raridade: "incomum", descricao: "Pele curtida; proteção e alças." },
  { id: "borracha", nome: "Borracha", tipo: "borracha", raridade: "incomum", descricao: "Látex, pneus velhos, vedação; elasticidade e isolamento." },
  { id: "plastico", nome: "Plástico", tipo: "plastico", raridade: "incomum", descricao: "Polímeros, garrafas, embalagens; leve e moldável." },

  // Raros (CD 15)
  { id: "metal_refinado", nome: "Metal refinado", tipo: "metal", raridade: "raro", descricao: "Aço de alta liga, titânio; superior para armas/armaduras." },
  { id: "vidro", nome: "Vidro", tipo: "vidro", raridade: "raro", descricao: "Vidro plano, frascos, lentes; óptica e recipientes." },

  // Preciosos (CD 18)
  { id: "componentes_eletronicos", nome: "Componentes eletrônicos", tipo: "metal", raridade: "precioso", descricao: "Circuitos, chips, sensores; tecnologia avançada." },
  { id: "cristais_energia", nome: "Cristais de energia", tipo: "pedra", raridade: "precioso", descricao: "Cristais que armazenam Seiva; raríssimos." },
];

export type MaterialBase = {
  id: string;
  nome: string;
  tipo: TipoMaterial;
  raridade: RaridadeMaterial;
  descricao: string;
};

/** CD por raridade para coleta/desmontagem. */
export const CD_POR_RARIDADE: Record<RaridadeMaterial, number> = {
  comum: 10,
  incomum: 12,
  raro: 15,
  precioso: 18,
};

/** Penalidade sem ferramentas apropriadas. */
export const PENALIDADE_SEM_FERRAMENTAS = -2;

/** Material no inventário de sucata do personagem. */
export type MaterialInventario = {
  id: string; // igual ao id do material base
  quantidade: number;
};

/** Estado do inventário de sucata/fabricação. */
export type EstadoSucata = {
  materiais: MaterialInventario[];
};

/** Estado inicial vazio de sucata. */
export const ESTADO_SUCATA_INICIAL: EstadoSucata = {
  materiais: [],
};

/** Qualidade do item fabricado. */
export const QUALIDADES = ["improvisado", "reforcado", "superior"] as const;

export type QualidadeItem = (typeof QUALIDADES)[number];

export const ROTULO_QUALIDADE: Record<QualidadeItem, string> = {
  improvisado: "Improvisado",
  reforcado: "Reforcado",
  superior: "Superior",
};

/** Receita de fabricação oficial. */
export type ReceitaFabricacao = {
  id: string;
  nome: string;
  categoria: "arma" | "protecao" | "ferramenta" | "exploracao" | "outro";
  cd: number;                    // CD do teste de fabricação (3d6 + Saber + Profissão/Alquimia)
  materiais: { materialId: string; quantidade: number }[];
  slots: number;                 // Slots de carga do item resultante
  qualidadeBase: QualidadeItem;  // Qualidade mínima (pode ser melhorada com sucesso crítico)
  descricao: string;             // Efeito/benefício mecânico
  melhoriaReforcado?: string;    // Benefício extra se qualidade Reforçado
  melhoriaSuperior?: string;     // Benefício extra se qualidade Superior
};

/** Catálogo oficial de receitas de fabricação. */
export const RECEITAS_FABRICACAO: readonly ReceitaFabricacao[] = [
  {
    id: "armadilha-mecanica",
    nome: "Armadilha mecânica",
    categoria: "ferramenta",
    cd: 13,
    materiais: [
      { materialId: "metal_comum", quantidade: 2 },
      { materialId: "fios_cabos", quantidade: 1 },
      { materialId: "madeira", quantidade: 1 },
    ],
    slots: 1,
    qualidadeBase: "improvisado",
    descricao: "Armadilha de disparo (alavanca, mola, fio). Causa 1d6 dano e prende (CD 12 para escapar). Improvisada: CD 10, 1 uso. Reforçada: CD 14, 2 usos, pode ser rearme. Superior: CD 16, 3 usos, silenciosa.",
    melhoriaReforcado: "CD 14, 2 usos, pode ser rearmada.",
    melhoriaSuperior: "CD 16, 3 usos, silenciosa (não alerta).",
  },
  {
    id: "barricada",
    nome: "Barricada",
    categoria: "exploracao",
    cd: 12,
    materiais: [
      { materialId: "madeira", quantidade: 4 },
      { materialId: "pedra", quantidade: 2 },
      { materialId: "fios_cabos", quantidade: 1 },
    ],
    slots: 3,
    qualidadeBase: "improvisado",
    descricao: "Cobertura parcial para 2 pessoas. Improvisada: CA +2, 10 PV. Reforçada: CA +3, 20 PV, ignora 1 de penetração. Superior: CA +4, 30 PV, ignora 2 de penetração, pode ser montada em 1 ação.",
    melhoriaReforcado: "CA +3, 20 PV, ignora 1 de penetração.",
    melhoriaSuperior: "CA +4, 30 PV, ignora 2 de penetração, montagem em 1 ação.",
  },
  {
    id: "colete-reforcado",
    nome: "Colete reforçado",
    categoria: "protecao",
    cd: 15,
    materiais: [
      { materialId: "couro", quantidade: 3 },
      { materialId: "metal_comum", quantidade: 2 },
      { materialId: "fios_cabos", quantidade: 1 },
      { materialId: "pano", quantidade: 2 },
    ],
    slots: 2,
    qualidadeBase: "improvisado",
    descricao: "Armadura leve (Proteção). Improvisado: +1 CA, 2 slots. Reforçado: +2 CA, 2 slots, reduz penalidade de ruído. Superior: +2 CA, 1 slot, sem penalidade de ruído, +1 em testes de Furtividade.",
    melhoriaReforcado: "+2 CA, 2 slots, reduz penalidade de ruído.",
    melhoriaSuperior: "+2 CA, 1 slot, sem penalidade de ruído, +1 em Furtividade.",
  },
  {
    id: "escudo-improvisado",
    nome: "Escudo improvisado",
    categoria: "protecao",
    cd: 11,
    materiais: [
      { materialId: "madeira", quantidade: 3 },
      { materialId: "metal_comum", quantidade: 1 },
      { materialId: "fios_cabos", quantidade: 1 },
    ],
    slots: 2,
    qualidadeBase: "improvisado",
    descricao: "Escudo (Proteção). Improvisado: +1 CA, quebra em falha crítica de defesa. Reforçado: +2 CA, não quebra. Superior: +2 CA, +1 em testes de bloqueio, pode ser usado para investida (empurrão +1d6).",
    melhoriaReforcado: "+2 CA, não quebra.",
    melhoriaSuperior: "+2 CA, +1 em bloqueio, investida +1d6.",
  },
  {
    id: "gancho-escalada",
    nome: "Gancho de escalada",
    categoria: "ferramenta",
    cd: 12,
    materiais: [
      { materialId: "metal_comum", quantidade: 2 },
      { materialId: "fios_cabos", quantidade: 2 },
    ],
    slots: 1,
    qualidadeBase: "improvisado",
    descricao: "Gancho + corda (15m). Improvisado: CD 12 para fixar, suporta 1 pessoa. Reforçado: CD 10, suporta 2 pessoas. Superior: CD 8, auto-fixante (ação bônus), suporta 3 pessoas.",
    melhoriaReforcado: "CD 10, suporta 2 pessoas.",
    melhoriaSuperior: "CD 8, auto-fixante (ação bônus), suporta 3 pessoas.",
  },
  {
    id: "lanca-improvisada",
    nome: "Lança improvisada",
    categoria: "arma",
    cd: 10,
    materiais: [
      { materialId: "madeira", quantidade: 2 },
      { materialId: "metal_comum", quantidade: 1 },
      { materialId: "fios_cabos", quantidade: 1 },
    ],
    slots: 2,
    qualidadeBase: "improvisado",
    descricao: "Arma corpo a corpo (alcance). Improvisada: 1d6 dano, quebra em 1–2 no d6 do ataque. Reforçada: 1d6+1, não quebra. Superior: 1d8, alcance +1m, +1 em testes de empurrão/desarme.",
    melhoriaReforcado: "1d6+1, não quebra.",
    melhoriaSuperior: "1d8, alcance +1m, +1 em empurrão/desarme.",
  },
];

/** Resultado de um teste de coleta de sucata. */
export type ResultadoColetaSucata = {
  sucesso: boolean;
  total: number;        // 3d6 + Instinto + Percepção
  somaDados: number;    // apenas os 3d6
  bonus: number;        // Instinto + Percepção (+ ferramenta)
  materialId: string;
  quantidade: number;   // 1–3 se sucesso, 0 se falha
  descricao: string;
};

/**
 * Rola teste de coleta de sucata (3d6 + Instinto + Percepção).
 * @param instinto Valor do atributo Instinto (0–5)
 * @param percepcao Bônus da perícia Percepção (0–2)
 * @param temFerramentas Se tem ferramentas de coleta (saco, picareta, etc.)
 * @param raridade Raridade do material alvo (define CD)
 */
export function testarColetaSucata(
  instinto: number,
  percepcao: number,
  temFerramentas: boolean,
  raridade: RaridadeMaterial = "comum",
): ResultadoColetaSucata {
  const d1 = Math.floor(Math.random() * 6) + 1;
  const d2 = Math.floor(Math.random() * 6) + 1;
  const d3 = Math.floor(Math.random() * 6) + 1;
  const somaDados = d1 + d2 + d3;

  const cd = CD_POR_RARIDADE[raridade];
  const bonusFerramentas = temFerramentas ? 0 : PENALIDADE_SEM_FERRAMENTAS;
  const bonus = instinto + percepcao + bonusFerramentas;
  const total = somaDados + bonus;
  const sucesso = total >= cd;

  // Quantidade base 1; +1 se sucesso por 5+, +1 se sucesso por 10+
  let qtd = 0;
  if (sucesso) {
    qtd = 1;
    if (total >= cd + 5) qtd++;
    if (total >= cd + 10) qtd++;
  }

  return {
    sucesso,
    total,
    somaDados,
    bonus,
    materialId: "",
    quantidade: qtd,
    descricao: sucesso
      ? `Coleta bem-sucedida (${somaDados}+${bonus}=${total} ≥ CD ${cd}) — ${qtd} unidade(s)`
      : `Falha na coleta (${somaDados}+${bonus}=${total} < CD ${cd})`,
  };
}

/** Resultado de um teste de desmontagem. */
export type ResultadoDesmontagem = {
  sucesso: boolean;
  total: number;        // 3d6 + Saber + Ciências
  somaDados: number;    // apenas os 3d6
  bonus: number;        // Saber + Ciências (+ ferramentas)
  materialId: string;
  quantidade: number;   // materiais recuperados
  descricao: string;
};

/**
 * Rola teste de desmontagem (3d6 + Saber + Ciências).
 * @param saber Valor do atributo Saber (0–5)
 * @param ciencias Bônus da perícia Ciências (0–2)
 * @param temFerramentas Se tem ferramentas de desmontagem (chaves, alicates, bancada)
 * @param raridade Raridade do material alvo (define CD)
 */
export function testarDesmontagem(
  saber: number,
  ciencias: number,
  temFerramentas: boolean,
  raridade: RaridadeMaterial = "comum",
): ResultadoDesmontagem {
  const d1 = Math.floor(Math.random() * 6) + 1;
  const d2 = Math.floor(Math.random() * 6) + 1;
  const d3 = Math.floor(Math.random() * 6) + 1;
  const somaDados = d1 + d2 + d3;

  const cd = CD_POR_RARIDADE[raridade];
  const bonusFerramentas = temFerramentas ? 0 : PENALIDADE_SEM_FERRAMENTAS;
  const bonus = saber + ciencias + bonusFerramentas;
  const total = somaDados + bonus;
  const sucesso = total >= cd;

  // Quantidade base 1; +1 se sucesso por 5+, +1 se sucesso por 10+
  let qtd = 0;
  if (sucesso) {
    qtd = 1;
    if (total >= cd + 5) qtd++;
    if (total >= cd + 10) qtd++;
  }

  return {
    sucesso,
    total,
    somaDados,
    bonus,
    materialId: "",
    quantidade: qtd,
    descricao: sucesso
      ? `Desmontagem bem-sucedida (${somaDados}+${bonus}=${total} ≥ CD ${cd}) — ${qtd} unidade(s) recuperada(s)`
      : `Falha na desmontagem (${somaDados}+${bonus}=${total} < CD ${cd}) — item danificado`,
  };
}

/** Resultado de um teste de fabricação. */
export type ResultadoFabricacao = {
  sucesso: boolean;
  total: number;        // 3d6 + Saber + Profissão/Alquimia
  somaDados: number;    // apenas os 3d6
  bonus: number;        // Saber + Profissão/Alquimia (+ ferramentas)
  receitaId: string;
  qualidade: QualidadeItem; // qualidade alcançada
  descricao: string;
};

/**
 * Rola teste de fabricação (3d6 + Saber + Profissão/Alquimia).
 * @param saber Valor do atributo Saber (0–5)
 * @param profissao Bônus da perícia Profissão/Alquimia aplicável (0–2)
 * @param temFerramentas Se tem ferramentas adequadas (bancada, forja, kit)
 * @param cd Dificuldade da receita
 */
export function testarFabricacao(
  saber: number,
  profissao: number,
  temFerramentas: boolean,
  cd: number,
): ResultadoFabricacao {
  const d1 = Math.floor(Math.random() * 6) + 1;
  const d2 = Math.floor(Math.random() * 6) + 1;
  const d3 = Math.floor(Math.random() * 6) + 1;
  const somaDados = d1 + d2 + d3;

  const bonusFerramentas = temFerramentas ? 0 : PENALIDADE_SEM_FERRAMENTAS;
  const bonus = saber + profissao + bonusFerramentas;
  const total = somaDados + bonus;
  const sucesso = total >= cd;

  // Qualidade: base = improvisado; +1 nível se sucesso por 5+; +2 se sucesso por 10+
  let qualidade: QualidadeItem = "improvisado";
  if (sucesso) {
    if (total >= cd + 10) qualidade = "superior";
    else if (total >= cd + 5) qualidade = "reforcado";
  }

  return {
    sucesso,
    total,
    somaDados,
    bonus,
    receitaId: "",
    qualidade,
    descricao: sucesso
      ? `Fabricação bem-sucedida (${somaDados}+${bonus}=${total} ≥ CD ${cd}) — Qualidade: ${ROTULO_QUALIDADE[qualidade]}`
      : `Falha na fabricação (${somaDados}+${bonus}=${total} < CD ${cd}) — materiais perdidos`,
  };
}

/** Verifica se tem materiais para uma receita. */
export function podeFabricar(
  estado: EstadoSucata,
  receita: ReceitaFabricacao,
): { ok: boolean; faltando: { materialId: string; nome: string; necessario: number; tem: number }[] } {
  const faltando = receita.materiais
    .map((mat) => {
      const item = estado.materiais.find((m) => m.id === mat.materialId);
      const tem = item?.quantidade ?? 0;
      return { ...mat, tem, ok: tem >= mat.quantidade };
    })
    .filter((m) => !m.ok);

  return {
    ok: faltando.length === 0,
    faltando: faltando.map((f) => ({
      materialId: f.materialId,
      nome: MATERIAIS_BASE.find((b) => b.id === f.materialId)?.nome ?? f.materialId,
      necessario: f.quantidade,
      tem: f.tem,
    })),
  };
}

/** Consome materiais do inventário para uma receita. */
export function consumirMateriais(
  estado: EstadoSucata,
  receita: ReceitaFabricacao,
): EstadoSucata {
  const novosMateriais = estado.materiais.map((item) => {
    const req = receita.materiais.find((r) => r.materialId === item.id);
    if (!req) return item;
    return { ...item, quantidade: Math.max(0, item.quantidade - req.quantidade) };
  }).filter((m) => m.quantidade > 0);

  return { ...estado, materiais: novosMateriais };
}

/** Adiciona materiais ao inventário de sucata (agrupa por id). */
export function adicionarMateriais(
  estado: EstadoSucata,
  adicoes: { materialId: string; quantidade: number }[],
): EstadoSucata {
  const mapa = new Map(estado.materiais.map((m) => [m.id, m.quantidade]));
  for (const a of adicoes) {
    const atual = mapa.get(a.materialId) ?? 0;
    mapa.set(a.materialId, atual + Math.max(1, Math.round(a.quantidade)));
  }
  const materiais = Array.from(mapa.entries()).map(([id, quantidade]) => ({ id, quantidade }));
  return { ...estado, materiais };
}

/** Remove materiais do inventário de sucata (descarte/uso livre). */
export function removerMateriais(
  estado: EstadoSucata,
  remocoes: { materialId: string; quantidade: number }[],
): EstadoSucata {
  const mapa = new Map(estado.materiais.map((m) => [m.id, m.quantidade]));
  for (const r of remocoes) {
    const atual = mapa.get(r.materialId) ?? 0;
    const nova = Math.max(0, atual - Math.max(1, Math.round(r.quantidade)));
    if (nova > 0) mapa.set(r.materialId, nova);
    else mapa.delete(r.materialId);
  }
  const materiais = Array.from(mapa.entries()).map(([id, quantidade]) => ({ id, quantidade }));
  return { ...estado, materiais };
}

/** Obtém a quantidade de um material no inventário. */
export function obterQuantidadeMaterial(estado: EstadoSucata, materialId: string): number {
  return estado.materiais.find((m) => m.id === materialId)?.quantidade ?? 0;
}

/** Regras de referência para UI/tooltip. */
export const REGRA_SUCATA_COLETA = `Coleta de sucata: 3d6 + Instinto + Percepção (CD por raridade: Comum 10, Incomum 12, Raro 15, Precioso 18). Sem ferramentas: ${PENALIDADE_SEM_FERRAMENTAS}.`;
export const REGRA_SUCATA_DESMONTAGEM = `Desmontagem: 3d6 + Saber + Ciências (CD por raridade). Sem ferramentas: ${PENALIDADE_SEM_FERRAMENTAS}.`;
export const REGRA_SUCATA_FABRICACAO = `Fabricação: 3d6 + Saber + Profissão/Alquimia (CD da receita). Sem ferramentas: ${PENALIDADE_SEM_FERRAMENTAS}. Qualidade: Improvisado (base), Reforçado (sucesso por 5+), Superior (sucesso por 10+).`;
export const REGRA_SUCATA_GERAL = `${REGRA_SUCATA_COLETA} ${REGRA_SUCATA_DESMONTAGEM} ${REGRA_SUCATA_FABRICACAO}`;