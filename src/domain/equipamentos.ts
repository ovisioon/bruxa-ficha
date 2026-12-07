/**
 * Equipamentos: catálogo do sistema, economia em UM e controle de carga.
 *
 * Regras isoladas aqui (domínio puro, sem React/Firebase):
 * - Cada item ocupa `slots` de carga por unidade; a capacidade base é 8.
 * - Acima de 8 slots o personagem fica SOBRECARREGADO (−2 em testes
 *   físicos e de mobilidade). A condição é derivada do inventário —
 *   nunca persistida — e não bloqueia carregar mais do que a capacidade.
 * - Compra atômica: só ocorre se saldoUM >= custoUM; subtrai o custo e
 *   adiciona o item ao inventário (agrupando entrada igual por nome+categoria).
 * - Saldo inicial: 100 UM. Ajuste manual direto é permitido (Mestre/jogador),
 *   mas compras nunca deixam o saldo negativo.
 */

import type { Equipamento } from "./ficha";

/** Categorias de itens (as do sistema + "personalizado" para itens manuais). */
export const CATEGORIAS = [
  "arma_corpo",
  "arma_distancia",
  "protecao",
  "ferramenta",
  "exploracao",
  "sobrevivencia",
  "material_ocultista",
  "personalizado",
] as const;

export type CategoriaEquipamento = (typeof CATEGORIAS)[number];

export const ROTULO_CATEGORIA: Record<CategoriaEquipamento, string> = {
  arma_corpo: "Arma corpo a corpo",
  arma_distancia: "Arma à distância",
  protecao: "Proteção",
  ferramenta: "Ferramenta",
  exploracao: "Exploração",
  sobrevivencia: "Sobrevivência",
  material_ocultista: "Material ocultista",
  personalizado: "Personalizado",
};

/** Saldo inicial de uma ficha nova, em UM. */
export const SALDO_INICIAL_UM = 100;

/** Capacidade base de carga (slots). */
export const CAPACIDADE_SLOTS = 8;

/** Penalidade aplicada quando sobrecarregado. */
export const PENALIDADE_SOBRECARGA = 2;

/** Item do catálogo do sistema (não entra no inventário por si só). */
export type ItemCatalogo = {
  id: string;
  nome: string;
  categoria: Exclude<CategoriaEquipamento, "personalizado">;
  custoUM: number;
  slots: number;
  descricao: string;
};

type DefinicaoCatalogo = Omit<ItemCatalogo, "id">;

