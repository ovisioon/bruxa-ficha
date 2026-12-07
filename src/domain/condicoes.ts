/**
 * Condições: aflições que marcam o personagem durante cenas e combates.
 *
 * Regras isoladas aqui (domínio puro, sem React/Firebase):
 * - Catálogo FIXO com 10 condições oficiais divididas em dois grupos:
 *   • Físicas: Caído, Ferido, Preso, Sangrando, Envenenado, Atordoado.
 *   • Mentais e Sobrenaturais: Amedrontado, Enfeitiçado, Perturbado, Possuído.
 * - Cada condição é um estado na ficha: { ativa, duracao } — a ficha guarda
 *   as 10 entradas sempre, ligadas ou desligadas (como as perícias).
 * - Regra geral do sistema: penalidades IDÊNTICAS não se acumulam; condições
 *   DISTINTAS coexistem e cada uma aplica seus efeitos em paralelo.
 */

// ── Grupos ─────────────────────────────────────────────────────────────

/** Grupo sistêmico de uma condição. */
export type GrupoCondicao = "fisica" | "mental";

export const ROTULO_GRUPO_CONDICAO: Record<GrupoCondicao, string> = {
  fisica: "Físicas",
  mental: "Mentais e Sobrenaturais",
};

// ── Catálogo fixo ──────────────────────────────────────────────────────

export const CONDICOES_FISICAS_IDS = [
  "caido",
  "ferido",
  "preso",
  "sangrando",
  "envenenado",
  "atordoado",
] as const;

export const CONDICOES_MENTAIS_IDS = [
  "amedrontado",
  "enfeiticado",
  "perturbado",
  "possuido",
] as const;

export type CondicaoFisicaId = (typeof CONDICOES_FISICAS_IDS)[number];
export type CondicaoMentalId = (typeof CONDICOES_MENTAIS_IDS)[number];
export type CondicaoId = CondicaoFisicaId | CondicaoMentalId;

/** Definição estática de uma condição (texto de referência, nunca persistido). */
export type DefinicaoCondicao = {
  id: CondicaoId;
  nome: string;
  grupo: GrupoCondicao;
  /** Efeitos mecânicos (consulta rápida em combate/cenas). */
  efeitos: string;
  /** Como encerrar: teste, recurso ou circunstância necessária. */
  encerramento: string;
};

export const CATALOGO_CONDICOES: readonly DefinicaoCondicao[] = [
  // — Físicas —
  {
    id: "caido",
    nome: "Caído",
    grupo: "fisica",
    efeitos:
      "No chão: −2 em testes físicos de movimento e esquiva; deslocamento reduzido à metade.",
    encerramento:
      "Gaste sua ação para levantar-se, ou seja ajudado por um aliado.",
  },
  {
    id: "ferido",
    nome: "Ferido",
    grupo: "fisica",
    efeitos:
      "Ferida aberta: −1 em testes físicos até receber tratamento. Penalidades de Ferido não se acumulam entre si.",
    encerramento:
      "Atendimento com bandagens (teste de Saber ou Instinto) ou descanso longo completo.",
  },
  {
    id: "preso",
    nome: "Preso",
    grupo: "fisica",
    efeitos:
      "Imobilizado (cordas, garras, redes): deslocamento 0 e −2 em testes que exijam movimento livre, incluindo esquiva.",
    encerramento:
      "Teste de Corpo para romper as amarras, ou ser solto por um aliado ou acontecimento externo.",
  },
  {
    id: "sangrando",
    nome: "Sangrando",
    grupo: "fisica",
    efeitos:
      "Perde 1 ponto de Vitalidade atual por rodada (ou intervalo definido pelo Mestre) até estancar a hemorragia.",
    encerramento:
      "Estancar a ferida: bandagens, atendimento (teste de Instinto) ou magia de cura.",
  },
  {
    id: "envenenado",
    nome: "Envenenado",
    grupo: "fisica",
    efeitos:
      "−2 em testes físicos e de concentração; sofre o efeito contínuo do veneno (dano ou sintoma definido pela fonte).",
    encerramento:
      "Antídoto, teste resistido de Corpo por intervalo, ou descanso longo com cuidados.",
  },
  {
    id: "atordoado",
    nome: "Atordoado",
    grupo: "fisica",
    efeitos:
      "Sentidos em pane: perde sua ação no turno e sofre −2 em testes de reação até se recompôr.",
    encerramento:
      "Fim da rodada, ou teste de Corpo/Vontade conforme a fonte do atordoamento.",
  },
  // — Mentais e Sobrenaturais —
  {
    id: "amedrontado",
    nome: "Amedrontado",
    grupo: "mental",
    efeitos:
      "−2 em testes enquanto a fonte do medo estiver à vista; não se aproxima voluntariamente dela, a critério do Mestre.",
    encerramento:
      "Afastar-se da fonte, superar um teste de Vontade, ou o fim da cena.",
  },
  {
    id: "enfeiticado",
    nome: "Enfeitiçado",
    grupo: "mental",
    efeitos:
      "Encantado pelo feitiçador: não o ataca e sente-se inclinado a obedecer pedidos razoáveis — nunca contra a natureza mais profunda do personagem.",
    encerramento:
      "Dano causado pelo próprio feitiçador, teste de Vontade provocado, ou o fim da magia.",
  },
  {
    id: "perturbado",
    nome: "Perturbado",
    grupo: "mental",
    efeitos:
      "Mente abalada (visões, vozes, memórias): −2 em testes de concentração e relacionados à Sanidade; o Mestre narra interferências.",
    encerramento:
      "Descanso longo, cena de conforto e vínculo (teste de Vontade), ou ritual de acalanto.",
  },
  {
    id: "possuido",
    nome: "Possuído",
    grupo: "mental",
    efeitos:
      "Uma entidade domina o corpo: o Mestre conduz as ações do personagem, que permanece consciente porém impotente.",
    encerramento:
      "Ritual de expulsão, teste de Vontade com ajuda externa, ou a entidade alcançar seu objetivo.",
  },
] as const;

