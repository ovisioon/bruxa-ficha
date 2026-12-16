"use client";

import type { ReactNode } from "react";

type StepperProps = {
  /** Rótulo em português para aria-label dos botões (ex.: "Corpo", "Vitalidade do item X"). */
  rotulo: string;
  valor: number;
  aoMudar: (delta: number) => void;
  /** Valor mínimo permitido (default 0). */
  minimo?: number;
  /** Valor máximo permitido (default Infinity). */
  maximo?: number;
  /** Desabilita ambos os botões (ex.: durante upload de retrato). */
  desabilitado?: boolean;
  /** Rótulo verbal do valor (ex.: "Nenhuma", "+1 — Treinada") exibido ao lado. */
  rotuloValor?: ReactNode;
};

/**
 * Stepper acessível para ajuste numérico (atributos, bônus, quantidades).
 * Alvos de toque ≥ 44px (classe `stepper__btn`), com `touch-manipulation` e
 * espaçamento entre − e + para evitar toques acidentais no mobile.
 */
export default function Stepper({
  rotulo,
  valor,
  aoMudar,
  minimo = 0,
  maximo = Number.POSITIVE_INFINITY,
  desabilitado = false,
  rotuloValor,
}: StepperProps) {
  return (
    <div className="stepper">
      <button
        type="button"
        onClick={() => aoMudar(-1)}
        disabled={desabilitado || valor <= minimo}
        aria-label={`Reduzir ${rotulo}`}
        title={`Reduzir ${rotulo}`}
        className="stepper__btn"
      >
        −
      </button>
      <span className="stepper__valor tabular-nums" aria-label={`${rotulo}: ${valor}`}>
        {valor}
      </span>
      <button
        type="button"
        onClick={() => aoMudar(1)}
        disabled={desabilitado || valor >= maximo}
        aria-label={`Aumentar ${rotulo}`}
        title={`Aumentar ${rotulo}`}
        className="stepper__btn"
      >
        +
      </button>
      {rotuloValor != null && <span className="stepper__rotulo">{rotuloValor}</span>}
    </div>
  );
}
