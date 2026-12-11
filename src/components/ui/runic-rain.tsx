"use client";

import { Noto_Sans_Runic } from "next/font/google";
import { useEffect, useRef } from "react";

/**
 * RunicRain — fundo animado estilo "Matrix" da tela de abertura (Eclipse RPG).
 *
 * Colunas de glifos rúnicos (futhorc anglo-saxão) caindo em verde-musgo
 * espectral, desenhadas em um único <canvas> — sem bibliotecas externas.
 *
 * - aria-hidden + pointer-events-none: puramente decorativo, atrás do conteúdo.
 * - Hidratação: o markup renderizado é estático (só um <canvas> vazio); toda
 *   aleatoriedade e medidas acontecem dentro do useEffect, depois da hidratação.
 * - Cores/estilos vivem em classes no globals.css (padrão do NatureBackground —
 *   nada de gradientes inline, imune a extensões como Dark Reader).
 * - prefers-reduced-motion: reduce → nenhum loop; um único quadro estático
 *   ("constelação" de runas) é desenhado uma vez.
 * - Performance mobile: ~24 fps (throttle no rAF), teto de colunas em telas
 *   pequenas, DPR limitado a 2, cleanup completo no unmount (rAF + ResizeObserver
 *   + matchMedia). O rAF pausa sozinho quando a aba está oculta.
 *
 * Afinação (velocidade/densidade/intensidade): constantes abaixo + classe
 * .runic-rain em globals.css (opacity geral).
 */

// ── Afinação ──────────────────────────────────────────────────────────────
const INTERVALO_QUADRO_MS = 42; // ~24 fps — tempo mínimo entre quadros do laço
const TAMANHO_FONTE = 16;       // tamanho do glifo em px (define a altura da linha)
const FATOR_COLUNA = 1.15;      // largura da coluna = TAMANHO_FONTE × FATOR_COLUNA
const MAXIMO_COLUNAS = 96;      // teto de densidade (desktop muito largo)
const MAXIMO_COLUNAS_MOBILE = 44; // teto em telas < 640 px (economia de bateria)
const FADIMENTO = 0.055;        // apagamento por quadro (0 = rastro infinito)
const PROB_REINICIO = 0.975;    // coluna recomeça ao passar do fim (~2,5%/quadro)
const OPACIDADE_TRILHA = 0.55;  // alpha dos glifos comuns do rastro
const OPACIDADE_CABECA = 0.95;  // alpha do glifo de cabeça (brilho mais forte)
const CHANCE_CABECA = 0.12;     // proporção de glifos desenhados como "cabeça"

// Futhorc anglo-saxão (Runic, U+16A0–U+16F0) + letras do inglês antigo
// þ (thorn), ð (eth), æ (aesc) — cobertura universal — + lua e estrela.
// O bloco rúnico vem do Noto Sans Runic auto-hospedado abaixo; insulares
// dedicadas (ꞅ ꝺ ꝼ ᵹ) podem ser acrescentadas aqui se desejado.
const GLIFOS =
  "ᚠᚢᚦᚩᚱᚳᚷᚹᚻᚾᛁᛄᛇᛈᛉᛋᛏᛒᛖᛗᛚᛝᛟᛞᚪᚫᚣᛡ" +
  "þðæ" +
  "☾✦";

const fonteRunica = Noto_Sans_Runic({
  weight: "400",
  subsets: ["runic"],
  display: "swap",
  variable: "--font-runic",
});

