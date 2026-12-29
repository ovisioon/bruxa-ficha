"use client";

import type { Atributos } from "@/domain/atributos";
import type { Classe, Pericia } from "@/domain/ficha";
import {
  BONUS_MAXIMO,
  PERICIA_FAVORECIDA,
  ROTULO_BONUS,
  estadoDistribuicao,
  rotuloAtributoPericia,
  rotuloCalculoPericia,
  totalPericia,
} from "@/domain/pericias";

type AbaPericiasProps = {
  /** Perícias da ficha */
  pericias: Pericia[];
  /** Atributos da ficha (para cálculo dos totais) */
  atributos: Atributos;
  /** Classe da ficha (para determinar a perícia favorecida) */
  classe: Classe | null | undefined;
  /** Callback chamado quando o bônus de uma perícia muda */
  aoMudarBonus: (periciaId: string, delta: number) => void;
};

export default function AbaPericias({
  pericias,
  atributos,
  classe,
  aoMudarBonus,
}: AbaPericiasProps) {
  const distribuicao = estadoDistribuicao(pericias);
  const restanteZero = pericias.length - distribuicao.usadosDois - distribuicao.usadosUm;
  const pillDistribuicao = {
    dentro: { texto: "Na distribuição inicial", classe: "border-secondary/50 bg-secondary/10 text-secondary-foreground" },
    abaixo: { texto: "Abaixo da referência", classe: "border-borda bg-borda/40 text-muted" },
    acima: { texto: "Acima da referência", classe: "border-sangue/50 bg-sangue/10 text-sangue" },
  }[distribuicao.situacao];

  const idPericiaFavorecida = classe ? PERICIA_FAVORECIDA[classe] : null;

  return (
    <div className="space-y-4">
      {/* Cabeçalho + referência de distribuição inicial */}
      <div className="rounded border border-borda bg-background p-4 space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="font-display text-lg font-semibold text-foreground">Perícias</h3>
          <span className={`rounded-full border px-3 py-1 text-xs font-medium ${pillDistribuicao.classe}`}>
            {pillDistribuicao.texto}
          </span>
        </div>
        <p className="text-xs text-muted leading-relaxed">
          Referência inicial: <span className="text-foreground">1 perícia com +2</span>,{" "}
          <span className="text-foreground">5 com +1</span> e as demais com +0.
          Ajustes livres são permitidos — o marcador não bloqueia nada.
        </p>
        <div className="flex flex-wrap gap-2 text-xs">
          <span className={`rounded border px-2.5 py-1 tabular-nums ${distribuicao.usadosDois > distribuicao.baseDois ? "border-sangue/40 text-sangue" : "border-borda text-foreground"}`}>
            +2: {distribuicao.usadosDois}/{distribuicao.baseDois}
          </span>
          <span className={`rounded border px-2.5 py-1 tabular-nums ${distribuicao.usadosUm > distribuicao.baseUm ? "border-sangue/40 text-sangue" : "border-borda text-foreground"}`}>
            +1: {distribuicao.usadosUm}/{distribuicao.baseUm}
          </span>
          <span className="rounded border border-borda px-2.5 py-1 tabular-nums text-muted">
            +0: {Math.max(0, restanteZero)}
          </span>
        </div>
      </div>

      {/* As 29 perícias oficiais — grade responsiva (1/2/3 colunas) */}
      <ul className="skills-grid">
        {pericias.map((p) => {
          const total = totalPericia(atributos, p);
          const favorecida = p.id === idPericiaFavorecida;
          return (
            <li
              key={p.id}
              className={`skill-card ${favorecida ? "skill-card--favored" : ""}`}
            >
              <div className="skill-card__header">
                <span className="skill-card__name">{p.nome}</span>
                {favorecida && (
                  <span className="skill-card__favored">✦ Favorecida</span>
                )}
                <span className="skill-card__attribute">{rotuloAtributoPericia(p)}</span>
              </div>
              <div className="skill-card__calculation" title={`Total = ${rotuloAtributoPericia(p)} + bônus`}>
                {rotuloCalculoPericia(atributos, p)} = {total}
              </div>
              <div className="skill-card__footer">
                <span className="skill-card__total tabular-nums" aria-label={`Total de ${p.nome}: ${total}`}>{total}</span>
                <div className="skill-card__bonus-controls">
                  <button
                    type="button"
                    onClick={() => aoMudarBonus(p.id, -1)}
                    disabled={p.bonus <= 0}
                    title="Reduzir treinamento"
                    className="skill-card__btn"
                    aria-label={`Reduzir treinamento de ${p.nome}`}
                  >
                    −
                  </button>
                  <button
                    type="button"
                    onClick={() => aoMudarBonus(p.id, 1)}
                    disabled={p.bonus >= BONUS_MAXIMO}
                    title="Aumentar treinamento"
                    className="skill-card__btn"
                    aria-label={`Aumentar treinamento de ${p.nome}`}
                  >
                    +
                  </button>
                  <span className={`skill-card__bonus-label ${p.bonus === 1 ? 'skill-card__bonus-label--trained' : ''} ${p.bonus === 2 ? 'skill-card__bonus-label--veteran' : ''}`}>
                    {ROTULO_BONUS[p.bonus]}
                  </span>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}