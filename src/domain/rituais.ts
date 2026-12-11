/**
 * Rituais & Magia: catálogo oficial das 8 tradições mágicas do Eclipse RPG.
 *
 * Regras de conjuração (manual do Eclipse RPG):
 * - Teste padrão: 3d6 + Saber + Ocultismo, contra a Dificuldade do ritual
 *   (referências: 10 Simples, 13 Difícil, 16 Muito Difícil) ou contra Defesa do alvo
 *   quando indicado como ataque/teste oposto.
 * - Alguns rituais especificam perícia diferente (Herbalismo, Sobrevivência, Intuição).
 * - Uso uma vez por cena por ritual (marcador "usado na cena" na ficha).
 * - Exibição: tempo de conjuração, alcance, alvo, custo em Seiva, duração.
 *
 * Regras de resolução de Seiva:
 * - Falha: ritual não acontece, conjurador perde 1 Seiva, não pode retentar na
 *   mesma situação até algo mudar.
 * - Sucesso: conjurador paga o custo de Seiva indicado e aplica o efeito
 *   (incluindo custos/efeitos adicionais específicos, como perda de Sanidade).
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
  "bruxaria-natural": "Bruxa Verde",
  "bruxaria-cosmica": "Bruxaria Astral",
  "bruxaria-domestica": "Bruxa doméstica",
  "bruxaria-elemental": "Bruxa elemental",
  "bruxaria-caos": "Bruxa do caos",
  "cigana-natural": "Cigana natural",
  "cigana-elemental": "Cigana elemental",
  "cigana-caos": "Cigana do caos",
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

// ── Tipos de teste de ritual ────────────────────────────────────────────

/** Perícia usada no teste do ritual. */
export type PericiaRitual = "saber" | "instinto" | "vontade" | "corpo" | "herbalismo" | "sobrevivencia" | "intuicao" | "ocultismo" | "medicina" | "enganacao" | "percepcao" | "automatico";

/** Dificuldades de referência do manual. */
export const DIFICULDADE_REFERENCIA = {
  simples: 10,
  dificil: 13,
  muitoDificil: 16,
} as const;

// ── Funções de domínio para resolução de rituais ───────────────────────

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

/** Rola 3d6 e retorna a soma. */
export function rolar3d6(): number {
  return Math.floor(Math.random() * 6) + 1 + Math.floor(Math.random() * 6) + 1 + Math.floor(Math.random() * 6) + 1;
}

/** Calcula o total do teste de ritual: 3d6 + atributo + perícia. */
export function calcularTesteRitual(
  atributos: { saber: number; instinto: number; vontade: number; corpo: number },
  pericias: Record<string, { bonus: number }>,
  teste: TesteRitual,
): { soma: number; d1: number; d2: number; d3: number; atributo: number; pericia: number; rotulo: string } {
  const { d1, d2, d3, total } = rolar3d6Detalhado();
  const valorAtributo = atributos[teste.atributo] ?? 0;
  const periciaKey = teste.pericia === "automatico" ? null : teste.pericia;
  const valorPericia = periciaKey ? (pericias[periciaKey]?.bonus ?? 0) : 0;
  const soma = total + valorAtributo + valorPericia;
  return {
    soma,
    d1,
    d2,
    d3,
    atributo: valorAtributo,
    pericia: valorPericia,
    rotulo: `${d1}+${d2}+${d3} (3d6) + ${valorAtributo} (${teste.atributo}) + ${valorPericia} (${teste.pericia}) = ${soma}`,
  };
}

/** Rola 3d6 e retorna detalhes. */
function rolar3d6Detalhado(): { d1: number; d2: number; d3: number; total: number } {
  const d1 = Math.floor(Math.random() * 6) + 1;
  const d2 = Math.floor(Math.random() * 6) + 1;
  const d3 = Math.floor(Math.random() * 6) + 1;
  return { d1, d2, d3, total: d1 + d2 + d3 };
}

