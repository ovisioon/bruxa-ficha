/**
 * Entidade central do sistema: uma ficha de personagem pertencente a uma conta.
 * Abas (perícias, equipamentos, sobrevivência, condições, rituais, investigação) agregadas aqui.
 */

import type { Atributos } from "./atributos";
import { calcularStatus, type StatusDerivados } from "./status";
import { periciasIniciais, type BonusPericia } from "./pericias";
import { SALDO_INICIAL_LT, type CategoriaEquipamento } from "./equipamentos";
import { PROVISOES_INICIAIS, type EstadoProvisoes, type NivelCansaco, type EstadoSinaisMata, SINAIS_MATA_INICIAIS } from "./sobrevivencia";
import { condicoesIniciais, type EstadoCondicao } from "./condicoes";
import { rituaisIniciais, type EstadoRitual } from "./rituais";
import { piInicial, type EstadoPI } from "./investigacao";
import { ESTADO_ALQUIMIA_INICIAL, type EstadoAlquimia } from "./alquimia";
import { ESTADO_SUCATA_INICIAL, type EstadoSucata } from "./sucata";
import { type AfinidadeElemental, aplicarBonusClasse } from "./classes";

/** Re-exporta para conveniência dos consumidores (testes, UI). */
export type { CategoriaEquipamento } from "./equipamentos";
export type { EstadoProvisoes, NivelCansaco, EstadoSinaisMata } from "./sobrevivencia";
export type { EstadoCondicao } from "./condicoes";
export type { EstadoRitual } from "./rituais";
export type { EstadoPI } from "./investigacao";
export type { EstadoAlquimia } from "./alquimia";
export type { EstadoSucata } from "./sucata";

/** As 8 tradições mágicas funcionam como classes no sistema. */
export const CLASSES = [
  "bruxaria-natural",
  "bruxaria-cosmica",
  "bruxaria-domestica",
  "bruxaria-elemental",
  "bruxaria-caos",
  "cigana-natural",
  "cigana-elemental",
  "cigana-caos",
] as const;

export type Classe = (typeof CLASSES)[number];

export const ROTULO_CLASSE: Record<Classe, string> = {
  "bruxaria-natural": "Bruxa Verde",
  "bruxaria-cosmica": "Bruxaria Astral",
  "bruxaria-domestica": "Bruxa doméstica",
  "bruxaria-elemental": "Bruxa elemental",
  "bruxaria-caos": "Bruxa do caos",
  "cigana-natural": "Cigana natural",
  "cigana-elemental": "Cigana elemental",
  "cigana-caos": "Cigana do caos",
};

/** Mapeia classes legadas ("bruxarias"/"ciganas") para a primeira tradição do grupo. */
export function migrarClasseLegada(valor: unknown): Classe | null {
  if (valor === "bruxarias") return "bruxaria-natural";
  if (valor === "ciganas") return "cigana-natural";
  if (typeof valor === "string" && CLASSES.includes(valor as Classe)) return valor as Classe;
  return null;
}

/** Pontos atuais de cada barra (gasto/dano). Máximos são sempre derivados. */
export type StatusAtuais = {
  vitalidade: number;
  seiva: number;
  sanidade: number;
};

/** Perícia: nome, atributo base, bônus de treinamento (0–2). */
export type Pericia = {
  id: string;
  nome: string;
  atributoBase: keyof Atributos;
  bonus: BonusPericia; // 0 = sem treino, 1 = treinada, 2 = veterana
};

/** Item de equipamento (inventário). Carga medida em slots por unidade. */
export type Equipamento = {
  id: string;
  nome: string;
  categoria: CategoriaEquipamento;
  /** Unidades da entrada (itens iguais são agrupados). */
  quantidade: number;
  /** Slots de carga ocupados por unidade. */
  slots: number;
  /** Preço de referência em LT (registro da compra/valor). */
  custoLT?: number;
  /** @deprecated Use `custoLT`. Mantido para compatibilidade com dados legados. */
  custoUM?: number;
  /** Bônus de defesa (apenas para proteções). Não se soma com outras proteções. */
  bonusDefesa?: number;
  /** Qualidade do item (para itens fabricados: improvisado, reforçado, superior). */
  qualidade?: "improvisado" | "reforcado" | "superior";
  /** Usos restantes (para consumíveis/kit de primeiros socorros). */
  usos?: number;
  /** Usos máximos (para referência). */
  usosMax?: number;
  descricao?: string;
  equipado: boolean;
};

/** Recurso de sobrevivência (comida, água, bandagens, etc.). */
export type RecursoSobrevivencia = {
  id: string;
  nome: string;
  quantidade: number;
  unidade: string; // "un", "kg", "L", "dia"
};

/** Foto/retrato do personagem. */
export type Retrato = {
  url: string;
  alt: string;
};

