/**
 * Investigação & Pontos Investigativos (PI) — Eclipse RPG.
 *
 * Regras isoladas aqui (domínio puro, sem React/Firebase):
 * - PI são pontos TEMPORÁRIOS de investigação, recomendados como pool COMPARTILHADO do grupo.
 * - Ganhos por pistas, conexões, revelações durante a investigação.
 * - Gastos em habilidades investigativas (não substituem pistas essenciais garantidas nem testes arriscados).
 * - Resetam quando a investigação termina (fim do caso/arco).
 */

// ── Habilidades investigativas ───────────────────────────────────────────

export const HABILIDADES_INVESTIGATIVAS = [
  "conexao-evidencias",
  "detalhe-esquecido",
  "hipotese-fundamentada",
  "leitura-vestigios",
  "memoria-investigativa",
] as const;

export type HabilidadeInvestigativaId = (typeof HABILIDADES_INVESTIGATIVAS)[number];

export const ROTULO_HABILIDADE_INVESTIGATIVA: Record<HabilidadeInvestigativaId, string> = {
  "conexao-evidencias": "Conexão de Evidências",
  "detalhe-esquecido": "Detalhe Esquecido",
  "hipotese-fundamentada": "Hipótese Fundamentada",
  "leitura-vestigios": "Leitura de Vestígios",
  "memoria-investigativa": "Memória Investigativa",
};

export const DESCRICAO_HABILIDADE_INVESTIGATIVA: Record<HabilidadeInvestigativaId, string> = {
  "conexao-evidencias":
    "Gaste 1 PI para ligar duas pistas aparentemente desconexas e revelar uma nova conexão narrativa. O Mestre descreve como as evidências se relacionam.",
  "detalhe-esquecido":
    "Gaste 1 PI para recuperar um detalhe crucial que o grupo notou mas não registrou, ou que um NPC mencionou de passagem. O Mestre fornece a informação.",
  "hipotese-fundamentada":
    "Gaste 1 PI para formular uma teoria sobre o mistério; o Mestre confirma se está no caminho certo, dá uma dica direcional, ou revela se a hipótese é falsa.",
  "leitura-vestigios":
    "Gaste 1 PI para examinar uma cena e extrair 1 pista adicional que não seria encontrada com um teste normal. Funciona mesmo se o teste falhar.",
  "memoria-investigativa":
    "Gaste 1 PI para 'lembrar' de ter visto algo relevante antes na investigação — o Mestre insere retroativamente uma pista ou conexão na cena passada.",
};

/** Custo padrão em PI para cada habilidade investigativa. */
export const CUSTO_PI_HABILIDADE: Record<HabilidadeInvestigativaId, number> = {
  "conexao-evidencias": 1,
  "detalhe-esquecido": 1,
  "hipotese-fundamentada": 1,
  "leitura-vestigios": 1,
  "memoria-investigativa": 1,
};

// ── Estado de PI (persistido — pool compartilhado do grupo) ───────────────

/** Estado dos Pontos Investigativos do grupo/investigação atual. */
export type EstadoPI = {
  /** Pool atual de PI disponíveis (compartilhado pelo grupo). */
  pool: number;
  /** PI máximos recomendados para a investigação atual (referência do Mestre). */
  maximoRecomendado: number;
  /** Habilidades já usadas nesta investigação (para evitar spam, se o Mestre quiser). */
  habilidadesUsadas: HabilidadeInvestigativaId[];
};

/** Estado inicial de PI (pool vazio, sem investigação ativa). */
export function piInicial(): EstadoPI {
  return {
    pool: 0,
    maximoRecomendado: 0,
    habilidadesUsadas: [],
  };
}

/** Valida/normaliza o estado de PI (dado legado/inválido → estado inicial). */
export function garantirPI(valor: unknown): EstadoPI {
  const base = piInicial();
  if (!valor || typeof valor !== "object") return base;
  const v = valor as Partial<EstadoPI>;
  return {
    pool: typeof v.pool === "number" && Number.isFinite(v.pool) ? Math.max(0, Math.floor(v.pool)) : 0,
    maximoRecomendado:
      typeof v.maximoRecomendado === "number" && Number.isFinite(v.maximoRecomendado)
        ? Math.max(0, Math.floor(v.maximoRecomendado))
        : 0,
    habilidadesUsadas: Array.isArray(v.habilidadesUsadas)
      ? v.habilidadesUsadas.filter((h): h is HabilidadeInvestigativaId =>
          HABILIDADES_INVESTIGATIVAS.includes(h as HabilidadeInvestigativaId),
        )
      : [],
  };
}

// ── Funções de domínio para PI ───────────────────────────────────────────

/** Ganha PI (adiciona ao pool compartilhado, respeita máximo recomendado como soft cap). */
export function ganharPI(estado: EstadoPI, quantidade: number): EstadoPI {
  const qtd = Math.max(0, Math.floor(quantidade));
  const novoPool = estado.pool + qtd;
  return { ...estado, pool: novoPool };
}

/** Gasta PI (falha se pool insuficiente). */
export function gastarPI(
  estado: EstadoPI,
  habilidade: HabilidadeInvestigativaId,
): { sucesso: boolean; estado: EstadoPI; aviso?: string } {
  const custo = CUSTO_PI_HABILIDADE[habilidade];
  if (estado.pool < custo) {
    return {
      sucesso: false,
      estado,
      aviso: `PI insuficientes: precisa de ${custo}, o pool tem ${estado.pool}.`,
    };
  }
  return {
    sucesso: true,
    estado: {
      ...estado,
      pool: estado.pool - custo,
      habilidadesUsadas: [...estado.habilidadesUsadas, habilidade],
    },
  };
}

/** Inicia uma nova investigação (reseta pool e define máximo recomendado pelo Mestre). */
export function iniciarInvestigacao(
  estado: EstadoPI,
  maximoRecomendado: number,
): EstadoPI {
  return {
    pool: 0,
    maximoRecomendado: Math.max(0, Math.floor(maximoRecomendado)),
    habilidadesUsadas: [],
  };
}

/** Encerra a investigação atual (reseta tudo). */
export function encerrarInvestigacao(estado: EstadoPI): EstadoPI {
  return piInicial();
}

/** Ajusta o máximo recomendado (somente referência visual). */
export function ajustarMaximoPI(estado: EstadoPI, maximoRecomendado: number): EstadoPI {
  return { ...estado, maximoRecomendado: Math.max(0, Math.floor(maximoRecomendado)) };
}

/** Regra geral de PI — exibida na UI. */
export const REGRA_GERAL_PI =
  "Pontos Investigativos (PI) são um pool TEMPORÁRIO e COMPARTILHADO pelo grupo. " +
  "Ganha-se PI ao descobrir pistas, fazer conexões ou obter revelações durante a investigação. " +
  "Gasta-se PI em habilidades investigativas (1 PI cada). " +
  "PI NÃO substituem pistas essenciais garantidas nem testes arriscados — são ferramentas narrativas extras. " +
  "O pool reseta quando a investigação termina (fim do caso/arco).";