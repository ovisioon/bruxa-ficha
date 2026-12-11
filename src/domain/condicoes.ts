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
 * - Condições não desaparecem automaticamente ao fim do combate — exigem encerramento ativo.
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
      "No chão: ataques corpo a corpo contra você ganham +2; seu deslocamento é 0 (gasta 1 ação para levantar). Você pode rastejar (deslocamento reduzido à metade) sem se levantar.",
    encerramento:
      "Gaste 1 ação para levantar-se, ou seja ajudado por um aliado (ação dele).",
  },
  {
    id: "ferido",
    nome: "Ferido",
    grupo: "fisica",
    efeitos:
      "Ferida aberta: −2 em testes de Corpo; recuperação natural de Vitalidade não ocorre durante combate.",
    encerramento:
      "Atendimento com bandagens (teste de Medicina CD 12) ou descanso longo completo.",
  },
  {
    id: "preso",
    nome: "Preso",
    grupo: "fisica",
    efeitos:
      "Imobilizado (cordas, garras, redes): deslocamento 0; −2 em testes que exijam movimento livre, incluindo esquiva e Atletismo; não pode se mover voluntariamente.",
    encerramento:
      "Teste de Corpo + Atletismo CD 12 para romper as amarras (ação), ou ser solto por um aliado/acontecimento externo.",
  },
  {
    id: "sangrando",
    nome: "Sangrando",
    grupo: "fisica",
    efeitos:
      "No início de cada turno seu, perde 1 de Vitalidade atual até estancar a hemorragia. Se chegar a 0 de Vitalidade, entra em morrendo.",
    encerramento:
      "Estancar a ferida: teste de Medicina CD 12 (ação), bandagens, ou magia de cura que restaure Vitalidade.",
  },
  {
    id: "envenenado",
    nome: "Envenenado",
    grupo: "fisica",
    efeitos:
      "−2 em testes de Corpo e Instinto; no início de cada turno, sofre 1 de dano de Vitalidade (ou efeito do veneno) até curar-se.",
    encerramento:
      "Antídoto específico, teste resistido de Corpo CD 14 a cada intervalo (definido pelo veneno), ou descanso longo com cuidados médicos (Medicina CD 14).",
  },
  {
    id: "atordoado",
    nome: "Atordoado",
    grupo: "fisica",
    efeitos:
      "Perde sua reação até o fim do turno; no seu próximo turno, sofre −2 no primeiro teste que fizer (apenas um). Não impede ação normal.",
    encerramento:
      "Fim do seu próximo turno, ou teste de Corpo/Vontade CD 12 conforme a fonte do atordoamento.",
  },
  // — Mentais e Sobrenaturais —
  {
    id: "amedrontado",
    nome: "Amedrontado",
    grupo: "mental",
    efeitos:
      "−2 em todos os testes enquanto a fonte do medo estiver à vista/perceptível; não pode se aproximar voluntariamente da fonte (pode fugir ou agir à distância).",
    encerramento:
      "Afastar-se da fonte (fora de percepção), superar teste de Vontade CD 13 (ação), ou fim da cena.",
  },
  {
    id: "enfeiticado",
    nome: "Enfeitiçado",
    grupo: "mental",
    efeitos:
      "Encantado pelo feitiçador: não o ataca voluntariamente; sente-se inclinado a atender pedidos razoáveis — nunca contra a natureza mais profunda do personagem (Mestre decide).",
    encerramento:
      "Dano causado pelo próprio feitiçador, teste de Vontade CD 14 provocado pelo feitiçador/aliados, ou fim da magia/efeito.",
  },
  {
    id: "perturbado",
    nome: "Perturbado",
    grupo: "mental",
    efeitos:
      "Mente abalada (visões, vozes, memórias): −2 em testes de Saber e Instinto; o Mestre narra interferências narrativas (alucinações, flashbacks).",
    encerramento:
      "Recuperar 1 ponto de Sanidade (qualquer fonte), cena de conforto e vínculo com teste de Vontade CD 12, ou ritual de acalanto/terapia.",
  },
  {
    id: "possuido",
    nome: "Possuído",
    grupo: "mental",
    efeitos:
      "Uma entidade domina o corpo: o Mestre conduz as ações do personagem, que permanece consciente porém impotente. O personagem pode resistir internamente.",
    encerramento:
      "Ritual de expulsão, teste resistido de Vontade + Enraizamento CD 15 (ação, com ajuda externa opcional +2), ou a entidade alcançar seu objetivo.",
  },
] as const;

/** Regra geral de acumulação — exibida no painel de consulta rápida. */
export const REGRA_GERAL_PENALIDADES =
  "Penalidades idênticas não se acumulam: sofrer duas condições com −2 mantém o total em −2. " +
  "Condições distintas coexistem, e cada uma aplica seus próprios efeitos em paralelo. " +
  "Condições não terminam automaticamente ao fim do combate — exigem encerramento ativo.";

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
