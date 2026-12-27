"use client";

import Icons from "@/components/ui/icons";
import type { EstadoCondicao, CondicaoId } from "@/domain/condicoes";
import {
  condicoesAtivas,
  condicoesPorGrupo,
  definicaoCondicao,
  REGRA_GERAL_PENALIDADES,
  ROTULO_GRUPO_CONDICAO,
} from "@/domain/condicoes";

type AbaCondicoesProps = {
  /** Estado da ficha: condições */
  condicoes: EstadoCondicao[];
  /** Callback para alternar uma condição ativa/desativa */
  aoAlternarCondicao: (id: CondicaoId, ativa: boolean) => void;
  /** Callback para mudar a duração anotada de uma condição */
  aoMudarDuracaoCondicao: (id: CondicaoId, duracao: string) => void;
};

export default function AbaCondicoes({
  condicoes,
  aoAlternarCondicao,
  aoMudarDuracaoCondicao,
}: AbaCondicoesProps) {
  const ativas = condicoesAtivas(condicoes);

  return (
    <div className="space-y-4">
      {/* Painel de consulta rápida: Condições Ativas */}
      <section
        className={`rounded border p-4 space-y-3 ${
          ativas.length > 0 ? "border-sangue/60 bg-sangue/10" : "border-borda bg-superficie/50"
        }`}
        aria-label="Condições ativas"
      >
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="font-display text-lg font-semibold text-foreground">Condições Ativas</h3>
          <span
            className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold ${
              ativas.length > 0 ? "bg-sangue/30 text-sangue" : "bg-secondary/20 text-secondary-foreground"
            }`}
          >
            {ativas.length} ativa{ativas.length === 1 ? "" : "s"}
          </span>
        </div>

        {ativas.length === 0 ? (
          <p className="text-sm text-muted">
            Nenhuma condição ativa — o personagem está livre de aflições.
          </p>
        ) : (
          <ul className="space-y-2">
            {ativas.map((estado) => {
              const def = definicaoCondicao(estado.id);
              return (
                <li key={estado.id} className="rounded border border-sangue/40 bg-background p-3 space-y-1">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-medium text-sangue">{def.nome}</span>
                    {estado.duracao && (
                      <span className="text-xs px-2 py-0.5 rounded border border-borda text-muted">
                        <Icons.Clock aria-hidden="true" className="inline size-3 align-middle" /> {estado.duracao}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-foreground">{def.efeitos}</p>
                </li>
              );
            })}
          </ul>
        )}

        {/* Regra geral de acumulação de penalidades */}
        <div className="rounded border border-borda bg-superficie p-3">
          <p className="text-xs text-muted leading-relaxed">
            <strong className="text-foreground">Regra geral:</strong> {REGRA_GERAL_PENALIDADES}
          </p>
        </div>
      </section>

      {/* Catálogo dividido nos dois grupos sistêmicos */}
      {(["fisica", "mental"] as const).map((grupo) => (
        <section
          key={grupo}
          className="rounded border border-borda bg-superficie/50 p-4 space-y-3"
          aria-label={`Condições ${ROTULO_GRUPO_CONDICAO[grupo]}`}
        >
          <h3 className="font-display text-lg font-semibold text-foreground border-b border-borda pb-2">
            Condições {ROTULO_GRUPO_CONDICAO[grupo]}
          </h3>
          <ul className="space-y-2">
            {condicoesPorGrupo(condicoes, grupo).map(({ definicao, estado }) => (
              <li
                key={definicao.id}
                className={`rounded border p-3 transition-colors ${
                  estado.ativa ? "border-sangue/50 bg-sangue/5" : "border-borda bg-background"
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={estado.ativa}
                    onChange={(e) => aoAlternarCondicao(definicao.id, e.target.checked)}
                    className="mt-1 h-4 w-4 shrink-0 accent-primary cursor-pointer"
                    aria-label={`${estado.ativa ? "Desativar" : "Ativar"} condição ${definicao.nome}`}
                  />
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className={`font-medium ${estado.ativa ? "text-sangue" : "text-foreground"}`}>
                        {definicao.nome}
                      </span>
                      <input
                        type="text"
                        value={estado.duracao}
                        onChange={(e) => aoMudarDuracaoCondicao(definicao.id, e.target.value)}
                        placeholder="Duração: 3 rodadas, 1 cena, até curar…"
                        className="rounded border border-borda bg-superficie px-2 py-1 text-xs text-foreground placeholder:text-muted/60 focus:border-primary focus:outline-none w-56 max-w-full"
                      />
                    </div>
                    <p className="text-sm leading-relaxed">
                      <span className="font-medium text-foreground">Efeitos:</span>{" "}
                      <span className="text-foreground">{definicao.efeitos}</span>
                    </p>
                    <p className="text-sm leading-relaxed">
                      <span className="font-medium text-secondary-foreground">Encerra:</span>{" "}
                      <span className="text-muted">{definicao.encerramento}</span>
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}