/**
 * Equipamentos: catálogo do sistema, economia em Lótus (LT) e controle de carga.
 *
 * Regras isoladas aqui (domínio puro, sem React/Firebase):
 * - Cada item ocupa `slots` de carga por unidade; a capacidade base é 8.
 * - Acima de 8 slots o personagem fica SOBRECARREGADO (−2 em testes
 *   físicos e de mobilidade). A condição é derivada do inventário —
 *   nunca persistida — e não bloqueia carregar mais do que a capacidade.
 * - Compra atômica: só ocorre se saldoLT >= custoLT; subtrai o custo e
 *   adiciona o item ao inventário (agrupando entrada igual por nome+categoria).
 * - Saldo inicial: 100 LT. Ajuste manual direto é permitido (Mestre/jogador),
 *   mas compras nunca deixam o saldo negativo.
 * - Bônus de defesa de armaduras NÃO se somam: apenas o maior bônus de
 *   armadura equipada aplica (escudos contam como armadura para este fim).
 * - Itens consumíveis (munição, rações, poções) agrupam por nome+categoria.
 */

import type { Equipamento } from "./ficha";

/** Categorias de itens (as do sistema + "personalizado" para itens manuais). */
export const CATEGORIAS = [
  "arma_corpo",
  "arma_distancia",
  "municao",
  "protecao",
  "ferramenta",
  "exploracao",
  "sobrevivencia",
  "material_ocultista",
  "alquimia",
  "sucata",
  "pessoal",
  "personalizado",
] as const;

export type CategoriaEquipamento = (typeof CATEGORIAS)[number];

export const ROTULO_CATEGORIA: Record<CategoriaEquipamento, string> = {
  arma_corpo: "Arma corpo a corpo",
  arma_distancia: "Arma à distância",
  municao: "Munição",
  protecao: "Proteção",
  ferramenta: "Ferramenta",
  exploracao: "Exploração",
  sobrevivencia: "Sobrevivência",
  material_ocultista: "Material ocultista",
  alquimia: "Alquimia",
  sucata: "Sucata",
  pessoal: "Pessoal",
  personalizado: "Personalizado",
};

/** Saldo inicial de uma ficha nova, em Lótus (LT). */
export const SALDO_INICIAL_LT = 100;

/** Alias legado (compatibilidade). */
export const SALDO_INICIAL_UM = SALDO_INICIAL_LT;

/** Capacidade base de carga (slots). */
export const CAPACIDADE_SLOTS = 8;

/** Penalidade aplicada quando sobrecarregado. */
export const PENALIDADE_SOBRECARGA = 2;

/** Item do catálogo do sistema (não entra no inventário por si só). */
export type ItemCatalogo = {
  id: string;
  nome: string;
  categoria: Exclude<CategoriaEquipamento, "personalizado">;
  custoLT: number;
  slots: number;
  descricao: string;
  /** Bônus de defesa (apenas para proteções). Não se soma com outras proteções. */
  bonusDefesa?: number;
  /** Qualidade do item (para itens fabricados). */
  qualidade?: "improvisado" | "reforcado" | "superior";
  /** Usos restantes (para consumíveis/kit). */
  usos?: number;
  /** Usos máximos (para referência). */
  usosMax?: number;
};

type DefinicaoCatalogo = Omit<ItemCatalogo, "id">;

