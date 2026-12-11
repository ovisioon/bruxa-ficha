/**
 * Classes (tradições) do Eclipse RPG: bônus inicial, perícia favorecida,
 * passiva de classe e habilidades (ativas custam Seiva).
 *
 * Domínio puro — sem React/Firebase. Custos e desbloqueios por UM são a
 * referência da ficha; ajuste aqui se o manual divergir.
 */

import type { Atributo } from "./atributos";
import type { Classe } from "./ficha";

/** Afinidade elemental obrigatória nas classes elementais. */
export type AfinidadeElemental = "terra" | "agua" | "fogo" | "ar";

export const AFINIDADES = ["terra", "agua", "fogo", "ar"] as const;

export const ROTULO_AFINIDADE: Record<AfinidadeElemental, string> = {
  terra: "Terra",
  agua: "Água",
  fogo: "Fogo",
  ar: "Ar",
};

/** Habilidade de classe. Passivas têm custoSeiva null. */
export type HabilidadeClasse = {
  nome: string;
  /** Resumo curto para consulta rápida na ficha. */
  descricao: string;
  /** Custo em Seiva para usar (null = passiva, sem custo). */
  custoSeiva: number | null;
  /** Menor UM em que a habilidade está disponível. */
  umMinimo: number;
};

export type DefinicaoClasse = {
  id: Classe;
  rotulo: string;
  grupo: "bruxas" | "ciganas";
  /** +1 no atributo na criação do personagem. */
  bonusAtributo: Atributo;
  /** Id da perícia favorecida (destaque visual). */
  periciaFavorecida: string;
  /** Classes elementais exigem escolha de afinidade. */
  pedeAfinidade: boolean;
  /** Passiva de classe — sempre ativa, sem custo. */
  passiva: { nome: string; descricao: string };
  /** Habilidades ativas (custo em Seiva), em ordem de desbloqueio. */
  habilidades: HabilidadeClasse[];
};

/** Progressão padrão: 7 habilidades desbloqueadas por UM 1–7. */
const UM_POR_SLOT = [1, 2, 3, 4, 5, 6, 7] as const;
const CUSTO_POR_SLOT = [1, 1, 2, 2, 3, 3, 4] as const;

function habilidade(
  slot: number,
  nome: string,
  descricao: string,
): HabilidadeClasse {
  return {
    nome,
    descricao,
    custoSeiva: CUSTO_POR_SLOT[slot],
    umMinimo: UM_POR_SLOT[slot],
  };
}