/** Catálogo oficial do sistema, agrupado por categoria. */
const DEFINICOES: DefinicaoCatalogo[] = [
  // ── Armas corpo a corpo ─────────────────────────────────────────────
  { nome: "Adaga", categoria: "arma_corpo", custoUM: 10, slots: 1, descricao: "Leve e discreta; pode ser arremessada." },
  { nome: "Clava", categoria: "arma_corpo", custoUM: 15, slots: 2, descricao: "Improvisada e pesada; quebra com o uso." },
  { nome: "Lança", categoria: "arma_corpo", custoUM: 20, slots: 2, descricao: "Mantém o inimigo à distância; bom alcance no empurrão." },
  { nome: "Facão", categoria: "arma_corpo", custoUM: 25, slots: 2, descricao: "Fio largo; comum entre colhedores e viajantes." },
  { nome: "Espada curta", categoria: "arma_corpo", custoUM: 30, slots: 2, descricao: "Equilibrada e confiável em qualquer mão." },
  { nome: "Machado de mão", categoria: "arma_corpo", custoUM: 35, slots: 2, descricao: "Serve também como ferramenta de acampamento." },
  { nome: "Marreta", categoria: "arma_corpo", custoUM: 40, slots: 3, descricao: "Esmaga armaduras, portas e paciências." },
  { nome: "Foicinha", categoria: "arma_corpo", custoUM: 45, slots: 3, descricao: "Lâmina curva de colheita, carregada de simbolismo." },

  // ── Armas à distância ───────────────────────────────────────────────
  { nome: "Funda", categoria: "arma_distancia", custoUM: 5, slots: 1, descricao: "Munição: pedras; discreta e barata." },
  { nome: "Dardos (3)", categoria: "arma_distancia", custoUM: 15, slots: 1, descricao: "Conjunto de arremesso; leve para carregar." },
  { nome: "Flechas (10)", categoria: "arma_distancia", custoUM: 10, slots: 1, descricao: "Munição para arcos." },
  { nome: "Virotes (10)", categoria: "arma_distancia", custoUM: 12, slots: 1, descricao: "Munição para bestas." },
  { nome: "Arco curto", categoria: "arma_distancia", custoUM: 40, slots: 2, descricao: "Rápido de preparar; munição vendida à parte." },
  { nome: "Besta", categoria: "arma_distancia", custoUM: 75, slots: 3, descricao: "Recarga lenta, mas disparo certeiro." },

  // ── Proteções ───────────────────────────────────────────────────────
  { nome: "Roupa acolchoada", categoria: "protecao", custoUM: 20, slots: 2, descricao: "Discreta sob as vestes; absorve impactos leves." },
  { nome: "Escudo de madeira", categoria: "protecao", custoUM: 25, slots: 2, descricao: "Bloqueia golpes e projéteis." },
  { nome: "Couraça de couro", categoria: "protecao", custoUM: 60, slots: 3, descricao: "Proteção firme sem sacrificar a mobilidade." },
  { nome: "Amuleto de ossos", categoria: "protecao", custoUM: 80, slots: 1, descricao: "Talismã contra o olhado e a má sorte." },
  { nome: "Cota de malha", categoria: "protecao", custoUM: 150, slots: 4, descricao: "Pesada e barulhenta; protege quase tudo." },

  // ── Ferramentas ─────────────────────────────────────────────────────
  { nome: "Pedernal e aço", categoria: "ferramenta", custoUM: 4, slots: 1, descricao: "Acende fogueiras, velas e tochas." },
  { nome: "Kit de curas", categoria: "ferramenta", custoUM: 45, slots: 2, descricao: "Bandagens, suturas e ervas; +1 em Medicina quando usado." },
  { nome: "Ferramentas de artesão", categoria: "ferramenta", custoUM: 40, slots: 3, descricao: "Para ofícios específicos (Profissão)." },
  { nome: "Kit de arrombamento", categoria: "ferramenta", custoUM: 50, slots: 2, descricao: "Gazelas, alavancas e limas finas." },
  { nome: "Kit de alquimia", categoria: "ferramenta", custoUM: 70, slots: 2, descricao: "Preparar poções, antídotos e essências." },

  // ── Exploração ──────────────────────────────────────────────────────
  { nome: "Tocha", categoria: "exploracao", custoUM: 2, slots: 1, descricao: "Ilumina cerca de 9 metros por 1 hora." },
  { nome: "Óleo (3 doses)", categoria: "exploracao", custoUM: 5, slots: 1, descricao: "Alimenta lanterna; também queima." },
  { nome: "Corda (15 m)", categoria: "exploracao", custoUM: 5, slots: 1, descricao: "Cânhamo trançado e resistente." },
  { nome: "Mochila", categoria: "exploracao", custoUM: 10, slots: 1, descricao: "Organiza a carga do viajante." },
  { nome: "Lanterna de óleo", categoria: "exploracao", custoUM: 15, slots: 1, descricao: "Luz fechada, resistente ao vento." },
  { nome: "Mapa da região", categoria: "exploracao", custoUM: 25, slots: 1, descricao: "Trilhas, vilas e marcos antigos." },
  { nome: "Bússola", categoria: "exploracao", custoUM: 30, slots: 1, descricao: "Aponta o norte verdadeiro… quase sempre." },

  // ── Sobrevivência ───────────────────────────────────────────────────
  { nome: "Odre de água", categoria: "sobrevivencia", custoUM: 3, slots: 1, descricao: "Água para um dia de caminhada." },
  { nome: "Cobertor de lã", categoria: "sobrevivencia", custoUM: 5, slots: 1, descricao: "Contra o frio da noite." },
  { nome: "Rações (3 dias)", categoria: "sobrevivencia", custoUM: 6, slots: 1, descricao: "Carne seca, pão duro e frutas." },
  { nome: "Linhas e iscas", categoria: "sobrevivencia", custoUM: 8, slots: 1, descricao: "Pesca de sobrevivência em rios e lagos." },
  { nome: "Armadilha pequena", categoria: "sobrevivencia", custoUM: 12, slots: 1, descricao: "Captura caça miúda sem ruído." },
  { nome: "Barraca (2 pessoas)", categoria: "sobrevivencia", custoUM: 40, slots: 2, descricao: "Abrigo de lona e varas, armado em minutos." },

  // ── Materiais ocultistas ────────────────────────────────────────────
  { nome: "Giz ceremonial", categoria: "material_ocultista", custoUM: 8, slots: 1, descricao: "Traça símbolos que apagam ao amanhecer." },
  { nome: "Incenso (5 varetas)", categoria: "material_ocultista", custoUM: 10, slots: 1, descricao: "Purifica ambientes e acalma espíritos." },
  { nome: "Velas rituais (caixa)", categoria: "material_ocultista", custoUM: 12, slots: 1, descricao: "Cera pura para círculos e vigílias." },
  { nome: "Ervas secas (sortido)", categoria: "material_ocultista", custoUM: 15, slots: 1, descricao: "Arruda, alecrim, sálvia e outras essências." },
  { nome: "Sal consagrado", categoria: "material_ocultista", custoUM: 18, slots: 1, descricao: "Barreiras, purificação e proteção." },
  { nome: "Tinta e pena", categoria: "material_ocultista", custoUM: 20, slots: 1, descricao: "Para inscrever talismãs e encantos." },
  { nome: "Sangue de cordeiro (frasco)", categoria: "material_ocultista", custoUM: 30, slots: 1, descricao: "Componente raro de rituais." },
  { nome: "Cristal bruto", categoria: "material_ocultista", custoUM: 60, slots: 1, descricao: "Amplifica e estabiliza manifestações." },
];

