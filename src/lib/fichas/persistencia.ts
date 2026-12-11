"use client";

/**
 * Camada de persistência local + sincronização (lado cliente).
 * - Debounced auto-save (600ms)
 * - Status de sincronização: "sincronizado" | "salvando" | "salvo" | "erro"
 * - Fallback localStorage se a rede falhar
 * - Hidratação de fichas carregadas do Firestore (novos campos = defaults seguros)
 */

import type { Ficha, Classe, Pericia, Equipamento, EstadoCondicao, EstadoRitual, Retrato, StatusAtuais, VinculoNatural, EstadoPI, EstadoSinaisMata, EstadoAlquimia, EstadoSucata } from "@/domain/ficha";
import type { Atributos } from "@/domain/atributos";
import { fichaVazia, migrarClasseLegada } from "@/domain/ficha";
import { calcularStatus } from "@/domain/status";
import { garantirPericiasOficiais } from "@/domain/pericias";
import { garantirInventario } from "@/domain/equipamentos";
import { garantirCondicoes } from "@/domain/condicoes";
import { garantirRituais } from "@/domain/rituais";
import { limitarCansaco, garantirProvisoes, PROVISOES_INICIAIS } from "@/domain/sobrevivencia";
import { normalizarAfinidade, type AfinidadeElemental } from "@/domain/classes";
import { garantirPI } from "@/domain/investigacao";
import { ESTADO_ALQUIMIA_INICIAL } from "@/domain/alquimia";
import { ESTADO_SUCATA_INICIAL } from "@/domain/sucata";

const LS_PREFIX = "eclipse-rpg:ficha:";
const LS_VERSION = 3; // bumped for new fields (afinidadeElemental, classes)

/** Estados possíveis de sincronização da ficha ativa. */
export type StatusSincronizacao =
  | "sincronizado"   // igual ao servidor
  | "salvando"       // requisição em voo
  | "salvo"          // última escrita confirmada (feedback visual breve)
  | "erro";          // falhou; há cópia local pendente

/** Payload salvo no localStorage para recuperação offline. */
type FichaLocal = {
  versao: number;
  ficha: Ficha;
  atualizadaEm: string; // ISO do momento do salvamento local
};

/** Gera a chave do localStorage para uma ficha. */
function chaveLS(fichaId: string): string {
  return `${LS_PREFIX}${fichaId}`;
}

/**
 * Hidrata uma ficha vinda do Firestore (já passada pelo converter),
 * garantindo que TODOS os campos do tipo `Ficha` existam com defaults seguros.
 * Isso protege contra:
 * - Documentos antigos sem campos novos
 * - Campos nulos/undefined
 * - Tipos errados (string no lugar de número, etc.)
 */
export function hidratarFicha(bruta: Partial<Ficha> & { id: string }): Ficha {
  const id = bruta.id ?? "";
  const usuarioId = bruta.usuarioId ?? "";
  const nome = bruta.nome ?? "Sem Nome";
  const classe = migrarClasseLegada(bruta.classe ?? null);
  const retrato = normalizarRetrato(bruta.retrato);
  const vinculoNatural = normalizarVinculoNatural(bruta.vinculoNatural);
  const afinidadeElemental: AfinidadeElemental | null = normalizarAfinidade(bruta.afinidadeElemental);
  // Compatibilidade: lê `lt` (novo) ou `um` (legado)
  const lt = typeof bruta.lt === "number" ? bruta.lt : (typeof bruta.um === "number" ? bruta.um : 0);

  const attrs = normalizarAtributos(bruta.atributos);
  const statusMax = calcularStatus(attrs);

  const statusAtuais = normalizarStatusAtuais(bruta.statusAtuais, statusMax);
  const cansaco = limitarCansaco(typeof bruta.cansaco === "number" ? bruta.cansaco : 0);
  const provisoes = garantirProvisoes(bruta.provisoes);

  const pericias = garantirPericiasOficiais(bruta.pericias ?? null);
  const equipamentos = garantirInventario(bruta.equipamentos ?? null);
  const condicoes = garantirCondicoes(bruta.condicoes);
  const rituais = garantirRituais(bruta.rituais, classe);
  const investigacao = garantirPI(bruta.investigacao);
  const sinaisMata = Array.isArray(bruta.sinaisMata) ? bruta.sinaisMata : [];
  const alquimia = (bruta.alquimia && typeof bruta.alquimia === "object" && Array.isArray((bruta.alquimia as EstadoAlquimia).ingredientes))
    ? bruta.alquimia as EstadoAlquimia
    : ESTADO_ALQUIMIA_INICIAL;
  const sucata = (bruta.sucata && typeof bruta.sucata === "object" && Array.isArray((bruta.sucata as EstadoSucata).materiais))
    ? bruta.sucata as EstadoSucata
    : ESTADO_SUCATA_INICIAL;

  const criadaEm = typeof bruta.criadaEm === "string" ? bruta.criadaEm : new Date().toISOString();
  const atualizadaEm = typeof bruta.atualizadaEm === "string" ? bruta.atualizadaEm : new Date().toISOString();

  return {
    id,
    usuarioId,
    nome,
    classe,
    afinidadeElemental,
    retrato,
    vinculoNatural,
    lt,
    atributos: attrs,
    statusAtuais,
    cansaco,
    provisoes,
    pericias,
    equipamentos,
    sobrevivencia: Array.isArray(bruta.sobrevivencia) ? bruta.sobrevivencia : [],
    condicoes,
    rituais,
    investigacao,
    sinaisMata,
    alquimia,
    sucata,
    criadaEm,
    atualizadaEm,
  };
}

