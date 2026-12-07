/**
 * Rituais & Magia: catálogo oficial das 8 tradições mágicas do sistema.
 *
 * Regras isoladas aqui (domínio puro, sem React/Firebase):
 * - 8 tradições fixas (4 Bruxarias + 4 Ciganas), cada uma com seus rituais.
 * - Rituais têm: nome, tradição, custo de Seiva, tempo de conjuração,
 *   alcance, duração, teste/dificuldade, e efeito narrativo/mecânico.
 * - Personagem pode conjurar qualquer ritual da sua tradição pagando o custo em Seiva.
 * - Gasto de Seiva: valida `seivaAtual >= custo`, deduz (piso 0), marca "usado na cena".
 * - "Usado na cena" é indicador alternável na ficha; reseta ao encerrar a cena.
 */

// ── Tradições (8 oficiais) ─────────────────────────────────────────────

export const TRADICOES = [
  "bruxaria-natural",
  "bruxaria-cosmica",
  "bruxaria-domestica",
  "bruxaria-elemental",
  "bruxaria-caos",
  "cigana-natural",
  "cigana-elemental",
  "cigana-caos",
] as const;

export type Tradicao = (typeof TRADICOES)[number];

export const ROTULO_TRADICAO: Record<Tradicao, string> = {
  "bruxaria-natural": "Bruxaria Natural",
  "bruxaria-cosmica": "Bruxaria Cósmica",
  "bruxaria-domestica": "Bruxaria Doméstica",
  "bruxaria-elemental": "Bruxaria Elemental",
  "bruxaria-caos": "Bruxaria do Caos",
  "cigana-natural": "Cigana Natural",
  "cigana-elemental": "Cigana Elemental",
  "cigana-caos": "Cigana do Caos",
};

/** Agrupamento amplo para filtros de UI. */
export type GrupoMagico = "bruxarias" | "ciganas";

export const GRUPO_DA_TRADICAO: Record<Tradicao, GrupoMagico> = {
  "bruxaria-natural": "bruxarias",
  "bruxaria-cosmica": "bruxarias",
  "bruxaria-domestica": "bruxarias",
  "bruxaria-elemental": "bruxarias",
  "bruxaria-caos": "bruxarias",
  "cigana-natural": "ciganas",
  "cigana-elemental": "ciganas",
  "cigana-caos": "ciganas",
};

export const TRADICOES_POR_GRUPO: Record<GrupoMagico, Tradicao[]> = {
  bruxarias: [
    "bruxaria-natural",
    "bruxaria-cosmica",
    "bruxaria-domestica",
    "bruxaria-elemental",
    "bruxaria-caos",
  ],
  ciganas: ["cigana-natural", "cigana-elemental", "cigana-caos"],
};

// ── Catálogo fixo de rituais ───────────────────────────────────────────

/** Definição estática de um ritual (texto de referência, nunca persistido). */
export type DefinicaoRitual = {
  id: string;
  nome: string;
  tradicao: Tradicao;
  nivel: 1 | 2 | 3 | 4 | 5;
  custoSeiva: number; // pontos de Seiva para conjurar
  /** Tempo em combate: "1 ação", "1 rodada", "1 minuto", etc. */
  tempoConjuracao: string;
  /** Alcance: "Pessoal", "Toque", "Curto (10m)", "Médio (50m)", "Longo (200m)". */
  alcance: string;
  /** Duração: "Instantâneo", "1 rodada", "1 cena", "Até dissipar", etc. */
  duracao: string;
  /** Teste exigido: "Instinto CD 12", "Saber CD 15", "Automático", etc. */
  teste: string;
  /** Efeito narrativo/mecânico resumido para consulta rápida. */
  efeito: string;
};