/** Catálogo oficial do sistema, agrupado por categoria. */
const DEFINICOES: DefinicaoCatalogo[] = [
  // ── Armas corpo a corpo ─────────────────────────────────────────────
  { nome: "Adaga", categoria: "arma_corpo", custoLT: 10, slots: 1, descricao: "Leve e discreta; pode ser arremessada." },
  { nome: "Clava", categoria: "arma_corpo", custoLT: 15, slots: 2, descricao: "Improvisada e pesada; quebra com o uso.", qualidade: "improvisado" },
  { nome: "Lança", categoria: "arma_corpo", custoLT: 20, slots: 2, descricao: "Mantém o inimigo à distância; bom alcance no empurrão." },
  { nome: "Facão", categoria: "arma_corpo", custoLT: 25, slots: 2, descricao: "Fio largo; comum entre colhedores e viajantes." },
  { nome: "Espada curta", categoria: "arma_corpo", custoLT: 30, slots: 2, descricao: "Equilibrada e confiável em qualquer mão." },
  { nome: "Machado de mão", categoria: "arma_corpo", custoLT: 35, slots: 2, descricao: "Serve também como ferramenta de acampamento." },
  { nome: "Marreta", categoria: "arma_corpo", custoLT: 40, slots: 3, descricao: "Esmaga armaduras, portas e paciências." },
  { nome: "Foicinha", categoria: "arma_corpo", custoLT: 45, slots: 3, descricao: "Lâmina curva de colheita, carregada de simbolismo." },
  { nome: "Lança improvisada", categoria: "arma_corpo", custoLT: 15, slots: 2, descricao: "Feita na hora; 1d6 dano, frágil.", qualidade: "improvisado" },

  // ── Armas à distância ───────────────────────────────────────────────
  { nome: "Funda", categoria: "arma_distancia", custoLT: 5, slots: 1, descricao: "Munição: pedras; discreta e barata." },
  { nome: "Dardos (3)", categoria: "arma_distancia", custoLT: 15, slots: 1, descricao: "Conjunto de arremesso; leve para carregar.", usos: 3, usosMax: 3 },
  { nome: "Arco curto", categoria: "arma_distancia", custoLT: 40, slots: 2, descricao: "Rápido de preparar; munição vendida à parte." },
  { nome: "Besta", categoria: "arma_distancia", custoLT: 75, slots: 3, descricao: "Recarga lenta, mas disparo certeiro." },

  // ── Munição ─────────────────────────────────────────────────────────
  { nome: "Flechas (10)", categoria: "municao", custoLT: 10, slots: 1, descricao: "Munição para arcos.", usos: 10, usosMax: 10 },
  { nome: "Virotes (10)", categoria: "municao", custoLT: 12, slots: 1, descricao: "Munição para bestas.", usos: 10, usosMax: 10 },
  { nome: "Pedras de funda (20)", categoria: "municao", custoLT: 2, slots: 1, descricao: "Munição para funda.", usos: 20, usosMax: 20 },

  // ── Proteções ───────────────────────────────────────────────────────
  { nome: "Roupa acolchoada", categoria: "protecao", custoLT: 20, slots: 2, descricao: "Discreta sob as vestes; absorve impactos leves.", bonusDefesa: 1 },
  { nome: "Escudo de madeira", categoria: "protecao", custoLT: 25, slots: 2, descricao: "Bloqueia golpes e projéteis.", bonusDefesa: 1 },
  { nome: "Couraça de couro", categoria: "protecao", custoLT: 60, slots: 3, descricao: "Proteção firme sem sacrificar a mobilidade.", bonusDefesa: 2 },
  { nome: "Amuleto de ossos", categoria: "protecao", custoLT: 80, slots: 1, descricao: "Talismã contra o olhado e a má sorte.", bonusDefesa: 1 },
  { nome: "Cota de malha", categoria: "protecao", custoLT: 150, slots: 4, descricao: "Pesada e barulhenta; protege quase tudo.", bonusDefesa: 3 },
  { nome: "Colete reforçado", categoria: "protecao", custoLT: 80, slots: 2, descricao: "Fabricado: +2 CA, 2 slots.", bonusDefesa: 2, qualidade: "reforcado" },
  { nome: "Escudo improvisado", categoria: "protecao", custoLT: 20, slots: 2, descricao: "Fabricado: +1 CA, frágil.", bonusDefesa: 1, qualidade: "improvisado" },

  // ── Ferramentas ─────────────────────────────────────────────────────
  { nome: "Pedernal e aço", categoria: "ferramenta", custoLT: 4, slots: 1, descricao: "Acende fogueiras, velas e tochas." },
  { nome: "Kit de primeiros socorros", categoria: "ferramenta", custoLT: 50, slots: 2, descricao: "5 usos. Usado com Medicina: estabiliza, trata sangramento, faz curativo e auxilia recuperação de lesões.", usos: 5, usosMax: 5 },
  { nome: "Kit de curas", categoria: "ferramenta", custoLT: 45, slots: 2, descricao: "Bandagens, suturas e ervas; +1 em Medicina quando usado." },
  { nome: "Ferramentas de artesão", categoria: "ferramenta", custoLT: 40, slots: 3, descricao: "Para ofícios específicos (Profissão)." },
  { nome: "Kit de arrombamento", categoria: "ferramenta", custoLT: 50, slots: 2, descricao: "Gazelas, alavancas e limas finas." },
  { nome: "Kit de alquimia", categoria: "ferramenta", custoLT: 70, slots: 2, descricao: "Preparar poções, antídotos e essências. Remove penalidade de preparo.", usos: 10, usosMax: 10 },
  { nome: "Ferramentas de desmontagem", categoria: "ferramenta", custoLT: 60, slots: 2, descricao: "Chaves, alicates, serra; remove penalidade de desmontagem/fabricação." },

  // ── Exploração ──────────────────────────────────────────────────────
  { nome: "Tocha", categoria: "exploracao", custoLT: 2, slots: 1, descricao: "Ilumina cerca de 9 metros por 1 hora.", usos: 1, usosMax: 1 },
  { nome: "Óleo (3 doses)", categoria: "exploracao", custoLT: 5, slots: 1, descricao: "Alimenta lanterna; também queima.", usos: 3, usosMax: 3 },
  { nome: "Corda (15 m)", categoria: "exploracao", custoLT: 5, slots: 1, descricao: "Cânhamo trançado e resistente." },
  { nome: "Mochila", categoria: "exploracao", custoLT: 10, slots: 1, descricao: "Organiza a carga do viajante." },
  { nome: "Lanterna de óleo", categoria: "exploracao", custoLT: 15, slots: 1, descricao: "Luz fechada, resistente ao vento." },
  { nome: "Mapa da região", categoria: "exploracao", custoLT: 25, slots: 1, descricao: "Trilhas, vilas e marcos antigos." },
  { nome: "Bússola", categoria: "exploracao", custoLT: 30, slots: 1, descricao: "Aponta o norte verdadeiro… quase sempre." },
  { nome: "Gancho de escalada", categoria: "exploracao", custoLT: 35, slots: 1, descricao: "Gancho + corda 15m; fixação CD 12." },

  // ── Sobrevivência ───────────────────────────────────────────────────
  { nome: "Odre de água", categoria: "sobrevivencia", custoLT: 3, slots: 1, descricao: "Água para um dia de caminhada.", usos: 1, usosMax: 1 },
  { nome: "Cobertor de lã", categoria: "sobrevivencia", custoLT: 5, slots: 1, descricao: "Contra o frio da noite." },
  { nome: "Rações (3 dias)", categoria: "sobrevivencia", custoLT: 6, slots: 1, descricao: "Carne seca, pão duro e frutas.", usos: 3, usosMax: 3 },
  { nome: "Linhas e iscas", categoria: "sobrevivencia", custoLT: 8, slots: 1, descricao: "Pesca de sobrevivência em rios e lagos." },
  { nome: "Armadilha pequena", categoria: "sobrevivencia", custoLT: 12, slots: 1, descricao: "Captura caça miúda sem ruído.", usos: 1, usosMax: 1 },
  { nome: "Barraca (2 pessoas)", categoria: "sobrevivencia", custoLT: 40, slots: 2, descricao: "Abrigo de lona e varas, armado em minutos." },
  { nome: "Armadilha mecânica", categoria: "sobrevivencia", custoLT: 30, slots: 1, descricao: "Fabricada: 1d6 dano + prende (CD 12).", qualidade: "improvisado" },

  // ── Materiais ocultistas ────────────────────────────────────────────
  { nome: "Giz ceremonial", categoria: "material_ocultista", custoLT: 8, slots: 1, descricao: "Traça símbolos que apagam ao amanhecer." },
  { nome: "Incenso (5 varetas)", categoria: "material_ocultista", custoLT: 10, slots: 1, descricao: "Purifica ambientes e acalma espíritos.", usos: 5, usosMax: 5 },
  { nome: "Velas rituais (caixa)", categoria: "material_ocultista", custoLT: 12, slots: 1, descricao: "Cera pura para círculos e vigílias.", usos: 10, usosMax: 10 },
  { nome: "Ervas secas (sortido)", categoria: "material_ocultista", custoLT: 15, slots: 1, descricao: "Arruda, alecrim, sálvia e outras essências." },
  { nome: "Sal consagrado", categoria: "material_ocultista", custoLT: 18, slots: 1, descricao: "Barreiras, purificação e proteção." },
  { nome: "Tinta e pena", categoria: "material_ocultista", custoLT: 20, slots: 1, descricao: "Para inscrever talismãs e encantos." },
  { nome: "Sangue de cordeiro (frasco)", categoria: "material_ocultista", custoLT: 30, slots: 1, descricao: "Componente raro de rituais.", usos: 1, usosMax: 1 },
  { nome: "Cristal bruto", categoria: "material_ocultista", custoLT: 60, slots: 1, descricao: "Amplifica e estabiliza manifestações." },

  // ── Alquimia (poções/essências/frutos prontos) ──────────────────────
  { nome: "Antídoto alquímico", categoria: "alquimia", custoLT: 40, slots: 1, descricao: "Neutraliza venenos; remove Envenenado, vantagem contra veneno 24h.", usos: 1, usosMax: 1 },
  { nome: "Elixir restaurador", categoria: "alquimia", custoLT: 60, slots: 1, descricao: "Recupera 1d6 Vitalidade e remove 1 nível de Cansaço.", usos: 1, usosMax: 1 },
  { nome: "Essência de Seiva", categoria: "alquimia", custoLT: 120, slots: 1, descricao: "Recupera 2 Seiva; +1 em rituais na cena.", usos: 1, usosMax: 1 },
  { nome: "Frasco incendiário", categoria: "alquimia", custoLT: 35, slots: 1, descricao: "Arremesso: 2d6 fogo área 2m; Acrobacia CD 12 metade.", usos: 1, usosMax: 1 },
  { nome: "Fumaça obscurecedora", categoria: "alquimia", custoLT: 25, slots: 1, descricao: "Nuvem 4m por 1 rodada; Desvantagem Percepção/ataque à dist.", usos: 1, usosMax: 1 },
  { nome: "Tônico de resistência", categoria: "alquimia", custoLT: 50, slots: 1, descricao: "+1 em Corpo/Vontade 1h; reduz dano frio/calor/veneno em 1.", usos: 1, usosMax: 1 },

  // ── Sucata (materiais brutos) ───────────────────────────────────────
  { nome: "Madeira", categoria: "sucata", custoLT: 2, slots: 1, descricao: "Troncos, galhos, tábuas; base de estruturas." },
  { nome: "Pedra", categoria: "sucata", custoLT: 2, slots: 1, descricao: "Rocha, cascalho, seixos; peso e dureza." },
  { nome: "Pano", categoria: "sucata", custoLT: 3, slots: 1, descricao: "Tecidos, lonas, fibras; flexível e leve." },
  { nome: "Fios e cabos", categoria: "sucata", custoLT: 5, slots: 1, descricao: "Cordas, arames, cabos de aço; tração." },
  { nome: "Metal comum", categoria: "sucata", custoLT: 10, slots: 1, descricao: "Ferro, aço doce, latão; estrutura resistente." },
  { nome: "Couro", categoria: "sucata", custoLT: 15, slots: 1, descricao: "Pele curtida; proteção e alças." },
  { nome: "Borracha", categoria: "sucata", custoLT: 12, slots: 1, descricao: "Látex, pneus velhos, vedação; elasticidade." },
  { nome: "Plástico", categoria: "sucata", custoLT: 8, slots: 1, descricao: "Polímeros, garrafas, embalagens; leve." },
  { nome: "Metal refinado", categoria: "sucata", custoLT: 40, slots: 1, descricao: "Aço de alta liga, titânio; superior." },
  { nome: "Vidro", categoria: "sucata", custoLT: 20, slots: 1, descricao: "Vidro plano, frascos, lentes; óptica." },
  { nome: "Componentes eletrônicos", categoria: "sucata", custoLT: 80, slots: 1, descricao: "Circuitos, chips, sensores; tech avançada." },
  { nome: "Cristais de energia", categoria: "sucata", custoLT: 200, slots: 1, descricao: "Armazenam Seiva; raríssimos." },

  // ── Itens pessoais ──────────────────────────────────────────────────
  { nome: "Diário", categoria: "pessoal", custoLT: 10, slots: 1, descricao: "Registros, anotações, pensamentos." },
  { nome: "Amuleto pessoal", categoria: "pessoal", custoLT: 20, slots: 1, descricao: "Objeto de valor sentimental/espiritual." },
  { nome: "Instrumento musical", categoria: "pessoal", custoLT: 30, slots: 2, descricao: "Violão, flauta, tambor; para rituais e lazer." },
  { nome: "Livro de receitas", categoria: "pessoal", custoLT: 25, slots: 1, descricao: "Anotações de alquimia, culinária, remédios." },
  { nome: "Caderno de campo", categoria: "pessoal", custoLT: 15, slots: 1, descricao: "Observações de flora, fauna, sinais da mata." },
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
  "municao",
  "protecao",
  "ferramenta",
  "exploracao",
  "sobrevivencia",
  "material_ocultista",
  "alquimia",
  "sucata",
  "pessoal",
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

/** Calcula o bônus de defesa ativo das proteções equipadas (apenas o maior). */
export function bonusDefesaAtivo(inventario: Equipamento[]): number {
  const protecoesEquipadas = inventario.filter(
    (e) => e.equipado && e.categoria === "protecao" && (e.bonusDefesa ?? 0) > 0,
  );
  if (protecoesEquipadas.length === 0) return 0;
  return Math.max(...protecoesEquipadas.map((e) => e.bonusDefesa ?? 0));
}

// ── Compra ────────────────────────────────────────────────────────────

export type ResultadoCompra =
  | { ok: true; saldoLT: number; inventario: Equipamento[] }
  | { ok: false; motivo: string };

/** Alias legado. */
export type ResultadoCompraUM = ResultadoCompra;

/** Dados mínimos para comprar/adicionar um item ao inventário. */
export type DadosItem = {
  nome: string;
  categoria: CategoriaEquipamento;
  custoLT: number;
  slots: number;
  descricao?: string;
  bonusDefesa?: number;
  qualidade?: "improvisado" | "reforcado" | "superior";
  usos?: number;
  usosMax?: number;
};

/** Alias legado. */
export type DadosItemUM = DadosItem;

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
  saldoLT: number,
  inventario: Equipamento[],
  item: DadosItem,
): ResultadoCompra {
  const custo = Math.max(0, Math.round(item.custoLT));
  if (saldoLT < custo) {
    return {
      ok: false,
      motivo: `Saldo insuficiente: ${item.nome} custa ${custo} LT e você tem ${saldoLT} LT.`,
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
          custoLT: custo,
          descricao: item.descricao,
          bonusDefesa: item.bonusDefesa,
          qualidade: item.qualidade,
          usos: item.usos,
          usosMax: item.usosMax,
          equipado: false,
        },
      ];

  return { ok: true, saldoLT: saldoLT - custo, inventario: novoInventario };
}

