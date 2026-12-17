"use client";

/**
 * Ponte React para gerenciamento de fichas com auto-save, status de sincronização
 * e fallback localStorage.
 *
 * - Auto-save com debounce de 600ms após qualquer alteração
 * - Status de sincronização por ficha: "sincronizado" | "salvando" | "salvo" | "erro"
 * - Escrita imediata no localStorage (fallback offline) + sync assíncrono no Firestore
 * - Hidratação automática ao carregar do servidor (novos campos = defaults seguros)
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { createFirestoreFichasRepository } from "@/lib/repositories/firestore-fichas";
import { useAuth } from "@/lib/auth/react";
import { hidratarFicha, salvarLocal, carregarLocal, criarDebounce, type StatusSincronizacao } from "@/lib/fichas/persistencia";

import type { Classe, Ficha } from "@/domain/ficha";

type CriarFichaInput = {
  nome: string;
  classe: Classe | null;
};

/** Mapa de status de sincronização por fichaId. */
type SyncStatusMap = Record<string, StatusSincronizacao>;

type FichasContexto = {
  /** Lista de fichas do usuário (cache local, hidratada). */
  fichas: Ficha[];
  /** `true` até a primeira listagem terminar. */
  carregando: boolean;
  /** `true` durante QUALQUER operação de escrita (criar/salvar/remover). */
  salvando: boolean;
  /** Mapa de status de sincronização por fichaId. */
  statusSync: SyncStatusMap;
  /** Erro global da última operação (criar/remover). */
  erro: string | null;
  /** Recarrega a lista do banco. */
  carregar: () => Promise<void>;
  /** Cria uma nova ficha para o usuário logado. */
  criar: (input: CriarFichaInput) => Promise<Ficha | null>;
  /** Carrega uma ficha específica para edição (hidratada + localStorage fallback). */
  obter: (fichaId: string) => Promise<Ficha | null>;
  /**
   * Salva alterações na ficha.
   * - Escrita imediata no localStorage
   * - Debounce 600ms → Firestore
   * - Atualiza statusSync da ficha
   */
  salvar: (ficha: Ficha) => Promise<void>;
  /** Remove uma ficha do usuário logado. */
  remover: (fichaId: string) => Promise<void>;
  /** Limpa mensagem de erro global. */
  limparErro: () => void;
  /**
   * Força sync imediato de uma ficha (ignora debounce).
   * Aceita payload explícito para gravar o estado mais recente do chamador
   * (evita gravar o cache obsoleto do provider). Rejeita (throw) em caso de
   * falha no Firestore para que o chamador exiba feedback de erro.
   */
  forcarSync: (fichaId: string, explicit?: Ficha) => Promise<void>;
  /** Obtém status de sync de uma ficha (convenience). */
  getStatusSync: (fichaId: string) => StatusSincronizacao;
};

const Contexto = createContext<FichasContexto | null>(null);

const DEBOUNCE_MS = 600;
const STATUS_SALVO_MS = 1500; // tempo que "salvo" fica visível antes de voltar a "sincronizado"