/** Resultado de uma tentativa de conjuração de ritual. */
export type ResultadoConjuracaoRitual = {
  /** Se o ritual foi bem-sucedido. */
  sucesso: boolean;
  /** Seiva resultante após a tentativa. */
  seivaResultante: number;
  /** Mensagem de aviso/erro para o jogador. */
  aviso?: string;
  /** Detalhes do teste (se rolado). */
  detalhesTeste?: {
    soma: number;
    d1: number;
    d2: number;
    d3: number;
    atributo: number;
    pericia: number;
    rotulo: string;
    cd: number;
    testeOposto: boolean;
    defesaAlvo?: number;
  };
  /** Efeito aplicado (para sucesso). */
  efeitoAplicado?: string;
  /** Custo adicional aplicado (ex.: perda de Sanidade). */
  custoAdicional?: string;
};

/**
 * Tenta conjurar um ritual: rola o teste, aplica regras de Seiva.
 * - Falha: ritual não acontece, perde 1 Seiva, não pode retentar até situação mudar.
 * - Sucesso: paga custo de Seiva indicado, aplica efeito (+ custos adicionais).
 * NÃO muta estado — a UI aplica via setFicha.
 */
export function tentarConjurarRitual(
  ritualId: string,
  seivaAtual: number,
  atributos: { saber: number; instinto: number; vontade: number; corpo: number },
  pericias: Record<string, { bonus: number }>,
  defesaAlvo?: number, // para testes opostos
): ResultadoConjuracaoRitual {
  const def = definicaoRitual(ritualId);
  if (!def) {
    return { sucesso: false, seivaResultante: seivaAtual, aviso: "Ritual não encontrado." };
  }

  const custo = def.custoSeiva;

  // Teste automático (sem rolagem)
  if (def.teste.pericia === "automatico") {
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
      efeitoAplicado: def.efeito,
      custoAdicional: def.custoAdicionalSucesso,
    };
  }

  // Teste com rolagem
  const teste = def.teste;
  let cd = teste.cd;
  let testeOposto = false;

  if (teste.testeOposto) {
    testeOposto = true;
    cd = defesaAlvo ?? 10; // CD padrão se não informado
  }

  const resultadoTeste = calcularTesteRitual(atributos, pericias, teste);
  const sucesso = resultadoTeste.soma >= cd;

  if (!sucesso) {
    // FALHA: perde 1 Seiva, ritual não acontece, não pode retentar
    const novaSeiva = Math.max(0, seivaAtual - 1);
    return {
      sucesso: false,
      seivaResultante: novaSeiva,
      aviso: `Falha no teste (${resultadoTeste.rotulo} vs CD ${cd}). O ritual não acontece e você perde 1 Seiva (${seivaAtual} → ${novaSeiva}). Não pode retentar nesta situação até algo mudar.`,
      detalhesTeste: {
        ...resultadoTeste,
        cd,
        testeOposto,
        defesaAlvo,
      },
    };
  }

  // SUCESSO: verifica Seiva para pagar o custo
  if (seivaAtual < custo) {
    return {
      sucesso: false,
      seivaResultante: seivaAtual,
      aviso: `Teste bem-sucedido (${resultadoTeste.rotulo} vs CD ${cd}), mas Seiva insuficiente para pagar o custo: precisa de ${custo}, você tem ${seivaAtual}.`,
      detalhesTeste: {
        ...resultadoTeste,
        cd,
        testeOposto,
        defesaAlvo,
      },
    };
  }

  const novaSeiva = Math.max(0, seivaAtual - custo);
  return {
    sucesso: true,
    seivaResultante: novaSeiva,
    efeitoAplicado: def.efeito,
    custoAdicional: def.custoAdicionalSucesso,
    detalhesTeste: {
      ...resultadoTeste,
      cd,
      testeOposto,
      defesaAlvo,
    },
  };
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

