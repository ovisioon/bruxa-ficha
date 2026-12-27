"use client";

import Icons from "@/components/ui/icons";
import type { EstadoPI, HabilidadeInvestigativaId } from "@/domain/investigacao";
import {
  CUSTO_PI_HABILIDADE,
  DESCRICAO_HABILIDADE_INVESTIGATIVA,
  HABILIDADES_INVESTIGATIVAS,
  REGRA_GERAL_PI,
  ROTULO_HABILIDADE_INVESTIGATIVA,
  ganharPI,
  gastarPI,
  iniciarInvestigacao,
  encerrarInvestigacao,
  ajustarMaximoPI,
} from "@/domain/investigacao";

type AbaInvestigacaoProps = {
  /** Estado PI da ficha */
  pi: EstadoPI;
  /** Visibilidade do aviso de feedback (para limpar após fechar) */
  avisoInvestigacao: string | null;
  /** Setter para o aviso de feedback */
  setAvisoInvestigacao: (v: string | null) => void;
  /** Estado do formulário de ajuste de máximo */
  formMaximoPI: number;
  setFormMaximoPI: (v: number) => void;
  /** Estado de ajuste de máximo */
  ajustandoMaximoPI: boolean;
  setAjustandoMaximoPI: (v: boolean) => void;
  /** Callback para mudar o estado da ficha */
  aoMudarCampo: (update: { investigacao: EstadoPI }) => void;
  /** Callback para ganhar PI */
  aoGanharPI: (quantidade: number) => void;
  /** Callback para gastar PI */
  aoGastarPI: (habilidade: HabilidadeInvestigativaId) => void;
  /** Callback para encerrar investigação */
  aoEncerrarInvestigacao: () => void;
  /** Callback para ajustar máximo PI */
  aoAjustarMaximoPI: (maximoRecomendado: number) => void;
};