/** Catálogo oficial completo, com ids derivados (`cat_<slug>`). */
export const CATALOGO_SISTEMA: readonly ItemCatalogo[] = DEFINICOES.map((d) => ({
  ...d,
  id: `cat_${d.nome.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`,
}));

/** Itens do catálogo de uma categoria (ordem do catálogo preservada). */
export function itensPorCategoria(
  categoria: Exclude<CategoriaEquipamento, "personalizado">,
): ItemCatalogo[] {
  return CATALOGO_SISTEMA.filter((i) => i.categoria === categoria);
}

/** Categorias que têm itens no catálogo, na ordem canônica. */
export const CATEGORIAS_DO_CATALOGO = [
  "arma_corpo",
  "arma_distancia",
  "protecao",
  "ferramenta",
  "exploracao",
  "sobrevivencia",
  "material_ocultista",
] as const satisfies readonly Exclude<CategoriaEquipamento, "personalizado">[];

// ── Carga / sobrecarga ────────────────────────────────────────────────

/** Total de slots ocupados = Σ (quantidade × slots por unidade). */
export function slotsUsados(inventario: Equipamento[]): number {
  return inventario.reduce(
    (total, item) => total + Math.max(0, Math.round(item.quantidade)) * Math.max(0, item.slots),
    0,
  );
}

export type EstadoCarga = {
  slotsUsados: number;
  capacidade: number;
  /** Excesso de slots acima da capacidade (0 se nenhum). */
  excesso: number;
  /** `true` quando slotsUsados > capacidade — ativa a condição Sobrecarregado. */
  sobrecarregado: boolean;
};

/**
 * Estado de carga derivado do inventário. Não bloqueia carregar além da
 * capacidade: apenas ativa a condição/alerta de sobrecarga.
 */
export function estadoCarga(inventario: Equipamento[]): EstadoCarga {
  const usados = slotsUsados(inventario);
  const excesso = Math.max(0, usados - CAPACIDADE_SLOTS);
  return {
    slotsUsados: usados,
    capacidade: CAPACIDADE_SLOTS,
    excesso,
    sobrecarregado: usados > CAPACIDADE_SLOTS,
  };
}

