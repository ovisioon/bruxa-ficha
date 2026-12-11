/**
 * Sobrevivência: Cansaço individual (desgaste), reserva compartilhada de
 * provisões do grupo, testes de viagem/navegação e Sinais da Mata.
 *
 * Regras isoladas aqui (domínio puro, sem React/Firebase):
 * - Cansaço é um medidor individual restrito ao intervalo inteiro [0, 3].
 *   Cada nível tem uma regra ativa clara; o nível 3 (Debilitado) drena
 *   1 ponto da Vitalidade ATUAL na transição para ele — com piso em 0 —
 *   e nunca reaplica a perda enquanto o personagem já estiver em 3.
 * - Provisões são uma reserva COMPARTILHADA pelo grupo, com três estados
 *   (Abundantes, Baixas, Esgotadas) e regras de consumo em viagem/
 *   acampamento; Esgotadas gera risco de desgaste (subir Cansaço).
 * - Viagem/Navegação: testes 3d6 + Instinto + Sobrevivência quando há
 *   incerteza, perigo ou decisão relevante; Sucesso, Complicação/Falha,
 *   Escolha Difícil em situações perigosas.
 * - Sinais da Mata: sinais ambientais/sobrenaturais (fauna silenciosa,
 *   fungos luminosos, raízes anormais, vento subterrâneo, vegetação alterada)
 *   servindo como Alerta, Atmosfera, Orientação ou Presságio.
 */

// ── Cansaço (desgaste individual) ─────────────────────────────────────

/** Nível máximo do medidor de Cansaço. */
export const NIVEL_CANSSACO_MAXIMO = 3;

/** Níveis do medidor, do descanso ao colapso. */
export const NIVEIS_CANSSACO = [0, 1, 2, 3] as const;

export type NivelCansaco = (typeof NIVEIS_CANSSACO)[number];

export const ROTULO_NIVEL_CANSSACO: Record<NivelCansaco, string> = {
  0: "Descansado",
  1: "Fadigado",
  2: "Exausto",
  3: "Debilitado",
};

/** Regra ativa em cada nível — exibida na ficha. */
export const REGRA_NIVEL_CANSSACO: Record<NivelCansaco, string> = {
  0: "Sem penalidades. O personagem está descansado e alimentado.",
  1: "Sinais narrativos de fadiga, fome, frio ou sede — olheiras fundas, humor irritadiço, passos arrastados. Nenhum efeito mecânico.",
  2: "−2 em testes físicos ou de concentração relacionados à causa do desgaste (fadiga, fome, frio ou sede), a critério do Mestre.",
  3: "Debilitado: mal consegue agir e se deslocar. Ao ENTRAR neste nível vindo de um nível inferior, perde 1 ponto de Vitalidade atual (mínimo 0). A perda não se reaplica enquanto já estiver em 3.",
};

/** Penalidade a testes no nível 2 (referência para a UI). */
export const PENALIDADE_NIVEL_2 = 2;

/** Restringe qualquer valor ao intervalo inteiro [0, 3]. */
export function limitarCansaco(valor: number): NivelCansaco {
  const inteiro = Math.round(Number(valor));
  if (!Number.isFinite(inteiro)) return 0;
  return Math.min(NIVEL_CANSSACO_MAXIMO, Math.max(0, inteiro)) as NivelCansaco;
}

/** Resultado de uma mudança de Cansaço (nível + efeito na Vitalidade). */
export type ResultadoCansaco = {
  cansaco: NivelCansaco;
  /** Vitalidade atual resultante (drenada em 1 se ENTROU no nível 3). */
  vitalidade: number;
  /** true quando a transição para o nível 3 disparou a regra de drenagem. */
  drenouVitalidade: boolean;
};

/**
 * Muda o Cansaço em `delta` níveis, restrito ao intervalo [0, 3].
 *
 * Regra de drenagem: SOMENTE na transição para o nível 3 vindo de um nível
 * inferior — subtrai 1 da Vitalidade atual, com piso em 0. Enquanto o
 * personagem JÁ está em 3, nenhuma mudança de outros campos (ou tentativa
 * de subir além de 3) reaplica a perda. Descer de nível nunca recupera a
 * Vitalidade perdida.
 *
 * Função pura: recebe os valores atuais, devolve os novos — a UI decide
 * como aplicá-los ao estado da ficha.
 */
