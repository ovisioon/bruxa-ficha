"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

type ModalProps = {
  /** Modal aberto? Renderiza via portal apenas quando true (e só no client). */
  aberto: boolean;
  /** Título em pt-BR exibido no cabeçalho do diálogo e usado pelo aria-labelledby. */
  titulo: string;
  /** Fecha o modal (Escape, clique no backdrop ou botão Cancelar do chamador). */
  onFechar: () => void;
  /** Conteúdo do diálogo (campos + botões de ação). */
  children: ReactNode;
};

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Modal acessível usado por todos os diálogos da ficha.
 *
 * - Portal para document.body (escapa do backdrop-filter de .glass-panel).
 * - Renderiza só depois de montado no client (nada de portal no SSR/prerender).
 * - role="dialog" aria-modal="true" na superfície do diálogo (não no backdrop).
 * - Fecha com Escape e clique no backdrop.
 * - Trap de Tab/Shift+Tab dentro do diálogo; foco volta ao elemento que abriu.
 * - Bloqueia o scroll do body enquanto aberto.
 * - fixed inset-0: cobre o viewport inteiro mesmo numa aba longa e rolada.
 */
export default function Modal({ aberto, titulo, onFechar, children }: ModalProps) {
  const [montado, setMontado] = useState(false);
  const idTitulo = useId();
  const painelRef = useRef<HTMLDivElement>(null);
  /** Elemento que tinha foco quando o modal abriu — restaurado ao fechar. */
  const focoAnteriorRef = useRef<HTMLElement | null>(null);

  // Portal só existe no client (SSR/prerender renderizam null).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMontado(true);
  }, []);

  useEffect(() => {
    if (!aberto || !montado) return;

    // Guarda o foco atual (elemento que abriu o modal) e foca o diálogo.
    focoAnteriorRef.current = document.activeElement as HTMLElement | null;

    const focaveis = () =>
      Array.from(painelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR) ?? []);

    focaveis()[0]?.focus();

    // Bloqueia o scroll do fundo enquanto o modal está aberto.
    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const aoTeclar = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") {
        evento.preventDefault();
        onFechar();
        return;
      }
      if (evento.key !== "Tab") return;
      // Trap de foco: Tab e Shift+Tab circulam apenas dentro do diálogo.
      const elementos = focaveis();
      if (elementos.length === 0) {
        evento.preventDefault();
        return;
      }
      const primeiro = elementos[0];
      const ultimo = elementos[elementos.length - 1];
      const ativo = document.activeElement as HTMLElement | null;
      if (evento.shiftKey) {
        if (ativo === primeiro || !painelRef.current?.contains(ativo)) {
          evento.preventDefault();
          ultimo.focus();
        }
      } else if (ativo === ultimo || !painelRef.current?.contains(ativo)) {
        evento.preventDefault();
        primeiro.focus();
      }
    };

    document.addEventListener("keydown", aoTeclar);
    return () => {
      document.removeEventListener("keydown", aoTeclar);
      document.body.style.overflow = overflowAnterior;
      // Devolve o foco ao elemento que abriu o modal.
      focoAnteriorRef.current?.focus?.();
      focoAnteriorRef.current = null;
    };
  }, [aberto, montado, onFechar]);

  if (!aberto || !montado) return null;

  return createPortal(
    // Backdrop: clicar fora do painel fecha.
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onFechar}
    >
      {/* Superfície do diálogo (não do backdrop): role/aria-modal/aria-labelledby aqui. */}
      <div
        ref={painelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        className="w-full max-w-md glass-panel rounded-xl p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 id={idTitulo} className="font-display text-lg font-semibold text-foreground">
          {titulo}
        </h3>
        {children}
      </div>
    </div>,
    document.body,
  );
}