/** Catálogo completo — 30 rituais (distribuídos nas 8 tradições). */
export const CATALOGO_RITUAIS: readonly DefinicaoRitual[] = [
  // — Bruxaria Natural (5 rituais) —
  {
    id: "comunhao-natureza",
    nome: "Comunhão com a Natureza",
    tradicao: "bruxaria-natural",
    nivel: 1,
    custoSeiva: 1,
    tempoConjuracao: "1 minuto",
    alcance: "Pessoal",
    duracao: "1 cena",
    teste: "Instinto CD 10",
    efeito:
      "Sente a vida ao redor: detecta criaturas, plantas e fontes de água num raio de 100m. Vantagem em testes de rastreamento e sobrevivência na cena.",
  },
  {
    id: "fala-dos-animais",
    nome: "Fala dos Animais",
    tradicao: "bruxaria-natural",
    nivel: 2,
    custoSeiva: 2,
    tempoConjuracao: "1 ação",
    alcance: "Toque",
    duracao: "10 minutos",
    teste: "Instinto CD 12",
    efeito:
      "Compreende e fala com animais. Pode pedir favores simples (vigiar, buscar, avisar). Animais hostis testam Vontade para resistir.",
  },
  {
    id: "pele-de-casca",
    nome: "Pele de Casca",
    tradicao: "bruxaria-natural",
    nivel: 3,
    custoSeiva: 3,
    tempoConjuracao: "1 ação",
    alcance: "Pessoal",
    duracao: "1 cena",
    teste: "Corpo CD 14",
    efeito:
      "A pele endurece como casca de árvore: +2 em Vitalidade máxima e resistência a dano físico (não se acumula com armadura pesada).",
  },
  {
    id: "passo-da-erva",
    nome: "Passo da Erva",
    tradicao: "bruxaria-natural",
    nivel: 3,
    custoSeiva: 3,
    tempoConjuracao: "1 ação",
    alcance: "Toque",
    duracao: "Instantâneo",
    teste: "Instinto CD 14",
    efeito:
      "Teletransporta-se através de vegetação densa: entra numa planta e sai de outra até 1km de distância, sem provocar ataques de oportunidade.",
  },
  {
    id: "furia-das-raizes",
    nome: "Fúria das Raízes",
    tradicao: "bruxaria-natural",
    nivel: 5,
    custoSeiva: 5,
    tempoConjuracao: "1 rodada",
    alcance: "Médio (50m)",
    duracao: "1 cena",
    teste: "Saber CD 18",
    efeito:
      "Raízes eruptam num raio de 10m: todos na área testam Corpo CD 16 ou ficam Presos e sofrem 2d6 de dano. O terreno vira difícil.",
  },

  // — Bruxaria Cósmica (4 rituais) —
  {
    id: "olho-das-estrelas",
    nome: "Olho das Estrelas",
    tradicao: "bruxaria-cosmica",
    nivel: 1,
    custoSeiva: 1,
    tempoConjuracao: "1 ação",
    alcance: "Pessoal",
    duracao: "1 cena",
    teste: "Saber CD 10",
    efeito:
      "Visão noturna perfeita e detecta magias ativas num raio de 30m. Vantagem em testes de percepção contra ilusões e invisibilidade.",
  },
  {
    id: "guia-celestial",
    nome: "Guia Celestial",
    tradicao: "bruxaria-cosmica",
    nivel: 2,
    custoSeiva: 2,
    tempoConjuracao: "1 minuto",
    alcance: "Pessoal",
    duracao: "1 dia",
    teste: "Saber CD 12",
    efeito:
      "Sempre sabe o norte verdadeiro, a hora exata e a posição dos astros. Não se perde em viagens; vantagem em navegação e orientação.",
  },
  {
    id: "meteoro-menor",
    nome: "Meteoro Menor",
    tradicao: "bruxaria-cosmica",
    nivel: 3,
    custoSeiva: 3,
    tempoConjuracao: "1 ação",
    alcance: "Longo (200m)",
    duracao: "Instantâneo",
    teste: "Saber CD 14",
    efeito:
      "Evoca uma pedra estelar que cai no alvo: 3d6 de dano de fogo em área de 3m. Criaturas na área testam Instinto CD 14 para metade.",
  },
  {
    id: "eclipse-localizado",
    nome: "Eclipse Localizado",
    tradicao: "bruxaria-cosmica",
    nivel: 5,
    custoSeiva: 5,
    tempoConjuracao: "1 rodada",
    alcance: "Médio (50m)",
    duracao: "1 rodada",
    teste: "Saber CD 18",
    efeito:
      "Cria zona de escuridão mágica de 15m de raio: visão normal e infravisão falham. Inimigos na área têm desvantagem em ataques e testes de percepção.",
  },

  // — Bruxaria Doméstica (4 rituais) —
  {
    id: "benção-do-lar",
    nome: "Bênção do Lar",
    tradicao: "bruxaria-domestica",
    nivel: 1,
    custoSeiva: 1,
    tempoConjuracao: "10 minutos",
    alcance: "Toque",
    duracao: "Até o próximo pôr do sol",
    teste: "Vontade CD 10",
    efeito:
      "Protege uma porta ou janela: criaturas hostis que tentarem passar testam Vontade CD 14 ou são repelidas. Alerta o conjurador se violada.",
  },
  {
    id: "refeicao-farta",
    nome: "Refeição Farta",
    tradicao: "bruxaria-domestica",
    nivel: 2,
    custoSeiva: 2,
    tempoConjuracao: "1 ação",
    alcance: "Toque",
    duracao: "Instantâneo",
    teste: "Instinto CD 12",
    efeito:
      "Transforma restos ou ingredientes simples em refeição nutritiva para até 6 pessoas. Recupera 1d6 Vitalidade e remove Fadigado (nível 1 de Cansaço) dos que comerem.",
  },
  {
    id: "reparo-instantaneo",
    nome: "Reparo Instantâneo",
    tradicao: "bruxaria-domestica",
    nivel: 2,
    custoSeiva: 2,
    tempoConjuracao: "1 ação",
    alcance: "Toque",
    duracao: "Instantâneo",
    teste: "Saber CD 12",
    efeito:
      "Restaura objeto quebrado/rasgado até o tamanho de uma porta ou roupa completa. Não funciona em itens mágicos complexos ou ferimentos vivos.",
  },
  {
    id: "circulo-de-seguranca",
    nome: "Círculo de Segurança",
    tradicao: "bruxaria-domestica",
    nivel: 4,
    custoSeiva: 4,
    tempoConjuracao: "1 rodada",
    alcance: "Curto (10m)",
    duracao: "1 cena",
    teste: "Vontade CD 16",
    efeito:
      "Desenha círculo de sal/cinza (3m de raio): criaturas malignas, mortas-vivas e espíritos não podem entrar nem afetar quem está dentro. Acaba se o círculo for rompido.",
  },

  // — Bruxaria Elemental (5 rituais) —
  {
    id: "chama-da-velha",
    nome: "Chama da Velha",
    tradicao: "bruxaria-elemental",
    nivel: 1,
    custoSeiva: 1,
    tempoConjuracao: "1 ação",
    alcance: "Toque",
    duracao: "1 cena",
    teste: "Instinto CD 10",
    efeito:
      "Acende fogo na palma da mão (luz de tocha, não queima o conjurador). Pode atear materiais inflamáveis ou causar 1d6 de dano em toque.",
  },
  {
    id: "sopro-do-vento",
    nome: "Sopro do Vento",
    tradicao: "bruxaria-elemental",
    nivel: 2,
    custoSeiva: 2,
    tempoConjuracao: "1 ação",
    alcance: "Curto (10m)",
    duracao: "Instantâneo",
    teste: "Instinto CD 12",
    efeito:
      "Rajada de vento empurra alvo até 5m para trás (teste Corpo CD 12 para resistir). Apaga tochas, dispersa gases e nevoeiros na linha.",
  },
  {
    id: "muro-de-pedra",
    nome: "Muro de Pedra",
    tradicao: "bruxaria-elemental",
    nivel: 3,
    custoSeiva: 3,
    tempoConjuracao: "1 ação",
    alcance: "Curto (10m)",
    duracao: "1 cena",
    teste: "Corpo CD 14",
    efeito:
      "Ergue muro de pedra bruta (3m x 3m x 30cm) que bloqueia linha de efeito. Tem 20 de Vitalidade; pode ser escalado com teste Corpo CD 14.",
  },
  {
    id: "forma-liquida",
    nome: "Forma Líquida",
    tradicao: "bruxaria-elemental",
    nivel: 4,
    custoSeiva: 4,
    tempoConjuracao: "1 ação",
    alcance: "Pessoal",
    duracao: "1 cena",
    teste: "Corpo CD 16",
    efeito:
      "Corpo vira água: imune a dano físico não-mágico, passa por frestas, move-se à velocidade normal em terra e nada a 2x. Não pode atacar nem conjurar outros rituais.",
  },
  {
    id: "tempestade-de-areia",
    nome: "Tempestade de Areia",
    tradicao: "bruxaria-elemental",
    nivel: 5,
    custoSeiva: 5,
    tempoConjuracao: "1 rodada",
    alcance: "Médio (50m)",
    duracao: "1 cena",
    teste: "Instinto CD 18",
    efeito:
      "Cria tempestade num raio de 20m: área vira terreno difícil, visão bloqueada além de 3m, todos sofrem 1d6 de dano por rodada que permanecerem. Conjurador imune.",
  },

  // — Bruxaria do Caos (4 rituais) —
  {
    id: "sorte-aleatoria",
    nome: "Sorte Aleatória",
    tradicao: "bruxaria-caos",
    nivel: 1,
    custoSeiva: 1,
    tempoConjuracao: "1 ação",
    alcance: "Pessoal",
    duracao: "1 rodada",
    teste: "Automático",
    efeito:
      "Rola 1d6: 1-2 = -1 no próximo teste; 3-4 = sem efeito; 5-6 = +1 no próximo teste. Pode ser usado após ver o resultado do d20.",
  },
  {
    id: "caos-controlado",
    nome: "Caos Controlado",
    tradicao: "bruxaria-caos",
    nivel: 2,
    custoSeiva: 2,
    tempoConjuracao: "1 ação",
    alcance: "Curto (10m)",
    duracao: "Instantâneo",
    teste: "Saber CD 12",
    efeito:
      "Alvo testa Vontade CD 12 ou sofre efeito aleatório (1d6): 1=Atordoado 1 rodada, 2=Amedrontado 1 rodada, 3=Envenenado 1 rodada, 4=Caído, 5=Sangrando, 6=Perturbado 1 cena.",
  },
  {
    id: "troca-de-destino",
    nome: "Troca de Destino",
    tradicao: "bruxaria-caos",
    nivel: 3,
    custoSeiva: 3,
    tempoConjuracao: "Reação",
    alcance: "Médio (50m)",
    duracao: "Instantâneo",
    teste: "Vontade CD 14",
    efeito:
      "Quando aliado a até 50m falha num teste, o conjurador assume o resultado e o aliado rerola (usa o melhor). O conjurador sofre as consequências da falha original.",
  },
  {
    id: "zona-de-entropia",
    nome: "Zona de Entropia",
    tradicao: "bruxaria-caos",
    nivel: 5,
    custoSeiva: 5,
    tempoConjuracao: "1 rodada",
    alcance: "Médio (50m)",
    duracao: "1 cena",
    teste: "Saber CD 18",
    efeito:
      "Zona de 15m de raio onde a realidade oscila: todos os testes (inimigos e aliados) rolam 2d20 e usam o pior. Críticos viram falhas críticas e vice-versa. Conjurador imune.",
  },

  // — Cigana Natural (3 rituais) —
  {
    id: "leitura-das-cartas",
    nome: "Leitura das Cartas",
    tradicao: "cigana-natural",
    nivel: 1,
    custoSeiva: 1,
    tempoConjuracao: "1 minuto",
    alcance: "Pessoal",
    duracao: "Instantâneo",
    teste: "Instinto CD 10",
    efeito:
      "Compra 3 cartas: ganha 1d3 'pistas' que podem ser gastas para rerolar qualquer teste (seu ou de aliado) na próxima cena. Pistas não usadas expiram ao amanhecer.",
  },
  {
    id: "passo-da-sorte",
    nome: "Passo da Sorte",
    tradicao: "cigana-natural",
    nivel: 2,
    custoSeiva: 2,
    tempoConjuracao: "1 ação",
    alcance: "Pessoal",
    duracao: "1 rodada",
    teste: "Instinto CD 12",
    efeito:
      "Desvia-se do perigo: até o fim do turno, não provoca ataques de oportunidade e ganha +2 em esquiva e testes de reação.",
  },
  {
    id: "benção-da-estrada",
    nome: "Bênção da Estrada",
    tradicao: "cigana-natural",
    nivel: 3,
    custoSeiva: 3,
    tempoConjuracao: "10 minutos",
    alcance: "Toque",
    duracao: "1 dia",
    teste: "Vontade CD 14",
    efeito:
      "Abênçoa até 6 viajantes: vantagem em testes de viagem, navegação e sobrevivência; Provisões do grupo contam como um nível melhor (Esgotadas→Baixas, Baixas→Abundantes).",
  },

  // — Cigana Elemental (3 rituais) —
  {
    id: "faísca-da-vida",
    nome: "Faísca da Vida",
    tradicao: "cigana-elemental",
    nivel: 1,
    custoSeiva: 1,
    tempoConjuracao: "1 ação",
    alcance: "Toque",
    duracao: "Instantâneo",
    teste: "Instinto CD 10",
    efeito:
      "Cura 1d6+1 Vitalidade ou estanca Sangrando. Se o alvo estiver em 0 de Vitalidade, estabiliza e acorda com 1 de Vitalidade.",
  },
  {
    id: "dança-das-chamas",
    nome: "Dança das Chamas",
    tradicao: "cigana-elemental",
    nivel: 3,
    custoSeiva: 3,
    tempoConjuracao: "1 ação",
    alcance: "Curto (10m)",
    duracao: "1 cena",
    teste: "Instinto CD 14",
    efeito:
      "Chamas dançam ao redor do conjurador: inimigos que o atingirem com ataque corpo a corpo sofrem 1d6 de fogo. Conjurador ganha resistência a frio.",
  },
  {
    id: "chamado-da-tempestade",
    nome: "Chamado da Tempestade",
    tradicao: "cigana-elemental",
    nivel: 5,
    custoSeiva: 5,
    tempoConjuracao: "1 rodada",
    alcance: "Longo (200m)",
    duracao: "1 cena",
    teste: "Instinto CD 18",
    efeito:
      "Evoca tempestade localizada: raios caem a cada rodada (alvo aleatório na área, 3d6 elétrico, Instinto CD 16 metade). Vento forte dificulta voo e projéteis à distância.",
  },

  // — Cigana do Caos (2 rituais) —
  {
    id: "cartas-do-caos",
    nome: "Cartas do Caos",
    tradicao: "cigana-caos",
    nivel: 2,
    custoSeiva: 2,
    tempoConjuracao: "1 ação",
    alcance: "Curto (10m)",
    duracao: "Instantâneo",
    teste: "Saber CD 12",
    efeito:
      "Joga cartas no ar: todos na área (raio 5m) testam Vontade CD 12 ou sofrem efeito aleatório (1d8): 1-2=benção (+1 testes 1 cena), 3-4=maldição (-1 testes 1 cena), 5=Atordoado, 6=Amedrontado, 7=teleporta 10m aleatório, 8=nada.",
  },
  {
    id: "trickster-final",
    nome: "Truque Final",
    tradicao: "cigana-caos",
    nivel: 5,
    custoSeiva: 5,
    tempoConjuracao: "1 ação",
    alcance: "Médio (50m)",
    duracao: "Instantâneo",
    teste: "Vontade CD 18",
    efeito:
      "Troca de lugar com alvo (teste Vontade CD 18 anula). Ambos teleportam instantaneamente. O conjurador ganha vantagem no próximo ataque contra o alvo trocado.",
  },
] as const;