export function mudarCansaco(
  cansacoAtual: number,
  vitalidadeAtual: number,
  delta: number,
): ResultadoCansaco {
  const atual = limitarCansaco(cansacoAtual);
  const novo = limitarCansaco(atual + delta);
  const entrouEmDebilitado =
    novo === NIVEL_CANSSACO_MAXIMO && atual < NIVEL_CANSSACO_MAXIMO;

  if (!entrouEmDebilitado) {
    return { cansaco: novo, vitalidade: vitalidadeAtual, drenouVitalidade: false };
  }

  const vitalidadeBase = Math.max(0, Math.round(Number(vitalidadeAtual) || 0));
  return {
    cansaco: novo,
    vitalidade: Math.max(0, vitalidadeBase - 1),
    drenouVitalidade: true,
  };
}

// ── Provisões (reserva compartilhada do grupo) ────────────────────────

/** Estados possíveis da reserva compartilhada de provisões. */
export const ESTADOS_PROVISOES = ["abundantes", "baixas", "esgotadas"] as const;

export type EstadoProvisoes = (typeof ESTADOS_PROVISOES)[number];

export const ROTULO_PROVISOES: Record<EstadoProvisoes, string> = {
  abundantes: "Abundantes",
  baixas: "Baixas",
  esgotadas: "Esgotadas",
};

/** Regras de consumo em viagem/acampamento para cada estado da reserva. */
export const REGRA_PROVISOES: Record<EstadoProvisoes, string> = {
  abundantes:
    "O grupo come e bebe normalmente a cada dia de viagem e refeição no acampamento. Nenhum risco de desgaste por provisões.",
  baixas:
    "Racionamento: ao fim de cada dia de viagem (ou noite de acampamento sem refeição completa), cada personagem deve passar em um teste de Instinto ou Saber — a critério do Mestre — ou subir 1 nível de Cansaço.",
  esgotadas:
    "Sem comida ou água: ao fim de cada dia de viagem, TODOS os personagens sobem automaticamente 1 nível de Cansaço (fadiga/fome/sede). Só melhora após reabastecer e descansar.",
};

/** Estado padrão da reserva em fichas novas. */
export const PROVISOES_INICIAIS: EstadoProvisoes = "abundantes";

/** Valida/normaliza o estado da reserva (dado legado/inválido → "abundantes"). */
export function garantirProvisoes(valor: unknown): EstadoProvisoes {
  return (ESTADOS_PROVISOES as readonly unknown[]).includes(valor)
    ? (valor as EstadoProvisoes)
    : PROVISOES_INICIAIS;
}

/** true quando a reserva está Esgotada — risco ativo de desgaste. */
export function provisoesEmRisco(provisoes: EstadoProvisoes): boolean {
  return provisoes === "esgotadas";
}

// ── Testes de Viagem/Navegação ──────────────────────────────────────────

/** Resultado de um teste de viagem/navegação (3d6 + Instinto + Sobrevivência). */
export type ResultadoViagem = {
  /** Soma dos 3d6 (3–18). */
  somaDados: number;
  /** Bônus total: Instinto + Sobrevivência. */
  bonus: number;
  /** Total final (somaDados + bonus). */
  total: number;
  /** Classificação do resultado. */
  resultado: "sucesso" | "complicacao" | "falha" | "escolha-dificil";
  /** Descrição narrativa do que acontece. */
  descricao: string;
};

/** CD base para testes de viagem/navegação. */
export const CD_VIAGEM_BASE = 12;

/** CD para escolha difícil (situação de perigo extremo). */
export const CD_ESCOLHA_DIFICIL = 16;

