"use client";

/**
 * Ponte React para gerenciamento de fichas.
 *
 * Integra o `FichasRepository` com o `AuthService` existente: obtém o
 * `usuarioId` da sessão ativa e expõe operações de CRUD. A UI nunca fala
 * com o repositório diretamente — facilita trocar a implementação depois.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { createSupabaseFichasRepository } from "@/lib/repositories/supabase-fichas";
import { useAuth } from "@/lib/auth/react";

import type { Ficha } from "@/domain/ficha";

type CriarFichaInput = {
  nome: string;
  classe: "bruxarias" | "ciganas" | null;
};

type FichasContexto = {
  fichas: Ficha[];
  /** `true` até a primeira listagem terminar. */
  carregando: boolean;
  /** `true` durante criação/remoção/salvamento. */
  salvando: boolean;
  erro: string | null;
  /** Recarrega a lista do banco. */
  carregar: () => Promise<void>;
  /** Cria uma nova ficha para o usuário logado. */
  criar(input: CriarFichaInput): Promise<Ficha | null>;
  /** Carrega uma ficha específica para edição. */
  obter(fichaId: string): Promise<Ficha | null>;
  /** Salva alterações na ficha (nome, classe, atributos, status). */
  salvar(ficha: Ficha): Promise<void>;
  /** Remove uma ficha do usuário logado. */
  remover(fichaId: string): Promise<void>;
  /** Limpa mensagem de erro. */
  limparErro: () => void;
};

const Contexto = createContext<FichasContexto | null>(null);

export function FichasProvider({ children }: { children: ReactNode }) {
  const { sessao } = useAuth();
  const usuarioId = sessao?.userId ?? null;

  const [fichas, setFichas] = useState<Ficha[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const [repositorio] = useState(() =>
    createSupabaseFichasRepository(),
  );

  const carregar = useCallback(async () => {
    if (!usuarioId) {
      setFichas([]);
      setCarregando(false);
      return;
    }
    setCarregando(true);
    try {
      const lista = await repositorio.listarPorUsuario(usuarioId);
      setFichas(lista);
      setErro(null);
    } catch (e) {
      setErro(
        e instanceof Error ? e.message : "Não foi possível carregar as fichas.",
      );
    } finally {
      setCarregando(false);
    }
  }, [usuarioId, repositorio]);

  useEffect(() => {
    carregar();
  }, [carregar]);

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
        setFichas((atual) => [nova, ...atual]);
        return nova;
      } catch (e) {
        setErro(
          e instanceof Error ? e.message : "Não foi possível criar a ficha.",
        );
        return null;
      } finally {
        setSalvando(false);
      }
    },
    [usuarioId, repositorio],
  );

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
      } catch (e) {
        setErro(
          e instanceof Error ? e.message : "Não foi possível remover a ficha.",
        );
      } finally {
        setSalvando(false);
      }
    },
    [usuarioId, repositorio],
  );

  const obter = useCallback(
    async (fichaId: string) => {
      if (!usuarioId) {
        setErro("Usuário não autenticado.");
        return null;
      }
      setSalvando(true);
      setErro(null);
      try {
        return await repositorio.obter(usuarioId, fichaId);
      } catch (e) {
        setErro(
          e instanceof Error ? e.message : "Não foi possível abrir a ficha.",
        );
        return null;
      } finally {
        setSalvando(false);
      }
    },
    [usuarioId, repositorio],
  );

  const salvar = useCallback(
    async (ficha: Ficha) => {
      if (!usuarioId) {
        setErro("Usuário não autenticado.");
        return;
      }
      setSalvando(true);
      setErro(null);
      try {
        await repositorio.salvar(ficha);
        // Atualiza a lista local com a ficha salva
        setFichas((atual) =>
          atual.map((f) => (f.id === ficha.id ? { ...ficha } : f)),
        );
      } catch (e) {
        setErro(
          e instanceof Error ? e.message : "Não foi possível salvar a ficha.",
        );
      } finally {
        setSalvando(false);
      }
    },
    [usuarioId, repositorio],
  );

  const limparErro = useCallback(() => setErro(null), []);

  const valor = useMemo<FichasContexto>(
    () => ({
      fichas,
      carregando,
      salvando,
      erro,
      carregar,
      criar,
      obter,
      salvar,
      remover,
      limparErro,
    }),
    [fichas, carregando, salvando, erro, carregar, criar, obter, salvar, remover, limparErro],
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