export const CLASSES_DEFINICOES: readonly DefinicaoClasse[] = [
  {
    id: "bruxaria-natural",
    rotulo: "Bruxa Verde",
    grupo: "bruxas",
    bonusAtributo: "instinto",
    periciaFavorecida: "herbalismo",
    pedeAfinidade: false,
    passiva: {
      nome: "Conhecimento verde",
      descricao:
        "Identifica plantas, fungos e criaturas da mata; nunca se perde em florestas conhecidas.",
    },
    habilidades: [
      habilidade(0, "Mãos de seiva", "Canaliza Seiva pelas mãos para curar ou vitalizar plantas e feridas."),
      habilidade(1, "Raízes que prendem", "Raízes emergem do solo e imobilizam um alvo próximo."),
      habilidade(2, "Espinhos da natureza", "Converte a vegetação próxima em projéteis de espinhos."),
      habilidade(3, "Pele de casca", "A pele endurece como casca, absorvendo dano físico."),
      habilidade(4, "Sussurro das folhas", "Escuta e fala através da vegetação a distância."),
      habilidade(5, "Esporos adormecidos", "Libera esporos que adormecem criaturas ao redor."),
      habilidade(6, "Florescer da vida", "Explosão de crescimento que restaura vida e purifica o local."),
    ],
  },
  {
    id: "bruxaria-cosmica",
    rotulo: "Bruxaria Astral",
    grupo: "bruxas",
    bonusAtributo: "saber",
    periciaFavorecida: "ocultismo",
    pedeAfinidade: false,
    passiva: {
      nome: "Leitura celeste",
      descricao:
        "Lê o céu e as marés astrais; pressente augúrios, clima e desvios de rota.",
    },
    habilidades: [
      habilidade(0, "Presságio", "Recebe um aviso breve sobre uma escolha ou perigo imediato."),
      habilidade(1, "Manto astral", "Envolve-se em bruma estelar que oculta e protege."),
      habilidade(2, "Chuva de estrelas", "Convoca fragmentos cadentes que atingem uma área."),
      habilidade(3, "Cartografia celeste", "Traça mapas astrológicos que revelam caminhos e intenções."),
      habilidade(4, "Passo estelar", "Atravessa curtos vãos como se seguisse constelações."),
      habilidade(5, "Órbita protetora", "Um satélite de luz orbita a bruxa e intercepta golpes."),
      habilidade(6, "Revelação astral", "Desvela verdades ocultas de um lugar, objeto ou criatura."),
    ],
  },
  {
    id: "bruxaria-domestica",
    rotulo: "Bruxa doméstica",
    grupo: "bruxas",
    bonusAtributo: "vontade",
    periciaFavorecida: "medicina",
    pedeAfinidade: false,
    passiva: {
      nome: "Olho do lar",
      descricao:
        "Percebe intrusos, doenças e desarmonias em qualquer lar em que entre.",
    },
    habilidades: [
      habilidade(0, "Proteção da soleira", "Sela uma passagem contra invasores e má sorte."),
      habilidade(1, "Remédio de família", "Prepara infusões e curas caseiras com eficácia sobrenatural."),
      habilidade(2, "Fios do destino", "Costura laços entre pessoas para guiar ou ligar destinos."),
      habilidade(3, "Defumação purificadora", "A fumaça de ervas expurga maldições e espíritos do ambiente."),
      habilidade(4, "Memórias do lar", "Evocam-se lembranças guardadas nas paredes e objetos."),
      habilidade(5, "Panela de aconchego", "Um banquete que restaura corpo e ânimo do grupo."),
      habilidade(6, "Utensílios obedientes", "Ferramentas domésticas ganham vida e trabalham sozinhas."),
    ],
  },
  {
    id: "bruxaria-elemental",
    rotulo: "Bruxa elemental",
    grupo: "bruxas",
    bonusAtributo: "corpo",
    periciaFavorecida: "sobrevivencia",
    pedeAfinidade: true,
    passiva: {
      nome: "Afinidade elemental",
      descricao:
        "Resiste e interage naturalmente com seu elemento (terra, água, fogo ou ar).",
    },
    habilidades: [
      habilidade(0, "Moldar elemento", "Dá forma simples ao seu elemento à vontade."),
      habilidade(1, "Explosão elemental", "Libera seu elemento em uma rajada devastadora."),
      habilidade(2, "Armadura elemental", "Reveste-se do elemento, reduzindo dano recebido."),
      habilidade(3, "Caminho elemental", "Atravessa terrenos do seu elemento como atalho vivo."),
      habilidade(4, "Pulso da natureza", "Um pulso do elemento varre a área, empurrando e marcando."),
      habilidade(5, "Comunhão elemental", "Conversa e negocia com espíritos do seu elemento."),
      habilidade(6, "Manifestação primordial", "Encarna o elemento por breves instantes, em plena força."),
    ],
  },
  {
    id: "bruxaria-caos",
    rotulo: "Bruxa do caos",
    grupo: "bruxas",
    bonusAtributo: "vontade",
    periciaFavorecida: "enganacao",
    pedeAfinidade: false,
    passiva: {
      nome: "Acaso torto",
      descricao:
        "O acaso conspira a seu favor: coincidências pequenas, mas oportunas.",
    },
    habilidades: [
      habilidade(0, "Feitiço instável", "Um efeito aleatório, poderoso porém imprevisível."),
      habilidade(1, "Quebra de padrão", "Anula repetições: armadilhas, rotinas e loops cedem."),
      habilidade(2, "Distorção da realidade", "Troca posições, distâncias ou orientações por um instante."),
      habilidade(3, "Reflexo caótico", "Espelha um ataque ou efeito de volta ao originador."),
      habilidade(4, "Reação imprevisível", "Age fora do turno numa reação que ninguém antevê."),
      habilidade(5, "Troca de possibilidades", "Substitui um resultado recente por outro plausível."),
      habilidade(6, "Colapso do acaso", "Toda a sorte da cena se dobra à vontade da bruxa."),
    ],
  },
  {
    id: "cigana-natural",
    rotulo: "Cigana natural",
    grupo: "ciganas",
    bonusAtributo: "instinto",
    periciaFavorecida: "sobrevivencia",
    pedeAfinidade: false,
    passiva: {
      nome: "Leitura dos caminhos",
      descricao:
        "Lê trilhas, rastros e sinais da natureza como quem lê um mapa vivo.",
    },
    habilidades: [
      habilidade(0, "Caminho seguro", "Traça uma rota que evita perigos naturais do trajeto."),
      habilidade(1, "Voz da mata", "Pede e recebe auxílio de animais e plantas da região."),
      habilidade(2, "Passos silenciosos", "Move-se sem ruído sobre qualquer terreno natural."),
      habilidade(3, "Instinto de sobrevivência", "Sente comida, água e abrigo num raio ao redor."),
      habilidade(4, "Abrigo da natureza", "A mata se curva para esconder e proteger o grupo."),
      habilidade(5, "Rastros esquecidos", "Encontra e interpreta marcas antigas de quem passou."),
      habilidade(6, "Chamado selvagem", "Convoca uma criatura da região para auxiliar ou negociar."),
    ],
  },
  {
    id: "cigana-elemental",
    rotulo: "Cigana elemental",
    grupo: "ciganas",
    bonusAtributo: "instinto",
    periciaFavorecida: "percepcao",
    pedeAfinidade: true,
    passiva: {
      nome: "Sentir o tempo",
      descricao:
        "Pressente mudanças climáticas e perigos iminentes ligados aos elementos.",
    },
    habilidades: [
      habilidade(0, "Passo dos elementos", "Dança entre correntes de ar e água para se deslocar rápido."),
      habilidade(1, "Amparo elemental", "O elemento da afinidade protege alguém em perigo."),
      habilidade(2, "Dança dos ventos", "Girandolês de vento que desvia ataques e projéteis."),
      habilidade(3, "Voz das tempestades", "Rugido trovejante que atordoa e afasta inimigos."),
      habilidade(4, "Afinidade climática", "Muda o clima local por alguns minutos."),
      habilidade(5, "Equilíbrio dos elementos", "Harmoniza elementos opostos, anulando efeitos Hostis."),
      habilidade(6, "Ruptura natural", "Descarrega a fúria acumulada do clima num único golpe."),
    ],
  },
  {
    id: "cigana-caos",
    rotulo: "Cigana do caos",
    grupo: "ciganas",
    bonusAtributo: "instinto",
    periciaFavorecida: "intuicao",
    pedeAfinidade: false,
    passiva: {
      nome: "Fio da sorte",
      descricao:
        "A intuição aponta a escolha mais provável entre destinos incertos.",
    },
    habilidades: [
      habilidade(0, "Sorte atravessada", "Amaldiçoa o azar de um alvo por uma cena."),
      habilidade(1, "Ainda não era minha hora", "Sobrevive a um golpe fatal por intervenção do destino."),
      habilidade(2, "Encruzilhada do destino", "Abre caminhos alternativos onde havia beco sem saída."),
      habilidade(3, "Moeda da incerteza", "Lança a moeda do acaso sobre um resultado qualquer."),
      habilidade(4, "Olhar atravessado", "O olhar da cigana desvia intenções e venenos."),
      habilidade(5, "Dívida com o destino", "Adia um efeito ruim; o destino cobrará depois."),
      habilidade(6, "Última possibilidade", "Uma única reescrita do destino, no limite do possível."),
    ],
  },
];

/** Definição por id (O(1)). */
export const CLASSE_POR_ID: Record<Classe, DefinicaoClasse> = Object.fromEntries(
  CLASSES_DEFINICOES.map((c) => [c.id, c]),
) as Record<Classe, DefinicaoClasse>;

/** +1 no atributo indicado (mutação de cópia — nunca mutar a ficha direta). */
export function aplicarBonusClasse(atributos: Record<Atributo, number>, classe: Classe | null): Record<Atributo, number> {
  const nova = { ...atributos };
  if (!classe) return nova;
  const def = CLASSE_POR_ID[classe];
  if (def) nova[def.bonusAtributo] = (nova[def.bonusAtributo] ?? 0) + 1;
  return nova;
}

/** Valida afinidade elemental (defaults seguros na hidratação). */
export function normalizarAfinidade(valor: unknown): AfinidadeElemental | null {
  if (typeof valor === "string" && (AFINIDADES as readonly string[]).includes(valor)) {
    return valor as AfinidadeElemental;
  }
  return null;
}