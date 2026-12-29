"use client";

/**
 * NatureBackground (Versão Otimizada / Leve)
 * - Fundo estático e limpo para evitar travamentos e sobrecarga de GPU.
 * - Mantém a identidade visual do Grimório sem animações pesadas contínuas.
 */
export function NatureBackground() {
  return (
    <div
      aria-hidden="true"
      className="nature-bg fixed inset-0 -z-10 pointer-events-none overflow-hidden bg-background"
    >
      {/* Apothecary background image com opacidade sutil e sem animações */}
      <div className="nature-bg__apothecary absolute inset-x-0 top-0 h-[75vh] opacity-30" />

      {/* Vignette overlay para escurecer as bordas */}
      <div className="nature-bg__vignette absolute inset-0" />
    </div>
  );
}