/** Alias legado. */
export const comprarItemUM = comprarItem;

// ── Inventário (adição manual e normalização) ────────────────────────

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
      custoLT: Math.max(0, Math.round(item.custoLT)),
      descricao: item.descricao?.trim() || undefined,
      bonusDefesa: item.bonusDefesa,
      qualidade: item.qualidade,
      usos: item.usos,
      usosMax: item.usosMax,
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
    custoLT: e.custoLT ?? e.custoUM ?? undefined,
    descricao: e.descricao ?? undefined,
    bonusDefesa: e.bonusDefesa,
    qualidade: e.qualidade,
    usos: e.usos,
    usosMax: e.usosMax,
    equipado: Boolean(e.equipado),
  }));
}

/** Regras de referência para UI/tooltip. */
export const REGRA_CARGA = `Capacidade: ${CAPACIDADE_SLOTS} slots. Acima disso: SOBRECARREGADO (−2 em testes físicos/mobilidade).`;
export const REGRA_DEFESA = "Bônus de defesa de proteções NÃO se somam: apenas o maior bônus de armadura/escudo equipado aplica.";
export const REGRA_COMPRA = `Saldo inicial: ${SALDO_INICIAL_LT} LT. Compras atômicas: só se saldo ≥ custo. Itens iguais (nome+categoria) agrupam.`;
export const REGRA_EQUIPAMENTOS_GERAL = `${REGRA_CARGA} ${REGRA_DEFESA} ${REGRA_COMPRA}`;