export default function AbaInvestigacao({
  pi,
  avisoInvestigacao,
  setAvisoInvestigacao,
  formMaximoPI,
  setFormMaximoPI,
  ajustandoMaximoPI,
  setAjustandoMaximoPI,
  aoMudarCampo,
  aoGanharPI,
  aoGastarPI,
  aoEncerrarInvestigacao,
  aoAjustarMaximoPI,
}: AbaInvestigacaoProps) {
  return (
    <div className="space-y-4">
      {/* Aviso/feedback de PI */}
      {avisoInvestigacao && (
        (() => {
          const sucesso = avisoInvestigacao.startsWith("✓ ") || avisoInvestigacao.startsWith("+");
          return (
            <div
              className={`flex items-start justify-between gap-2 rounded border px-3 py-2 ${
                sucesso ? "border-primary/40 bg-primary/10" : "border-sangue/40 bg-sangue/10"
              }`}
              role="alert"
            >
              <p className={`text-sm ${sucesso ? "text-primary" : "text-sangue"} flex items-center gap-1`}>
                {sucesso ? <Icons.Check aria-hidden="true" className="size-4" /> : <Icons.Cross aria-hidden="true" className="size-4" />} {avisoInvestigacao}
              </p>
              <button
                type="button"
                onClick={() => setAvisoInvestigacao(null)}
                className={sucesso ? "text-primary/70 hover:text-primary" : "text-sangue/70 hover:text-sangue"}
                aria-label="Fechar aviso"
              >×</button>
            </div>
          );
        })()
      )}

      {/* Cabeçalho: pool de PI e controles de investigação */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h3 className="font-display text-lg font-semibold text-foreground">Investigação &amp; Pontos Investigativos (PI)</h3>
          <div className="inline-flex items-center rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-sm font-semibold text-primary">
            PI do Grupo: <span className="font-mono text-lg ml-1">{pi.pool}</span>
          </div>
          {pi.maximoRecomendado > 0 && (
            <span className="text-xs text-muted">Máx. recomendado: {pi.maximoRecomendado}</span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {pi.pool === 0 && pi.maximoRecomendado === 0 && (
            <button
              type="button"
              onClick={() => { setFormMaximoPI(3); setAjustandoMaximoPI(true); }}
              className="rounded border border-primary bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary hover:bg-primary/20 transition-colors"
            >
              Iniciar Investigação
            </button>
          )}
          {pi.maximoRecomendado > 0 && (
            <>
              <button
                type="button"
                onClick={aoEncerrarInvestigacao}
                className="rounded border border-sangue/40 bg-sangue/10 px-3 py-1.5 text-xs font-medium text-sangue hover:bg-sangue/20 transition-colors"
                title="Encerra a investigação e reseta o pool de PI"
              >
                Encerrar Investigação
              </button>
              <button
                type="button"
                onClick={() => { setFormMaximoPI(pi.maximoRecomendado); setAjustandoMaximoPI(true); }}
                className="rounded border border-borda bg-superficie px-3 py-1.5 text-xs font-medium text-muted hover:bg-borda/50 transition-colors"
                title="Ajusta o máximo recomendado (referência visual)"
              >
                Ajustar Máx.
              </button>
            </>
          )}
          {ajustandoMaximoPI && (
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="0"
                max="20"
                value={formMaximoPI}
                onChange={(e) => setFormMaximoPI(Math.max(0, Math.floor(Number(e.target.value) || 0)))}
                className="rounded border border-borda bg-superficie px-2 py-1 text-xs w-16 text-center"
              />
              <button
                type="button"
                onClick={() => aoAjustarMaximoPI(formMaximoPI)}
                className="rounded border border-primary bg-primary/10 px-2 py-1 text-xs text-primary hover:bg-primary/20"
              >
                OK
              </button>
              <button
                type="button"
                onClick={() => setAjustandoMaximoPI(false)}
                className="rounded border border-borda bg-superficie px-2 py-1 text-xs text-muted hover:bg-borda/50"
              >
                Cancelar
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Botões rápidos para ganhar PI */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => aoGanharPI(1)}
          className="rounded border border-primary bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary hover:bg-primary/20 transition-colors"
          title="Ganha 1 PI (pista, conexão, revelação)"
        >
          +1 PI (pista)
        </button>
        <button
          type="button"
          onClick={() => aoGanharPI(2)}
          className="rounded border border-primary bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary hover:bg-primary/20 transition-colors"
          title="Ganha 2 PI (conexão importante, revelação maior)"
        >
          +2 PI (conexão)
        </button>
        <button
          type="button"
          onClick={() => aoGanharPI(3)}
          className="rounded border border-primary bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary hover:bg-primary/20 transition-colors"
          title="Ganha 3 PI (revelação crucial, final de arco)"
        >
          +3 PI (revelação)
        </button>
      </div>

      {/* Regra geral de PI */}
      <div className="rounded border border-borda bg-superficie p-3">
        <p className="text-xs text-muted leading-relaxed">
          <strong className="text-foreground">Regra geral:</strong> {REGRA_GERAL_PI}
        </p>
      </div>

      {/* Habilidades investigativas */}
      <section aria-label="Habilidades investigativas">
        <h4 className="font-display text-base font-semibold text-foreground mb-3">Habilidades Investigativas (1 PI cada)</h4>
        <ul className="space-y-2">
          {HABILIDADES_INVESTIGATIVAS.map((id) => (
            <li key={id} className="rounded border border-borda bg-background p-3 space-y-1.5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-foreground">{ROTULO_HABILIDADE_INVESTIGATIVA[id]}</span>
                    <span className="text-xs px-2 py-0.5 rounded border border-primary/30 bg-primary/10 text-primary">
                      {CUSTO_PI_HABILIDADE[id]} PI
                    </span>
                  </div>
                  <p className="text-sm text-muted mt-1">{DESCRICAO_HABILIDADE_INVESTIGATIVA[id]}</p>
                </div>
                <button
                  type="button"
                  onClick={() => aoGastarPI(id)}
                  disabled={pi.pool < CUSTO_PI_HABILIDADE[id]}
                  className={`rounded border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors shrink-0 ${
                    pi.pool >= CUSTO_PI_HABILIDADE[id]
                      ? "border-primary bg-primary/10 text-primary hover:bg-primary/20"
                      : "border-borda/50 bg-superficie/30 text-muted cursor-not-allowed"
                  }`}
                  title={
                    pi.pool >= CUSTO_PI_HABILIDADE[id]
                      ? `Gasta ${CUSTO_PI_HABILIDADE[id]} PI para usar ${ROTULO_HABILIDADE_INVESTIGATIVA[id]}`
                      : `PI insuficientes: precisa de ${CUSTO_PI_HABILIDADE[id]}, pool tem ${pi.pool}`
                  }
                >
                  Usar
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {pi.habilidadesUsadas.length > 0 && (
        <details className="rounded border border-borda bg-superficie/50 p-3">
          <summary className="cursor-pointer text-sm font-medium text-secondary-foreground">
            Habilidades usadas nesta investigação ({pi.habilidadesUsadas.length})
          </summary>
          <ul className="mt-2 space-y-1 text-xs text-muted">
            {pi.habilidadesUsadas.map((h, i) => (
              <li key={i}>• {ROTULO_HABILIDADE_INVESTIGATIVA[h]}</li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}