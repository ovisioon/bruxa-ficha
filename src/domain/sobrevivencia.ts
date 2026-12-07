/**
 * Sobrevivência: Cansaço individual (desgaste) e reserva compartilhada de
 * provisões do grupo.
 *
 * Regras isoladas aqui (domínio puro, sem React/Firebase):
 * - Cansaço é um medidor individual restrito ao intervalo inteiro [0, 3].
 *   Cada nível tem uma regra ativa clara; o nível 3 (Debilitado) drena
 *   1 ponto da Vitalidade ATUAL na transição para ele — com piso em 0 —
 *   e nunca reaplica a perda enquanto o personagem já estiver em 3.
 * - Provisões são uma reserva COMPARTILHADA pelo grupo, com três estados
 *   (Abundantes, Baixas, Esgotadas) e regras de consumo em viagem/
 *   acampamento; Esgotadas gera risco de desgaste (subir Cansaço).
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