/** Normaliza vínculo natural (null | {descricao, usadoNaSessao}). */
function normalizarVinculoNatural(v: unknown): VinculoNatural | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const descricao = typeof o.descricao === "string" && o.descricao.trim() ? o.descricao.trim() : null;
  if (!descricao) return null;
  const usadoNaSessao = typeof o.usadoNaSessao === "boolean" ? o.usadoNaSessao : false;
  return { descricao, usadoNaSessao };
}

/** Normaliza retrato (null | {url, alt}) */
function normalizarRetrato(r: unknown): Retrato | null {
  if (!r || typeof r !== "object") return null;
  const o = r as Record<string, unknown>;
  const url = typeof o.url === "string" && o.url.trim() ? o.url.trim() : null;
  if (!url) return null;
  const alt = typeof o.alt === "string" && o.alt.trim() ? o.alt.trim() : "Retrato do personagem";
  return { url, alt };
}

/** Normaliza atributos (4 campos, números >= 0). */
function normalizarAtributos(a: unknown): Atributos {
  const base: Atributos = { corpo: 0, instinto: 0, saber: 0, vontade: 0 };
  if (!a || typeof a !== "object") return base;
  const o = a as Record<string, unknown>;
  const chaves: (keyof Atributos)[] = ["corpo", "instinto", "saber", "vontade"];
  for (const k of chaves) {
    const v = o[k];
    base[k] = typeof v === "number" && v >= 0 ? Math.floor(v) : 0;
  }
  return base;
}

/** Normaliza status atuais, clampando nos máximos. */
function normalizarStatusAtuais(s: unknown, max: StatusAtuais): StatusAtuais {
  const base: StatusAtuais = { vitalidade: 0, seiva: max.seiva, sanidade: 0 };
  if (!s || typeof s !== "object") return base;
  const o = s as Record<string, unknown>;
  for (const k of Object.keys(base) as (keyof StatusAtuais)[]) {
    const v = o[k];
    const num = typeof v === "number" ? Math.floor(v) : 0;
    base[k] = Math.max(0, Math.min(num, max[k]));
  }
  return base;
}

/** Salva cópia local no localStorage (fallback offline). */
export function salvarLocal(ficha: Ficha): void {
  try {
    const payload: FichaLocal = {
      versao: LS_VERSION,
      ficha,
      atualizadaEm: new Date().toISOString(),
    };
    localStorage.setItem(chaveLS(ficha.id), JSON.stringify(payload));
  } catch {
    // Ignora quota exceeded, private mode, etc.
  }
}

/** Recupera cópia local se existir. */
export function carregarLocal(fichaId: string): Ficha | null {
  try {
    const raw = localStorage.getItem(chaveLS(fichaId));
    if (!raw) return null;
    const payload = JSON.parse(raw) as FichaLocal;
    if (payload.versao !== LS_VERSION) return null;
    // Hidrata de novo para garantir defaults mesmo no cache local
    return hidratarFicha(payload.ficha);
  } catch {
    return null;
  }
}

/** Remove cópia local (após sync bem-sucedida confirmada). */
export function limparLocal(fichaId: string): void {
  try {
    localStorage.removeItem(chaveLS(fichaId));
  } catch {
    // ignore
  }
}

/**
 * Debounce simples (não usa setTimeout fora do React; uso via hook).
 * Retorna função que só chama `fn` após `ms` sem novas chamadas.
 * Suporta funções async (Promise<void>); `executar` retorna void (fire-and-forget).
 */
export function criarDebounce<A extends unknown[]>(
  fn: (...args: A) => unknown,
  ms: number
): { executar: (...args: A) => void; cancelar: () => void } {
  let timer: ReturnType<typeof setTimeout> | null = null;
  const executar = (...args: A) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      void fn(...args);
    }, ms);
  };
  const cancelar = () => {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
  };
  return { executar, cancelar };
}