/**
 * Entidade central do sistema: uma ficha de personagem pertencente a uma conta.
 * Abas (perícias, equipamentos, sobrevivência, condições, rituais) agregadas aqui.
 */

import type { Atributos } from "./atributos";
import { calcularStatus, type StatusDerivados } from "./status";
import { periciasIniciais, type BonusPericia } from "./pericias";
import { SALDO_INICIAL_UM, type CategoriaEquipamento } from "./equipamentos";
import { PROVISOES_INICIAIS, type EstadoProvisoes, type NivelCansaco } from "./sobrevivencia";
import { condicoesIniciais, type EstadoCondicao } from "./condicoes";
import { rituaisIniciais, type EstadoRitual } from "./rituais";

/** Re-exporta para conveniência dos consumidores (testes, UI). */
export type { CategoriaEquipamento } from "./equipamentos";
export type { EstadoProvisoes, NivelCansaco } from "./sobrevivencia";
export type { EstadoCondicao } from "./condicoes";
export type { EstadoRitual } from "./rituais";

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
  "bruxaria-natural": "Bruxaria Natural",
  "bruxaria-cosmica": "Bruxaria Cósmica",
  "bruxaria-domestica": "Bruxaria Doméstica",
  "bruxaria-elemental": "Bruxaria Elemental",
  "bruxaria-caos": "Bruxaria do Caos",
  "cigana-natural": "Cigana Natural",
  "cigana-elemental": "Cigana Elemental",
  "cigana-caos": "Cigana do Caos",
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
  /** Preço de referência em UM (registro da compra/valor). */
  custoUM?: number;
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

/** Ficha completa — estado único para toda a aplicação. */
export type Ficha = {
  id: string;
  /** Conta dona da ficha (um usuário pode ter várias — mestre de campanhas). */
  usuarioId: string;
  nome: string;
  classe: Classe | null;
  /** URL da imagem de retrato (opcional). */
  retrato?: Retrato | null;
  /** Saldo de UM (Unidade Monetária). */
  um: number;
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
  /** Datas em ISO 8601. */
  criadaEm: string;
  atualizadaEm: string;
};

/** Ficha vazia com valores padrão — usada ao criar nova. */
export function fichaVazia(usuarioId: string, nome: string, classe: Classe | null): Ficha {
  const attrsZero: Atributos = { corpo: 0, instinto: 0, saber: 0, vontade: 0 };
  const statusZero = calcularStatus(attrsZero);
  const agora = new Date().toISOString();
  return {
    id: "", // será preenchido pelo banco
    usuarioId,
    nome,
    classe,
    retrato: null,
    um: SALDO_INICIAL_UM, // saldo inicial da economia em UM
    atributos: attrsZero,
    statusAtuais: statusZero,
    cansaco: 0, // começa descansado
    provisoes: PROVISOES_INICIAIS,
    pericias: periciasIniciais(),
    equipamentos: [],
    sobrevivencia: [],
    condicoes: condicoesIniciais(), // 10 condições oficiais, todas desligadas
    rituais: rituaisIniciais(classe),
    criadaEm: agora,
    atualizadaEm: agora,
  };
}

/** Máximos derivados dos atributos — alias de domínio para `calcularStatus`. */
export function statusMaximos(atributos: Atributos): StatusDerivados {
  return calcularStatus(atributos);
}