// ── Funções de domínio ────────────────────────────────────────────────

/** Busca definição de ritual por ID. */
export function definicaoRitual(id: string): DefinicaoRitual | undefined {
  return CATALOGO_RITUAIS.find((r) => r.id === id);
}

/** Rituais de uma tradição (ordem por nível, depois nome). */
export function rituaisDaTradicao(tradicao: Tradicao): readonly DefinicaoRitual[] {
  return CATALOGO_RITUAIS.filter((r) => r.tradicao === tradicao).sort(
    (a, b) => a.nivel - b.nivel || a.nome.localeCompare(b.nome),
  );
}

/** Rituais de um grupo mágico (bruxarias ou ciganas). */
export function rituaisDoGrupo(grupo: GrupoMagico): readonly DefinicaoRitual[] {
  return CATALOGO_RITUAIS.filter((r) => GRUPO_DA_TRADICAO[r.tradicao] === grupo);
}

/** Todas as tradições de um grupo. */
export function tradicoesDoGrupo(grupo: GrupoMagico): readonly Tradicao[] {
  return TRADICOES_POR_GRUPO[grupo];
}

// ── Estado de ritual na ficha (persistido) ────────────────────────────

/**
 * Estado de um ritual na ficha. O acesso ao ritual é regido pela tradição da
 * classe (personagem conjura o que pertence à sua tradição, pagando Seiva);
 * a ficha só precisa registrar o indicador de cena.
 */