/** Definição estruturada do teste de um ritual. */
export type TesteRitual = {
  /** Perícia base para o teste (padrão: "ocultismo" para Saber+Ocultismo). */
  pericia: PericiaRitual;
  /** Atributo base (para cálculo de 3d6 + Atributo + Perícia). */
  atributo: "saber" | "instinto" | "vontade" | "corpo";
  /** CD (Classe de Dificuldade) do teste. */
  cd: number;
  /** Se true, é teste oposto contra Defesa do alvo em vez de CD fixa. */
  testeOposto?: boolean;
  /** Descrição legível para UI (ex.: "3d6 + Saber + Ocultismo CD 13"). */
  rotulo: string;
};

/** Função auxiliar para criar teste padrão (3d6 + Saber + Ocultismo). */
function testePadrao(cd: number, pericia: PericiaRitual = "ocultismo"): TesteRitual {
  const atributoMap: Record<PericiaRitual, "saber" | "instinto" | "vontade" | "corpo"> = {
    saber: "saber",
    instinto: "instinto",
    vontade: "vontade",
    corpo: "corpo",
    herbalismo: "saber",
    sobrevivencia: "instinto",
    intuicao: "instinto",
    ocultismo: "saber",
    medicina: "saber",
    enganacao: "vontade",
    percepcao: "instinto",
    automatico: "saber",
  };
  const atributo = atributoMap[pericia];
  const nomesPericia: Record<PericiaRitual, string> = {
    saber: "Saber",
    instinto: "Instinto",
    vontade: "Vontade",
    corpo: "Corpo",
    herbalismo: "Herbalismo",
    sobrevivencia: "Sobrevivência",
    intuicao: "Intuição",
    ocultismo: "Ocultismo",
    medicina: "Medicina",
    enganacao: "Enganação",
    percepcao: "Percepção",
    automatico: "Automático",
  };
  const nomesAtributo: Record<"saber" | "instinto" | "vontade" | "corpo", string> = {
    saber: "Saber",
    instinto: "Instinto",
    vontade: "Vontade",
    corpo: "Corpo",
  };
  return {
    pericia,
    atributo,
    cd,
    rotulo: pericia === "automatico"
      ? "Automático (sem teste)"
      : `3d6 + ${nomesAtributo[atributo]} + ${nomesPericia[pericia]} CD ${cd}`,
  };
}

/** Teste oposto contra Defesa do alvo. */
function testeOposto(pericia: PericiaRitual, atributo: "saber" | "instinto" | "vontade" | "corpo"): TesteRitual {
  const nomesPericia: Record<PericiaRitual, string> = {
    saber: "Saber",
    instinto: "Instinto",
    vontade: "Vontade",
    corpo: "Corpo",
    herbalismo: "Herbalismo",
    sobrevivencia: "Sobrevivência",
    intuicao: "Intuição",
    ocultismo: "Ocultismo",
    medicina: "Medicina",
    enganacao: "Enganação",
    percepcao: "Percepção",
    automatico: "Automático",
  };
  const nomesAtributo: Record<"saber" | "instinto" | "vontade" | "corpo", string> = {
    saber: "Saber",
    instinto: "Instinto",
    vontade: "Vontade",
    corpo: "Corpo",
  };
  return {
    pericia,
    atributo,
    cd: 0,
    testeOposto: true,
    rotulo: `3d6 + ${nomesAtributo[atributo]} + ${nomesPericia[pericia]} vs Defesa`,
  };
}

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
  /** Alvo: "Pessoal", "Uma criatura", "Área (Xm)", etc. */
  alvo: string;
  /** Duração: "Instantâneo", "1 rodada", "1 cena", "Até dissipar", etc. */
  duracao: string;
  /** Teste estruturado para resolução mecânica. */
  teste: TesteRitual;
  /** Efeito narrativo/mecânico resumido para consulta rápida. */
  efeito: string;
  /** Custos/efeitos adicionais em caso de sucesso (ex.: perda de Sanidade). */
  custoAdicionalSucesso?: string;
};