/**
 * Realiza um teste de viagem/navegação: 3d6 + Instinto + Sobrevivência.
 *
 * Regras do manual Eclipse RPG:
 * - Sucesso (total >= CD base): o grupo avança, encontra o caminho ou evita o perigo.
 * - Complicação (total entre CD base - 3 e CD base - 1): avança, mas com custo (tempo, recursos, desgaste, encontro).
 * - Falha (total < CD base - 3): não avança, perde tempo, sofre desgaste ou encontro hostil.
 * - Escolha Difícil (total >= CD_ESCOLHA_DIFICIL em situação de perigo extremo): o Mestre oferece duas opções ruins; o grupo escolhe uma.
 *
 * @param instinto Valor do atributo Instinto do personagem (0–5).
 * @param sobrevivencia Bônus da perícia Sobrevivência do personagem (pode ser negativo).
 * @param cd Dificuldade base (padrão 12; aumente para situações mais perigosas).
 * @param perigoExtremo Se true, ativa a regra de Escolha Difícil (CD 16).
 * @returns Resultado completo com dados, total e classificação.
 */
export function testarViagem(
  instinto: number,
  sobrevivencia: number,
  cd: number = CD_VIAGEM_BASE,
  perigoExtremo: boolean = false,
): ResultadoViagem {
  // Rola 3d6
  const d1 = Math.floor(Math.random() * 6) + 1;
  const d2 = Math.floor(Math.random() * 6) + 1;
  const d3 = Math.floor(Math.random() * 6) + 1;
  const somaDados = d1 + d2 + d3;

  const bonus = Math.round(Number(instinto) || 0) + Math.round(Number(sobrevivencia) || 0);
  const total = somaDados + bonus;

  let resultado: ResultadoViagem["resultado"];
  let descricao: string;

  if (perigoExtremo && total >= CD_ESCOLHA_DIFICIL) {
    resultado = "escolha-dificil";
    descricao =
      "ESCOLHA DIFÍCIL: Situação de perigo extremo. O Mestre apresenta duas opções ruins; o grupo deve escolher uma. Ex.: abandonar equipamento para fugir mais rápido, ou arriscar confronto para proteger feridos.";
  } else if (total >= cd) {
    resultado = "sucesso";
    descricao =
      "SUCESSO: O grupo avança, encontra o caminho ou evita o perigo sem custos adicionais.";
  } else if (total >= cd - 3) {
    resultado = "complicacao";
    descricao =
      "COMPLICAÇÃO: O grupo avança, mas há um custo — tempo extra, gasto de provisões, +1 Cansaço a alguém, ou encontro inesperado. O Mestre define o custo.";
  } else {
    resultado = "falha";
    descricao =
      "FALHA: O grupo não avança ou se perde. Perde tempo valioso, gasta provisões, alguém sobe 1 nível de Cansaço, ou surge um encontro hostil. O Mestre define a consequência.";
  }

  return { somaDados, bonus, total, resultado, descricao };
}

/** Rótulos para exibição dos resultados de viagem. */
export const ROTULO_RESULTADO_VIAGEM: Record<ResultadoViagem["resultado"], string> = {
  sucesso: "Sucesso",
  complicacao: "Complicação",
  falha: "Falha",
  "escolha-dificil": "Escolha Difícil",
};

// ── Sinais da Mata ──────────────────────────────────────────────────────

/** Tipos de Sinais da Mata (categorias funcionais). */
export const TIPOS_SINAL_MATA = ["alerta", "atmosfera", "orientacao", "pressagio"] as const;

export type TipoSinalMata = (typeof TIPOS_SINAL_MATA)[number];

export const ROTULO_TIPO_SINAL_MATA: Record<TipoSinalMata, string> = {
  alerta: "⚠ Alerta",
  atmosfera: "🌫 Atmosfera",
  orientacao: "🧭 Orientação",
  pressagio: "🔮 Presságio",
};

