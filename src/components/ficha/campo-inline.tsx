"use client";

import { useEffect, useState } from "react";
import type { ChangeEvent, KeyboardEvent } from "react";

type CampoInlineTextoProps = {
  /** Rótulo em português exibido acima do campo (ou interno quando `semRotulo`). */
  rotulo?: string;
  valor: string;
  aoMudar: (valor: string) => void;
  placeholder?: string;
  maxLength?: number;
  required?: boolean;
  linhas?: number;
  multiline?: boolean;
  desabilitado?: boolean;
  className?: string;
  /** Chamado ao sair do campo (blur) ou pressionar Enter — para commitar rascunhos. */
  aoConfirmar?: () => void;
};

/**
 * Campo de texto/textarea editável direto na ficha (sem modo de edição).
 * Estilo "campo invisível até o foco" via classe `.campo-inline` (globals.css).
 */
export default function CampoInline({
  rotulo,
  valor,
  aoMudar,
  placeholder,
  maxLength,
  required,
  linhas = 3,
  multiline = false,
  desabilitado = false,
  className = "",
  aoConfirmar,
}: CampoInlineTextoProps) {
  const aoMudarEvento = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    aoMudar(e.target.value);
  };

  const aoPerderFoco = () => {
    aoConfirmar?.();
  };

  const aoTeclar = (e: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      e.currentTarget.blur(); // blur dispara aoConfirmar
    }
  };

  if (multiline) {
    return (
      <label className={`block ${className}`}>
        {rotulo && <span className="text-muted">{rotulo}</span>}
        <textarea
          value={valor}
          onChange={aoMudarEvento}
          onBlur={aoPerderFoco}
          onKeyDown={aoTeclar}
          rows={linhas}
          placeholder={placeholder}
          maxLength={maxLength}
          required={required}
          disabled={desabilitado}
          className="campo-inline mt-1 w-full resize-none"
        />
      </label>
    );
  }

  return (
    <label className={`block ${className}`}>
      {rotulo && <span className="text-muted">{rotulo}</span>}
      <input
        type="text"
        value={valor}
        onChange={aoMudarEvento}
        onBlur={aoPerderFoco}
        onKeyDown={aoTeclar}
        placeholder={placeholder}
        maxLength={maxLength}
        required={required}
        disabled={desabilitado}
        className="campo-inline mt-1 w-full"
      />
    </label>
  );
}

type CampoInlineNumeroProps = {
  rotulo?: string;
  valor: number;
  aoMudar: (valor: number) => void;
  minimo?: number;
  maximo?: number;
  placeholder?: string;
  desabilitado?: boolean;
  className?: string;
};

/** Campo numérico editável direto na ficha — teclado numérico no mobile (`inputMode="numeric"`). */
export function CampoInlineNumero({
  rotulo,
  valor,
  aoMudar,
  minimo = 0,
  maximo = Number.POSITIVE_INFINITY,
  placeholder,
  desabilitado = false,
  className = "",
}: CampoInlineNumeroProps) {
  const aoMudarEvento = (e: ChangeEvent<HTMLInputElement>) => {
    const bruto = e.target.value;
    if (bruto === "") {
      aoMudar(minimo);
      return;
    }
    const numero = Number(bruto);
    if (Number.isNaN(numero)) return;
    aoMudar(Math.max(minimo, Math.min(maximo, Math.floor(numero))));
  };

  return (
    <label className={`block ${className}`}>
      {rotulo && <span className="text-muted">{rotulo}</span>}
      <input
        type="number"
        inputMode="numeric"
        value={valor}
        onChange={aoMudarEvento}
        min={minimo === Number.NEGATIVE_INFINITY ? undefined : minimo}
        max={maximo === Number.POSITIVE_INFINITY ? undefined : maximo}
        placeholder={placeholder}
        disabled={desabilitado}
        className="campo-inline mt-1 w-full tabular-nums"
      />
    </label>
  );
}