/** Rótulo compacto da carga, ex.: "7/8" ou "10/8". */
export function rotuloCarga(estado: EstadoCarga): string {
  return `${estado.slotsUsados}/${estado.capacidade}`;
}

// ── Compra ────────────────────────────────────────────────────────────

export type ResultadoCompra =
  | { ok: true; saldoUM: number; inventario: Equipamento[] }
  | { ok: false; motivo: string };

/** Dados mínimos para comprar/adicionar um item ao inventário. */
export type DadosItem = {
  nome: string;
  categoria: CategoriaEquipamento;
  custoUM: number;
  slots: number;
  descricao?: string;
};

/** Gera um id para novas entradas de inventário (client-side). */
export function novoIdInventario(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `inv_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Tenta comprar um item: verifica o saldo, subtrai o custo e adiciona o
 * item ao inventário — atomicamente (a função é pura; ou tudo, ou nada).
 *
 * Agrupamento: se já existe entrada com o mesmo nome + categoria, apenas
 * incrementa a quantidade; caso contrário cria uma nova entrada.
 */
export function comprarItem(
  saldoUM: number,
  inventario: Equipamento[],
  item: DadosItem,
): ResultadoCompra {
  const custo = Math.max(0, Math.round(item.custoUM));
  if (saldoUM < custo) {
    return {
      ok: false,
      motivo: `Saldo insuficiente: ${item.nome} custa ${custo} UM e você tem ${saldoUM} UM.`,
    };
  }

  const existente = inventario.find(
    (e) => e.nome === item.nome && e.categoria === item.categoria,
  );

  const novoInventario: Equipamento[] = existente
    ? inventario.map((e) =>
        e.id === existente.id ? { ...e, quantidade: e.quantidade + 1 } : e,
      )
    : [
        ...inventario,
        {
          id: novoIdInventario(),
          nome: item.nome,
          categoria: item.categoria,
          quantidade: 1,
          slots: Math.max(0, Math.round(item.slots)),
          custoUM: custo,
          descricao: item.descricao,
          equipado: false,
        },
      ];

  return { ok: true, saldoUM: saldoUM - custo, inventario: novoInventario };
}

// ── Inventário (adição manual e normalização) ─────────────────────────

/** Adiciona um item personalizado diretamente ao inventário (sem custo). */
export function adicionarItemManual(
  inventario: Equipamento[],
  item: DadosItem,
  quantidade: number,
): Equipamento[] {
  const existente = inventario.find(
    (e) => e.nome === item.nome && e.categoria === item.categoria,
  );
  const qtd = Math.max(1, Math.round(quantidade) || 1);

  if (existente) {
    return inventario.map((e) =>
      e.id === existente.id ? { ...e, quantidade: e.quantidade + qtd } : e,
    );
  }

  return [
    ...inventario,
    {
      id: novoIdInventario(),
      nome: item.nome.trim() || "Item sem nome",
      categoria: item.categoria,
      quantidade: qtd,
      slots: Math.max(0, Math.round(item.slots) || 1),
      custoUM: Math.max(0, Math.round(item.custoUM)),
      descricao: item.descricao?.trim() || undefined,
      equipado: false,
    },
  ];
}

/**
 * Garante um inventário válido: entradas com categoria e slots definidos,
 * quantidade ≥ 1. Recupera fichas antigas salvas sem esses campos.
 */
export function garantirInventario(
  inventario: Equipamento[] | null | undefined,
): Equipamento[] {
  return (inventario ?? []).map((e, indice) => ({
    id: e.id ?? `inv_legado_${indice}`,
    nome: e.nome ?? "Item sem nome",
    categoria: (CATEGORIAS as readonly string[]).includes(e.categoria)
      ? e.categoria
      : "personalizado",
    quantidade: Math.max(1, Math.round(Number(e.quantidade ?? 1)) || 1),
    slots: Math.max(0, Math.round(Number(e.slots ?? 1)) || 0),
    custoUM: e.custoUM == null ? undefined : Math.max(0, Math.round(Number(e.custoUM))),
    descricao: e.descricao ?? undefined,
    equipado: Boolean(e.equipado),
  }));
}
