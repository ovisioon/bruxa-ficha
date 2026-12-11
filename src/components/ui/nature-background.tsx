"use client";

import type { CSSProperties } from "react";

/**
 * NatureBackground — Ported from Grimório AmbientBackground
 * - Spores tricolor (vitality, seiva, sanity)
 * - Breathing glows (ambient-breath + ambient-breath-alt)
 * - Veins/cracks with veins.png + crack-pulse
 * - Apothecary background image
 * - Respects prefers-reduced-motion via CSS
 * - pointer-events-none to not block UI interactions
 *
 * Nota de hidratação: TODOS os backgrounds/gradientes/máscaras vivem em classes
 * no globals.css (nature-bg__*), nunca em style inline. Extensões dark-mode
 * (ex.: Dark Reader) mutam atributos style inline (injetando --darkreader-* /
 * data-darkreader-*) e isso quebra a hidratação do React. Estilos baseados em
 * classes vivem no stylesheet e não são mutados no DOM. Os esporos usam apenas
 * custom properties (--spore-*) inline, que extensões não reescrevem.
 */

const SPORE_COUNT = 24;

// Deterministic pseudo-random so server and client markup match.
function seeded(i: number, salt: number) {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

const spores = Array.from({ length: SPORE_COUNT }, (_, i) => {
  // Cycle through vitality (red), seiva (gold), sanity (purple)
  const colorIndex = i % 3;
  const sporeColor =
    colorIndex === 0
      ? "var(--vitality)"
      : colorIndex === 1
      ? "var(--seiva)"
      : "var(--sanity)";

  return {
    id: i,
    style: {
      "--spore-x": `${(seeded(i, 1) * 100).toFixed(2)}%`,
      "--spore-size": `${(2 + seeded(i, 2) * 3).toFixed(1)}px`,
      "--spore-duration": `${(18 + seeded(i, 3) * 22).toFixed(1)}s`,
      "--spore-delay": `${(-seeded(i, 4) * 40).toFixed(1)}s`,
      "--spore-drift": `${((seeded(i, 5) - 0.5) * 80).toFixed(0)}px`,
      "--spore-opacity": (0.2 + seeded(i, 6) * 0.3).toFixed(2),
      "--spore-color": sporeColor,
    } as CSSProperties,
  };
});

export function NatureBackground() {
  return (
    <div
      aria-hidden="true"
      className="nature-bg fixed inset-0 -z-10 pointer-events-none overflow-hidden"
    >
      {/* Ambient breathing glow 1 - moss green */}
      <div className="nature-bg__mist nature-bg__mist--moss ambient-breath absolute -left-1/4 top-[-20%] size-[120vmax] rounded-full" />

      {/* Ambient breathing glow 2 - warm gold/amber */}
      <div className="nature-bg__mist nature-bg__mist--ember ambient-breath-alt absolute -right-1/3 bottom-[-35%] size-[110vmax] rounded-full" />

      {/* Apothecary background image with mask fade */}
      <div className="nature-bg__apothecary absolute inset-x-0 top-0 h-[75vh] scale-110" />

      {/* Veins base layer */}
      <div className="nature-bg__veins cracks absolute inset-0 opacity-10" />

      {/* Veins glow pulse 1 (fades toward the right) */}
      <div className="nature-bg__veins-glow nature-bg__veins-glow--left cracks cracks-glow cracks-pulse absolute inset-0" />

      {/* Veins glow pulse 2 (offset, fades toward the left) */}
      <div className="nature-bg__veins-glow nature-bg__veins-glow--right cracks cracks-glow cracks-pulse-alt absolute inset-0" />

      {/* Vignette overlay */}
      <div className="nature-bg__vignette absolute inset-0" />

      {/* Floating spore particles (tricolor) */}
      <div className="nature-bg__particles absolute inset-0">
        {spores.map((spore) => (
          <span
            key={spore.id}
            className="spore"
            style={spore.style}
          />
        ))}
      </div>
    </div>
  );
}