export type EstadoRitual = {
  id: string; // ID do ritual no catálogo
  /** Indicador alternável: já foi conjurado na cena atual. */
  usadoNaCena: boolean;
};

/** Inicializa o estado dos rituais da tradição do personagem (nenhum usado). */
export function rituaisIniciais(tradicao: Tradicao | null): EstadoRitual[] {
  if (!tradicao) return [];
  return rituaisDaTradicao(tradicao).map((def) => ({
    id: def.id,
    usadoNaCena: false,
  }));
}

/** Valida/normaliza lista persistida (garante rituais da tradição atual). */
export function garantirRituais(
  valor: unknown,
  tradicao: Tradicao | null,
): EstadoRitual[] {
  const base = rituaisIniciais(tradicao);
  if (!Array.isArray(valor)) return base;

  const porId = new Map<string, boolean>();
  for (const bruto of valor) {
    if (typeof bruto !== "object" || bruto === null) continue;
    const c = bruto as Partial<EstadoRitual>;
    if (!definicaoRitual(c.id ?? "")) continue;
    porId.set(c.id!, typeof c.usadoNaCena === "boolean" ? c.usadoNaCena : false);
  }

  return base.map((b) =>
    porId.has(b.id) ? { id: b.id, usadoNaCena: porId.get(b.id)! } : b,
  );
}