/** Catálogo completo — 30 rituais (distribuídos nas 8 tradições). */
export const CATALOGO_RITUAIS: readonly DefinicaoRitual[] = [
  // — Bruxa Verde / Bruxaria Natural (5 rituais) —
  {
    id: "comunhao-natureza",
    nome: "Comunhão com a Natureza",
    tradicao: "bruxaria-natural",
    nivel: 1,
    custoSeiva: 1,
    tempoConjuracao: "1 minuto",
    alcance: "Pessoal",
    alvo: "Pessoal",
    duracao: "1 cena",
    teste: testePadrao(10, "instinto"),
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
    alvo: "Uma criatura animal",
    duracao: "10 minutos",
    teste: testePadrao(12, "instinto"),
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
    alvo: "Pessoal",
    duracao: "1 cena",
    teste: testePadrao(14, "corpo"),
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
    alvo: "Pessoal",
    duracao: "Instantâneo",
    teste: testePadrao(14, "instinto"),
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
    alvo: "Área (raio 10m)",
    duracao: "1 cena",
    teste: testePadrao(18, "saber"),
    efeito:
      "Raízes eruptam num raio de 10m: todos na área testam Corpo CD 16 ou ficam Presos e sofrem 2d6 de dano. O terreno vira difícil.",
  },

  // — Bruxaria Astral / Bruxaria Cósmica (4 rituais) —
  {
    id: "olho-das-estrelas",
    nome: "Olho das Estrelas",
    tradicao: "bruxaria-cosmica",
    nivel: 1,
    custoSeiva: 1,
    tempoConjuracao: "1 ação",
    alcance: "Pessoal",
    alvo: "Pessoal",
    duracao: "1 cena",
    teste: testePadrao(10, "ocultismo"),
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
    alvo: "Pessoal",
    duracao: "1 dia",
    teste: testePadrao(12, "ocultismo"),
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
    alvo: "Área (raio 3m)",
    duracao: "Instantâneo",
    teste: testePadrao(14, "ocultismo"),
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
    alvo: "Área (raio 15m)",
    duracao: "1 rodada",
    teste: testePadrao(18, "ocultismo"),
    efeito:
      "Cria zona de escuridão mágica de 15m de raio: visão normal e infravisão falham. Inimigos na área têm desvantagem em ataques e testes de percepção.",
  },

  // — Bruxa Doméstica / Bruxaria Doméstica (4 rituais) —
  {
    id: "bencao-do-lar",
    nome: "Bênção do Lar",
    tradicao: "bruxaria-domestica",
    nivel: 1,
    custoSeiva: 1,
    tempoConjuracao: "10 minutos",
    alcance: "Toque",
    alvo: "Uma porta ou janela",
    duracao: "Até o próximo pôr do sol",
    teste: testePadrao(10, "vontade"),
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
    alvo: "Até 6 pessoas",
    duracao: "Instantâneo",
    teste: testePadrao(12, "instinto"),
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
    alvo: "Um objeto (até tamanho de porta/roupa)",
    duracao: "Instantâneo",
    teste: testePadrao(12, "ocultismo"),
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
    alvo: "Área (raio 3m)",
    duracao: "1 cena",
    teste: testePadrao(16, "vontade"),
    efeito:
      "Desenha círculo de sal/cinza (3m de raio): criaturas malignas, mortas-vivas e espíritos não podem entrar nem afetar quem está dentro. Acaba se o círculo for rompido.",
  },

  // — Bruxa Elemental / Bruxaria Elemental (5 rituais) —
  {
    id: "chama-da-velha",
    nome: "Chama da Velha",
    tradicao: "bruxaria-elemental",
    nivel: 1,
    custoSeiva: 1,
    tempoConjuracao: "1 ação",
    alcance: "Toque",
    alvo: "Pessoal ou um objeto/criatura tocada",
    duracao: "1 cena",
    teste: testePadrao(10, "instinto"),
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
    alvo: "Uma criatura ou objeto",
    duracao: "Instantâneo",
    teste: testePadrao(12, "instinto"),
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
    alvo: "Área (3m x 3m x 30cm)",
    duracao: "1 cena",
    teste: testePadrao(14, "corpo"),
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
    alvo: "Pessoal",
    duracao: "1 cena",
    teste: testePadrao(16, "corpo"),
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
    alvo: "Área (raio 20m)",
    duracao: "1 cena",
    teste: testePadrao(18, "instinto"),
    efeito:
      "Cria tempestade num raio de 20m: área vira terreno difícil, visão bloqueada além de 3m, todos sofrem 1d6 de dano por rodada que permanecerem. Conjurador imune.",
  },

  // — Bruxa do Caos / Bruxaria do Caos (4 rituais) —
  {
    id: "sorte-aleatoria",
    nome: "Sorte Aleatória",
    tradicao: "bruxaria-caos",
    nivel: 1,
    custoSeiva: 1,
    tempoConjuracao: "1 ação",
    alcance: "Pessoal",
    alvo: "Pessoal",
    duracao: "1 rodada",
    teste: testePadrao(0, "automatico"),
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
    alvo: "Uma criatura",
    duracao: "Instantâneo",
    teste: testePadrao(12, "ocultismo"),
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
    alvo: "Um aliado",
    duracao: "Instantâneo",
    teste: testePadrao(14, "vontade"),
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
    alvo: "Área (raio 15m)",
    duracao: "1 cena",
    teste: testePadrao(18, "ocultismo"),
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
    alvo: "Pessoal",
    duracao: "Instantâneo",
    teste: testePadrao(10, "intuicao"),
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
    alvo: "Pessoal",
    duracao: "1 rodada",
    teste: testePadrao(12, "instinto"),
    efeito:
      "Desvia-se do perigo: até o fim do turno, não provoca ataques de oportunidade e ganha +2 em esquiva e testes de reação.",
  },
  {
    id: "bencao-da-estrada",
    nome: "Bênção da Estrada",
    tradicao: "cigana-natural",
    nivel: 3,
    custoSeiva: 3,
    tempoConjuracao: "10 minutos",
    alcance: "Toque",
    alvo: "Até 6 viajantes",
    duracao: "1 dia",
    teste: testePadrao(14, "vontade"),
    efeito:
      "Abênçoa até 6 viajantes: vantagem em testes de viagem, navegação e sobrevivência; Provisões do grupo contam como um nível melhor (Esgotadas→Baixas, Baixas→Abundantes).",
  },

  // — Cigana Elemental (3 rituais) —
  {
    id: "faisca-da-vida",
    nome: "Faísca da Vida",
    tradicao: "cigana-elemental",
    nivel: 1,
    custoSeiva: 1,
    tempoConjuracao: "1 ação",
    alcance: "Toque",
    alvo: "Uma criatura",
    duracao: "Instantâneo",
    teste: testePadrao(10, "instinto"),
    efeito:
      "Cura 1d6+1 Vitalidade ou estanca Sangrando. Se o alvo estiver em 0 de Vitalidade, estabiliza e acorda com 1 de Vitalidade.",
  },
  {
    id: "danca-das-chamas",
    nome: "Dança das Chamas",
    tradicao: "cigana-elemental",
    nivel: 3,
    custoSeiva: 3,
    tempoConjuracao: "1 ação",
    alcance: "Curto (10m)",
    alvo: "Pessoal (aura)",
    duracao: "1 cena",
    teste: testePadrao(14, "instinto"),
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
    alvo: "Área (raio 30m)",
    duracao: "1 cena",
    teste: testePadrao(18, "instinto"),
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
    alvo: "Área (raio 5m)",
    duracao: "Instantâneo",
    teste: testePadrao(12, "ocultismo"),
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
    alvo: "Uma criatura",
    duracao: "Instantâneo",
    teste: testeOposto("vontade", "vontade"),
    efeito:
      "Troca de lugar com alvo (teste Vontade CD 18 anula). Ambos teleportam instantaneamente. O conjurador ganha vantagem no próximo ataque contra o alvo trocado.",
  },
] as const;