/** Vínculo Natural — conexão do personagem com a natureza (uma vez por sessão recupera Seiva/Sanidade). */
export type VinculoNatural = {
  descricao: string;     // texto livre descrevendo o vínculo
  usadoNaSessao: boolean; // controle de uso único por sessão
};

/** Afinidade elemental (terra/água/fogo/ar) — apenas para classes elementais. */
export type { AfinidadeElemental } from "./classes";

/**
 * Defesas (Passiva, Ativa, Resistência Sobrenatural) são DERIVADAS — nunca
 * persistidas na ficha. Calculadas por `calcularDefesas()` em `defesas.ts`
 * a partir de atributos, perícias e inventário (mesma filosofia de status.ts).
 */

/** Ficha completa — estado único para toda a aplicação. */
export type Ficha = {
  id: string;
  /** Conta dona da ficha (um usuário pode ter várias — mestre de campanhas). */
  usuarioId: string;
  nome: string;
  classe: Classe | null;
  /** Afinidade elemental escolhida (terra/água/fogo/ar) — apenas classes elementais. */
  afinidadeElemental: AfinidadeElemental | null;
  /** URL da imagem de retrato (opcional). */
  retrato?: Retrato | null;
  /** Vínculo Natural do personagem (opcional). */
  vinculoNatural?: VinculoNatural | null;
  /** Saldo de Lótus (LT) — moeda do sistema. */
  lt: number;
  /** @deprecated Use `lt`. Mantido para compatibilidade com dados legados. */
  um?: number;
  atributos: Atributos;
  /** Status atuais (podem ser menores que os máximos por dano/gasto). */
  statusAtuais: StatusAtuais;
  /** Cansaço individual (0–3). Nível 3 (Debilitado) drena 1 de Vitalidade atual ao ser atingido. */
  cansaco: NivelCansaco;
  /** Reserva compartilhada de provisões do grupo (aba Sobrevivência). */
  provisoes: EstadoProvisoes;
  /** Perícias conhecidas. */
  pericias: Pericia[];
  /** Equipamentos possuídos. */
  equipamentos: Equipamento[];
  /** Recursos de sobrevivência. */
  sobrevivencia: RecursoSobrevivencia[];
  /** Estado das 10 condições oficiais (toggle ativa/desligada + duração). */
  condicoes: EstadoCondicao[];
  /** Estado dos rituais da tradição da classe (indicador "usado na cena"). */
  rituais: EstadoRitual[];
  /** Pontos Investigativos (PI) — pool compartilhado do grupo para investigação atual. */
  investigacao: EstadoPI;
  /** Sinais da Mata observados (ambientais/sobrenaturais: Alerta, Atmosfera, Orientação, Presságio). */
  sinaisMata: EstadoSinaisMata;
  /** Inventário alquímico (ingredientes coletados). */
  alquimia: EstadoAlquimia;
  /** Inventário de sucata/fabricação (materiais brutos). */
  sucata: EstadoSucata;
  /** Datas em ISO 8601. */
  criadaEm: string;
  atualizadaEm: string;
};

/** Ficha vazia com valores padrão — usada ao criar nova. */
export function fichaVazia(usuarioId: string, nome: string, classe: Classe | null): Ficha {
  let attrsZero: Atributos = { corpo: 0, instinto: 0, saber: 0, vontade: 0 };
  attrsZero = aplicarBonusClasse(attrsZero, classe);
  const statusZero = calcularStatus(attrsZero);
  const agora = new Date().toISOString();
  return {
    id: "", // será preenchido pelo banco
    usuarioId,
    nome,
    classe,
    afinidadeElemental: null,
    retrato: null,
    vinculoNatural: null,
    lt: SALDO_INICIAL_LT, // saldo inicial da economia em Lótus (LT)
    atributos: attrsZero,
    statusAtuais: statusZero,
    cansaco: 0, // começa descansado
    provisoes: PROVISOES_INICIAIS,
    pericias: periciasIniciais(),
    equipamentos: [],
    sobrevivencia: [],
    condicoes: condicoesIniciais(), // 10 condições oficiais, todas desligadas
    rituais: rituaisIniciais(classe),
    investigacao: piInicial(), // PI pool compartilhado
    sinaisMata: SINAIS_MATA_INICIAIS, // Sinais da Mata observados
    alquimia: ESTADO_ALQUIMIA_INICIAL, // inventário alquímico vazio
    sucata: ESTADO_SUCATA_INICIAL, // inventário de sucata vazio
    criadaEm: agora,
    atualizadaEm: agora,
  };
}

/** Máximos derivados dos atributos — alias de domínio para `calcularStatus`. */
export function statusMaximos(atributos: Atributos): StatusDerivados {
  return calcularStatus(atributos);
}