/**
 * Tenta conjurar um ritual: valida Seiva, deduz (piso 0), devolve sucesso +
 * nova Seiva. NÃO muta o estado — a UI aplica o retorno via setFicha e, em
 * caso de sucesso, marca o ritual como "usado na cena".
 */
export type ResultadoConjuracao = {
  sucesso: boolean;
  seivaResultante: number;
  aviso?: string;
};

export function conjurarRitual(
  ritualId: string,
  seivaAtual: number,
): ResultadoConjuracao {
  const def = definicaoRitual(ritualId);
  if (!def) {
    return { sucesso: false, seivaResultante: seivaAtual, aviso: "Ritual não encontrado." };
  }
  const custo = def.custoSeiva;
  if (seivaAtual < custo) {
    return {
      sucesso: false,
      seivaResultante: seivaAtual,
      aviso: `Seiva insuficiente para "${def.nome}": custa ${custo}, você tem ${seivaAtual}.`,
    };
  }
  return {
    sucesso: true,
    seivaResultante: Math.max(0, seivaAtual - custo),
    aviso: undefined,
  };
}

/** Marca o ritual como usado na cena (idempotente). */
export function marcarUsadoNaCena(
  lista: EstadoRitual[],
  id: string,
): EstadoRitual[] {
  return lista.map((r) => (r.id === id ? { ...r, usadoNaCena: true } : r));
}

/** Alterna o indicador "usado na cena" (ajuste manual pelo jogador). */
export function alternarUsadoNaCena(
  lista: EstadoRitual[],
  id: string,
): EstadoRitual[] {
  return lista.map((r) => (r.id === id ? { ...r, usadoNaCena: !r.usadoNaCena } : r));
}

/** Indica se o ritual está marcado como usado na cena. */
export function foiUsadoNaCena(lista: EstadoRitual[], id: string): boolean {
  return lista.some((r) => r.id === id && r.usadoNaCena);
}

/** Quantos rituais da lista estão marcados como usados na cena. */
export function quantosUsadosNaCena(lista: EstadoRitual[]): number {
  return lista.filter((r) => r.usadoNaCena).length;
}

/** Encerra a cena: limpa todos os indicadores "usado na cena". */
export function resetarUsadosNaCena(lista: EstadoRitual[]): EstadoRitual[] {
  return lista.map((r) => (r.usadoNaCena ? { ...r, usadoNaCena: false } : r));
}