/** Exemplos canônicos de Sinais da Mata por tipo (para inspiração do Mestre). */
export const EXEMPLOS_SINAIS_MATA: Record<TipoSinalMata, string[]> = {
  alerta: [
    "Fauna silencia de repente — pássaros param de cantar, insetos cessam o zumbido.",
    "Cavalos e animais de carga recuam, orelhas achatadas, relincham de medo.",
    "Cheiro súbito de ozônio, enxofre ou sangue velho no ar parado.",
    "Sombras se alongam contra a direção da luz; algo grande passa entre as árvores.",
    "Marcas de garras frescas em troncos, ainda gotejando seiva.",
  ],
  atmosfera: [
    "Fungos bioluminescentes pulsam em tons de azul e roxo no chão da floresta.",
    "Névoa baixa que não se dissipa com o vento, fria ao toque, cheira a musgo antigo.",
    "Árvores com cascas que brilham fracamente, veias de luz sob a superfície.",
    "Canto de coruja que soa como voz humana sussurrando nomes.",
    "Temperatura cai abruptamente; hálito visível mesmo ao meio-dia.",
  ],
  orientacao: [
    "Raízes expostas formam setas naturais apontando na mesma direção.",
    "Musgo cresce só de um lado dos troncos — mas o lado 'errado' para o hemisfério.",
    "Vento subterrâneo assobia entre fendas no solo, sempre vindo da mesma direção.",
    "Cipós pendem todos inclinados para o mesmo ponto cardeal.",
    "Pedras cobertas de limo formam círculos concêntricos no chão — centro aponta o caminho.",
  ],
  pressagio: [
    "Árvore morta brota flores negras fora de estação; caem em cinza ao toque.",
    "Rio ou córrego corre na direção oposta à declividade natural por alguns metros.",
    "Reflexo na água mostra o céu noturno mesmo sob sol forte.",
    "Pássaros voam em espiral perfeita, silenciosos, formando um olho no céu.",
    "Vegetação ao redor de uma clareira murcha e recupera em ciclos de minutos.",
  ],
};

/** Um Sinal da Mata registrado durante a sessão. */
export type SinalMata = {
  /** Identificador único (timestamp + aleatório). */
  id: string;
  /** Tipo funcional do sinal. */
  tipo: TipoSinalMata;
  /** Descrição do que foi observado. */
  descricao: string;
  /** Local aproximado (ex.: "trilha norte", "clareira do carvalho"). */
  local?: string;
  /** Quando foi observado (ISO string). */
  observadoEm: string;
  /** Notas do Mestre/jogadores (interpretação, ações tomadas). */
  notas?: string;
};

/** Estado da lista de Sinais da Mata na ficha. */
export type EstadoSinaisMata = SinalMata[];

/** Estado inicial vazio para Sinais da Mata. */
export const SINAIS_MATA_INICIAIS: EstadoSinaisMata = [];

/** Cria um novo Sinal da Mata com ID único e timestamp. */
export function criarSinalMata(
  tipo: TipoSinalMata,
  descricao: string,
  local: string = "",
  notas: string = "",
): SinalMata {
  return {
    id: `sinal-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    tipo,
    descricao,
    local: local.trim() || undefined,
    observadoEm: new Date().toISOString(),
    notas: notas.trim() || undefined,
  };
}

/** Adiciona um sinal à lista (retorna nova lista). */
export function adicionarSinalMata(estado: EstadoSinaisMata, sinal: SinalMata): EstadoSinaisMata {
  return [...estado, sinal];
}

/** Remove um sinal pelo ID (retorna nova lista). */
export function removerSinalMata(estado: EstadoSinaisMata, id: string): EstadoSinaisMata {
  return estado.filter((s) => s.id !== id);
}

/** Limpa todos os sinais (nova investigação, nova região, etc.). */
export function limparSinaisMata(): EstadoSinaisMata {
  return [];
}

/** Agrupa sinais por tipo para exibição. */
export function sinaisMataPorTipo(estado: EstadoSinaisMata): Record<TipoSinalMata, SinalMata[]> {
  const agrupado: Record<TipoSinalMata, SinalMata[]> = {
    alerta: [],
    atmosfera: [],
    orientacao: [],
    pressagio: [],
  };
  for (const s of estado) {
    agrupado[s.tipo].push(s);
  }
  return agrupado;
}

/** Regra geral dos Sinais da Mata para exibição na UI. */
export const REGRA_GERAL_SINAIS_MATA =
  "Sinais da Mata são observações ambientais/sobrenaturais que o Mestre descreve ou os jogadores notam. " +
  "Não gastam ação nem rolagem — servem para Alerta (perigo iminente), Atmosfera (tom da cena), " +
  "Orientação (pista de navegação) ou Presságio (evento futuro). O Mestre decide o significado mecânico, se houver.";