export function FichasProvider({ children }: { children: ReactNode }) {
  const { sessao } = useAuth();
  const usuarioId = sessao?.userId ?? null;

  const [fichas, setFichas] = useState<Ficha[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [statusSync, setStatusSync] = useState<SyncStatusMap>({});
  const [erro, setErro] = useState<string | null>(null);

  const [repositorio] = useState(() => createFirestoreFichasRepository());

  // Debouncers por fichaId: { executar, cancelar }
  const debouncersRef = useRef<Record<string, { executar: (f: Ficha) => void; cancelar: () => void }>>({});

  // ── Persistência ordenada (A6) ──────────────────────────────────────────
  // Fila de escrita por ficha: garante que o Firestore receba as gravações em
  // ordem (a última escrita pedida vence), nunca fora de ordem.
  const filasRef = useRef<Record<string, Promise<void>>>({});
  // Revisão mais recente pedida por ficha: uma escrita antiga nunca apaga o
  // status/backup de uma revisão mais nova.
  const revisoesRef = useRef<Record<string, number>>({});

  // Atualiza status de sync de uma ficha
  const setStatus = useCallback((fichaId: string, status: StatusSincronizacao) => {
    setStatusSync((atual) => ({ ...atual, [fichaId]: status }));
  }, []);

  // Limpa status "salvo" após timeout, voltando a "sincronizado"
  const limparStatusSalvo = useCallback((fichaId: string) => {
    setTimeout(() => {
      setStatusSync((atual) => {
        if (atual[fichaId] === "salvo") {
          return { ...atual, [fichaId]: "sincronizado" };
        }
        return atual;
      });
    }, STATUS_SALVO_MS);
  }, []);

  // Enfileira uma escrita no Firestore, serializada por ficha (A6).
  // Efeitos colaterais (status "salvo"/"erro", limpeza do localStorage) só
  // acontecem se esta ainda for a revisão mais recente da ficha — uma escrita
  // antiga nunca sobrescreve o estado de uma mais nova.
  const enfileirarEscrita = useCallback(
    (ficha: Ficha, aoFalhar?: () => void) => {
      const revisao = (revisoesRef.current[ficha.id] ?? 0) + 1;
      revisoesRef.current[ficha.id] = revisao;

      const escrever = async () => {
        try {
          await repositorio.salvar(ficha);
          if (revisoesRef.current[ficha.id] === revisao) {
            setStatus(ficha.id, "salvo");
            limparStatusSalvo(ficha.id);
            // Só apaga o backup local se não houver revisão mais nova salva nele.
            try {
              localStorage.removeItem(`eclipse-rpg:ficha:${ficha.id}`);
            } catch {
              // ignore
            }
          }
        } catch (e) {
          if (revisoesRef.current[ficha.id] === revisao) {
            setStatus(ficha.id, "erro");
            console.error("[Sincronização] Falha ao salvar no Firestore:", e);
            aoFalhar?.();
          }
        }
      };

      const anterior = filasRef.current[ficha.id] ?? Promise.resolve();
      filasRef.current[ficha.id] = anterior.then(escrever, escrever);
    },
    [repositorio, setStatus, limparStatusSalvo],
  );

  // Carrega lista de fichas do servidor
  const carregar = useCallback(async () => {
    if (!usuarioId) {
      setFichas([]);
      setCarregando(false);
      return;
    }
    // Descarrega escritas pendentes antes de ler o servidor (A6): evita que a
    // lista venha desatualizada em relação ao que já foi digitado.
    const pendentes = Object.values(filasRef.current);
    if (pendentes.length > 0) {
      await Promise.allSettled(pendentes);
    }
    setCarregando(true);
    try {
      const lista = await repositorio.listarPorUsuario(usuarioId);
      // Hidrata cada ficha (garante defaults de campos novos)
      const hidratadas = lista.map(hidratarFicha);
      setFichas((atual) => {
        // Merge: uma versão do cache mais nova que a do servidor vence
        // (protege edições feitas enquanto a listagem carregava).
        const idsServidor = new Set(hidratadas.map((f) => f.id));
        const mescladas = hidratadas.map((serv) => {
          const cache = atual.find((f) => f.id === serv.id);
          if (
            cache &&
            cache.atualizadaEm &&
            serv.atualizadaEm &&
            new Date(cache.atualizadaEm) > new Date(serv.atualizadaEm)
          ) {
            return cache;
          }
          return serv;
        });
        // Fichas só no cache (ex.: criadas offline, ainda sem sync) permanecem.
        const extras = atual.filter((f) => !idsServidor.has(f.id));
        return [...mescladas, ...extras];
      });
      setErro(null);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível carregar as fichas.");
    } finally {
      setCarregando(false);
    }
  }, [usuarioId, repositorio]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    carregar();
  }, [carregar]);

  // Cria ficha nova
  const criar = useCallback(
    async (input: CriarFichaInput) => {
      if (!usuarioId) {
        setErro("Usuário não autenticado.");
        return null;
      }
      setSalvando(true);
      setErro(null);
      try {
        const nova = await repositorio.criar({
          usuarioId,
          nome: input.nome,
          classe: input.classe,
        });
        // Hidrata a nova ficha (embora já venha completa do repositório)
        const hidratada = hidratarFicha(nova);
        setFichas((atual) => [hidratada, ...atual]);
        setStatus(hidratada.id, "sincronizado");
        return hidratada;
      } catch (e) {
        setErro(e instanceof Error ? e.message : "Não foi possível criar a ficha.");
        return null;
      } finally {
        setSalvando(false);
      }
    },
    [usuarioId, repositorio, setStatus],
  );

  // Remove ficha
  const remover = useCallback(
    async (fichaId: string) => {
      if (!usuarioId) {
        setErro("Usuário não autenticado.");
        return;
      }
      setSalvando(true);
      setErro(null);
      try {
        await repositorio.remover(usuarioId, fichaId);
        setFichas((atual) => atual.filter((f) => f.id !== fichaId));
        setStatusSync((atual) => {
          const { [fichaId]: _removed, ...resto } = atual;
          return resto;
        });
        // Limpa localStorage dessa ficha
        try {
          localStorage.removeItem(`eclipse-rpg:ficha:${fichaId}`);
        } catch {
          // ignore
        }
      } catch (e) {
        setErro(e instanceof Error ? e.message : "Não foi possível remover a ficha.");
      } finally {
        setSalvando(false);
      }
    },
    [usuarioId, repositorio],
  );

  // Obtém uma ficha específica (para edição)
  const obter = useCallback(
    async (fichaId: string) => {
      if (!usuarioId) {
        setErro("Usuário não autenticado.");
        return null;
      }
      setErro(null);
      try {
        // Tenta servidor primeiro
        const servidor = await repositorio.obter(usuarioId, fichaId);
        if (servidor) {
          const hidratada = hidratarFicha(servidor);
          // Atualiza cache local se já existir
          setFichas((atual) =>
            atual.some((f) => f.id === fichaId)
              ? atual.map((f) => (f.id === fichaId ? hidratada : f))
              : [hidratada, ...atual],
          );
          setStatus(fichaId, "sincronizado");
          return hidratada;
        }
        // Servidor não tem → tenta localStorage
        const local = carregarLocal(fichaId);
        if (local) {
          setFichas((atual) =>
            atual.some((f) => f.id === fichaId)
              ? atual.map((f) => (f.id === fichaId ? local : f))
              : [local, ...atual],
          );
          setStatus(fichaId, "erro"); // está apenas local, precisa sync
          return local;
        }
        return null;
      } catch (e) {
        // Falha de rede → tenta localStorage
        const local = carregarLocal(fichaId);
        if (local) {
          setFichas((atual) =>
            atual.some((f) => f.id === fichaId)
              ? atual.map((f) => (f.id === fichaId ? local : f))
              : [local, ...atual],
          );
          setStatus(fichaId, "erro");
          return local;
        }
        setErro(e instanceof Error ? e.message : "Não foi possível abrir a ficha.");
        return null;
      }
    },
    [usuarioId, repositorio, setStatus],
  );

  // Salva ficha com debounce + localStorage imediato
  const salvar = useCallback(
    async (ficha: Ficha) => {
      if (!usuarioId) {
        setErro("Usuário não autenticado.");
        return;
      }
      // 1. Escrita imediata no localStorage (fallback offline)
      salvarLocal(ficha);

      // 2. Atualiza cache local instantaneamente (UI responsiva)
      setFichas((atual) =>
        atual.map((f) => (f.id === ficha.id ? { ...ficha, atualizadaEm: new Date().toISOString() } : f)),
      );
      setStatus(ficha.id, "salvando");

      // 3. Debounce para Firestore
      let debouncer = debouncersRef.current[ficha.id];
      if (!debouncer) {
        debouncer = criarDebounce((f: Ficha) => {
          // Escrita serializada pela fila — última pedida vence (A6).
          enfileirarEscrita(f);
        }, DEBOUNCE_MS);
        debouncersRef.current[ficha.id] = debouncer;
      }
      debouncer.executar(ficha);
    },
    [usuarioId, setStatus, enfileirarEscrita],
  );

  // Força sync imediato (ignora debounce)
  const forcarSync = useCallback(
    async (fichaId: string, explicit?: Ficha) => {
      if (!usuarioId) return;
      // Usa o payload explícito quando fornecido (estado mais recente do chamador);
      // sem ele, recorre ao cache do provider.
      const ficha = explicit ?? fichas.find((f) => f.id === fichaId);
      if (!ficha) return;

      // Cancela debounce pendente
      const debouncer = debouncersRef.current[fichaId];
      if (debouncer) {
        debouncer.cancelar();
        delete debouncersRef.current[fichaId];
      }

      // Escrita imediata no fallback local + cache do provider
      salvarLocal(ficha);
      setFichas((atual) =>
        atual.some((f) => f.id === fichaId)
          ? atual.map((f) => (f.id === fichaId ? ficha : f))
          : [ficha, ...atual],
      );
      setStatus(fichaId, "salvando");
      try {
        // Enfileira e aguarda a cauda da fila desta ficha: resolve quando esta
        // (e as escritas anteriores) terminarem; rejeita se a escrita falhar.
        await new Promise<void>((resolve, reject) => {
          enfileirarEscrita(ficha, () => reject(new Error("Falha ao sincronizar a ficha.")));
          filasRef.current[fichaId]?.then(
            () => resolve(),
            () => reject(new Error("Falha ao sincronizar a ficha.")),
          );
        });
      } catch (e) {
        setStatus(fichaId, "erro");
        console.error("[Forçar sync] Falha:", e);
        // Propaga para o chamador exibir feedback de erro em português
        throw e instanceof Error ? e : new Error("Falha ao sincronizar a ficha.");
      }
    },
    [usuarioId, setStatus, enfileirarEscrita],
  );

  // Convenience: obtém status de uma ficha (default "sincronizado")
  const getStatusSync = useCallback(
    (fichaId: string): StatusSincronizacao => statusSync[fichaId] ?? "sincronizado",
    [statusSync],
  );

  const limparErro = useCallback(() => setErro(null), []);

  const valor = useMemo<FichasContexto>(
    () => ({
      fichas,
      carregando,
      salvando,
      statusSync,
      erro,
      carregar,
      criar,
      obter,
      salvar,
      remover,
      limparErro,
      forcarSync,
      getStatusSync,
    }),
    [
      fichas,
      carregando,
      salvando,
      statusSync,
      erro,
      carregar,
      criar,
      obter,
      salvar,
      remover,
      limparErro,
      forcarSync,
      getStatusSync,
    ],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useFichas(): FichasContexto {
  const ctx = useContext(Contexto);
  if (!ctx) {
    throw new Error("useFichas deve ser usado dentro de <FichasProvider>.");
  }
  return ctx;
}