/** Regra geral de acumulação — exibida no painel de consulta rápida. */
export const REGRA_GERAL_PENALIDADES =
  "Penalidades idênticas não se acumulam: sofrer duas condições com −2 mantém o total em −2. " +
  "Condições distintas coexistem, e cada uma aplica seus próprios efeitos em paralelo.";

/** Busca a definição de referência de uma condição. */
export function definicaoCondicao(id: CondicaoId): DefinicaoCondicao {
  const def = CATALOGO_CONDICOES.find((c) => c.id === id);
  // Todo id de CondicaoId existe no catálogo fixo — fallback defensivo.
  return def ?? CATALOGO_CONDICOES[0];
}

// ── Estado por condição (persistido na ficha) ──────────────────────────

/** Estado de uma condição na ficha: as 10 entradas existem sempre. */
export type EstadoCondicao = {
  id: CondicaoId;
  /** Ligada/desligada (toggle da ficha). */
  ativa: boolean;
  /** Duração anotada em texto livre: "3 rodadas", "1 cena", "até curar"… */
  duracao: string;
};

/** Lista canônica inicial: 10 condições, todas desligadas e sem duração. */
export function condicoesIniciais(): EstadoCondicao[] {
  return CATALOGO_CONDICOES.map((def) => ({
    id: def.id,
    ativa: false,
    duracao: "",
  }));
}

/**
 * Valida/normaliza a lista persistida (dado legado ou corrompido):
 * garante as 10 condições oficiais na ordem canônica do catálogo,
 * preserva o estado das entradas válidas e descarta ids desconhecidos.
 */
export function garantirCondicoes(valor: unknown): EstadoCondicao[] {
  const iniciais = condicoesIniciais();
  if (!Array.isArray(valor)) return iniciais;

  const porId = new Map<CondicaoId, EstadoCondicao>();
  for (const bruto of valor) {
    if (typeof bruto !== "object" || bruto === null) continue;
    const candidata = bruto as Partial<EstadoCondicao>;
    if (!CATALOGO_CONDICOES.some((def) => def.id === candidata.id)) continue;
    const id = candidata.id as CondicaoId;
    porId.set(id, {
      id,
      ativa: typeof candidata.ativa === "boolean" ? candidata.ativa : false,
      duracao: typeof candidata.duracao === "string" ? candidata.duracao : "",
    });
  }

  return iniciais.map((inicial) => porId.get(inicial.id) ?? inicial);
}

/** Liga/desliga uma condição (função pura — devolve nova lista). */
export function alternarCondicao(
  lista: EstadoCondicao[],
  id: CondicaoId,
  ativa: boolean,
): EstadoCondicao[] {
  return lista.map((c) => (c.id === id ? { ...c, ativa } : c));
}

/** Define a duração anotada de uma condição (função pura). */
export function definirDuracao(
  lista: EstadoCondicao[],
  id: CondicaoId,
  duracao: string,
): EstadoCondicao[] {
  return lista.map((c) => (c.id === id ? { ...c, duracao } : c));
}

/** Condições ligadas — alimenta o painel de consulta rápida. */
export function condicoesAtivas(lista: EstadoCondicao[]): EstadoCondicao[] {
  return lista.filter((c) => c.ativa);
}

/** Par definição + estado de um grupo, na ordem canônica do catálogo. */
export function condicoesPorGrupo(
  lista: EstadoCondicao[],
  grupo: GrupoCondicao,
): Array<{ definicao: DefinicaoCondicao; estado: EstadoCondicao }> {
  return CATALOGO_CONDICOES.filter((def) => def.grupo === grupo).map(
    (definicao) => ({
      definicao,
      estado:
        lista.find((c) => c.id === definicao.id) ?? {
          id: definicao.id,
          ativa: false,
          duracao: "",
        },
    }),
  );
}