export function RunicRain() {
  const telaRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const tela = telaRef.current;
    if (!tela) return;
    const contexto = tela.getContext("2d");
    if (!contexto) return;

    const midiaMovimento = window.matchMedia("(prefers-reduced-motion: reduce)");

    // Estado do laço (mutável dentro do effect; nunca durante o render).
    let quadro = 0;
    let executando = false;
    let ultimoQuadro = 0;
    let largura = 0;
    let altura = 0;
    let colunas = 0;
    let gotas: number[] = [];
    let fonte = "serif";
    let corTrilha = "oklch(0.72 0.13 152)";
    let corCabeca = "oklch(0.9 0.1 148)";

    const glifoAleatorio = () =>
      GLIFOS.charAt(Math.floor(Math.random() * GLIFOS.length));

    /** Mede a tela, aplica DPR e (re)inicia colunas/gotas. */
    const configurar = () => {
      const ret = tela.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      largura = Math.max(1, Math.round(ret.width));
      altura = Math.max(1, Math.round(ret.height));
      // Atribuir width/height limpa o canvas e o estado do contexto.
      tela.width = Math.round(largura * dpr);
      tela.height = Math.round(altura * dpr);
      contexto.setTransform(dpr, 0, 0, dpr, 0, 0);

      const limite = window.innerWidth < 640 ? MAXIMO_COLUNAS_MOBILE : MAXIMO_COLUNAS;
      const passoColuna = TAMANHO_FONTE * FATOR_COLUNA;
      colunas = Math.min(Math.ceil(largura / passoColuna), limite);
      const linhas = Math.ceil(altura / TAMANHO_FONTE);
      // Defasagem inicial (algumas começam acima da tela) para colunas dessincronizadas.
      gotas = Array.from({ length: colunas }, () =>
        Math.floor(Math.random() * (linhas + 30)) - 30,
      );

      fonte = getComputedStyle(tela).getPropertyValue("--font-runic").trim() || "serif";
      corTrilha = getComputedStyle(tela).getPropertyValue("--runa").trim() || corTrilha;
      corCabeca =
        getComputedStyle(tela).getPropertyValue("--runa-cabeca").trim() || corCabeca;
      contexto.font = `${TAMANHO_FONTE}px ${fonte}`;
      contexto.textBaseline = "top";
    };

    /** Um passo da chuva: apaga devagar e desenha a cabeça de cada coluna. */
    const desenharQuadro = () => {
      // destination-out desenha TRANSPARÊNCIA — o fundo (NatureBackground) continua visível.
      contexto.globalCompositeOperation = "destination-out";
      contexto.fillStyle = `rgba(0, 0, 0, ${FADIMENTO})`;
      contexto.fillRect(0, 0, largura, altura);
      contexto.globalCompositeOperation = "source-over";

      const passoColuna = TAMANHO_FONTE * FATOR_COLUNA;
      for (let i = 0; i < colunas; i++) {
        const y = gotas[i] * TAMANHO_FONTE;
        if (y > -TAMANHO_FONTE && y <= altura) {
          const cabeca = Math.random() < CHANCE_CABECA;
          contexto.globalAlpha = cabeca ? OPACIDADE_CABECA : OPACIDADE_TRILHA;
          contexto.fillStyle = cabeca ? corCabeca : corTrilha;
          contexto.fillText(glifoAleatorio(), i * passoColuna, y);
        }
        gotas[i] += 1;
        if (y > altura && Math.random() > PROB_REINICIO) {
          gotas[i] = Math.floor(Math.random() * -12);
        }
      }
      contexto.globalAlpha = 1;
    };

    /** Laço principal com throttle — rAF pausa sozinho com a aba oculta. */
    const laco = (agora: number) => {
      quadro = requestAnimationFrame(laco);
      if (agora - ultimoQuadro < INTERVALO_QUADRO_MS) return;
      ultimoQuadro = agora;
      desenharQuadro();
    };

    const iniciar = () => {
      if (executando || midiaMovimento.matches) return;
      executando = true;
      ultimoQuadro = 0;
      quadro = requestAnimationFrame(laco);
    };

    const parar = () => {
      executando = false;
      cancelAnimationFrame(quadro);
    };

    /** prefers-reduced-motion: um único quadro estático, sem animação. */
    const desenharEstatico = () => {
      const passoColuna = TAMANHO_FONTE * FATOR_COLUNA;
      for (let y = TAMANHO_FONTE; y < altura; y += TAMANHO_FONTE) {
        for (let x = 0; x < largura; x += passoColuna) {
          if (Math.random() > 0.06) continue; // ~6% das células ocupadas
          const cabeca = Math.random() < CHANCE_CABECA;
          contexto.globalAlpha = 0.14 + Math.random() * 0.18;
          contexto.fillStyle = cabeca ? corCabeca : corTrilha;
          contexto.fillText(glifoAleatorio(), x, y);
        }
      }
      contexto.globalAlpha = 1;
    };

    /** Reinicia (resize ou mudança de preferência de movimento). */
    const reconfigurar = () => {
      parar();
      configurar();
      if (midiaMovimento.matches) {
        desenharEstatico();
      } else {
        iniciar();
      }
    };

    const observador = new ResizeObserver(reconfigurar);
    observador.observe(tela);
    midiaMovimento.addEventListener("change", reconfigurar);

    configurar();

    if (midiaMovimento.matches) {
      desenharEstatico();
    } else {
      // Aguarda a fonte rúnica auto-hospedada para não desenhar tofu;
      // segue em frente mesmo se a espera falhar.
      document.fonts
        .load(`16px ${fonte}`)
        .catch(() => undefined)
        .finally(() => {
          // Reatribui context.font: o canvas só re-resolve a família na atribuição,
          // então isso troca o fallback pelo glifo rúnico real mesmo que o laço
          // já tenha começado (os rastros antigos se apagam sozinhos).
          contexto.font = `${TAMANHO_FONTE}px ${fonte}`;
          if (midiaMovimento.matches || executando) return;
          iniciar();
        });
    }

    return () => {
      parar();
      observador.disconnect();
      midiaMovimento.removeEventListener("change", reconfigurar);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className={`runic-rain ${fonteRunica.variable}`}
    >
      <canvas ref={telaRef} className="runic-rain__canvas" />
    </div>
  );
}
