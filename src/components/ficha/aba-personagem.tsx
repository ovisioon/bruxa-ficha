"use client";

import type { Ficha } from "@/domain/ficha";
import type { Atributos } from "@/domain/atributos";
import { CLASSE_POR_ID, ROTULO_AFINIDADE } from "@/domain/classes";
import Stepper from "@/components/ficha/stepper";
import CampoInline from "@/components/ficha/campo-inline";

type StatusMaximos = {
  vitalidade: number;
  seiva: number;
  sanidade: number;
};

type StatusAtuais = {
  vitalidade: number;
  seiva: number;
  sanidade: number;
};

type AbaPersonagemProps = {
  /** Estado da ficha */
  ficha: Ficha | undefined;
  /** Atributos atuais */
  atributos: Atributos;
  /** Status máximos calculados */
  statusMaximos: StatusMaximos;
  /** Status atuais */
  statusAtuais: StatusAtuais;
  /** Callback para mudar um atributo */
  aoMudarAtributo: (atributo: keyof Atributos, delta: number) => void;
  /** Callback para mudar um status atual */
  aoMudarStatusAtual: (status: keyof StatusAtuais, delta: number) => void;
  /** Callback genérico para mudar campos da ficha */
  aoMudarCampo: (changes: Partial<Ficha>) => void;
};

export default function AbaPersonagem({
  ficha,
  atributos,
  statusMaximos,
  statusAtuais,
  aoMudarAtributo,
  aoMudarStatusAtual,
  aoMudarCampo,
}: AbaPersonagemProps) {
  // Não renderiza sem ficha completa
  if (!ficha) return null;

  return (
    <div className="space-y-6">
      {/* Atributos */}
      <section>
        <div className="section-header">
          <h3 className="section-header__title">Atributos (0–5)</h3>
        </div>
        {/* 1 coluna no mobile, 2 em telas médias, 4 em lg — o Stepper (2×44px + valor)
            nunca espreme o card: cada chip ocupa a linha inteira quando necessário. */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {([
            { key: "corpo", label: "Corpo", status: "Vitalidade", valorMax: statusMaximos.vitalidade },
            { key: "instinto", label: "Instinto", status: "—", valorMax: null },
            { key: "saber", label: "Saber", status: "Seiva", valorMax: statusMaximos.seiva },
            { key: "vontade", label: "Vontade", status: "Sanidade", valorMax: statusMaximos.sanidade },
          ] as const).map(({ key, label, status, valorMax }) => (
            <div key={key} className="attribute-chip">
              <span className="attribute-chip__label">{label}</span>
              <span className="attribute-chip__value" aria-hidden="true">{atributos[key]}</span>
              <Stepper
                rotulo={label}
                valor={atributos[key]}
                aoMudar={(delta) => aoMudarAtributo(key, delta)}
                minimo={0}
                maximo={5}
              />
              {valorMax !== null && (
                <span className="attribute-chip__status">
                  {status}: <span className="text-foreground">{statusAtuais[key as keyof typeof statusAtuais]}/{valorMax}</span>
                </span>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Status Atuais — barras visuais com ajuste rápido (− / + sempre ativos, auto-save) */}
      <section>
        <div className="section-header">
          <h3 className="section-header__title">Status Atuais</h3>
          <span className="section-header__subtitle">− / + ajustam na hora (salvamento automático)</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {([
            { key: "vitalidade", label: "Vitalidade", classe: "vitality", maximo: statusMaximos.vitalidade },
            { key: "seiva", label: "Seiva", classe: "seiva", maximo: statusMaximos.seiva },
            { key: "sanidade", label: "Sanidade", classe: "sanity", maximo: statusMaximos.sanidade },
          ] as const).map(({ key, label, classe, maximo }) => {
            const atual = statusAtuais[key];
            const percentual = maximo > 0 ? Math.min(100, Math.max(0, (atual / maximo) * 100)) : 0;
            return (
              <div key={key} className="status-bar">
                <div className="status-bar__header">
                  <span className="status-bar__label">{label}</span>
                  <span className="status-bar__value">
                    <span className="status-bar__value-current">{atual}</span>
                    <span className="status-bar__value-max">/ {maximo}</span>
                  </span>
                </div>
                <div
                  className="status-bar__track"
                  role="meter"
                  aria-valuenow={atual}
                  aria-valuemin={0}
                  aria-valuemax={maximo}
                  aria-label={`${label}: ${atual} de ${maximo}`}
                >
                  <div className={`status-bar__fill status-bar__fill--${classe}`} style={{ width: `${percentual}%` }} />
                </div>
                <div className="status-bar__controls">
                  <button
                    type="button"
                    onClick={() => aoMudarStatusAtual(key, -1)}
                    disabled={atual <= 0}
                    className="status-bar__btn"
                    aria-label={`Reduzir ${label} em 1`}
                    title={`−1 ${label}`}
                  >
                    −
                  </button>
                  <button
                    type="button"
                    onClick={() => aoMudarStatusAtual(key, 1)}
                    disabled={atual >= maximo}
                    className="status-bar__btn"
                    aria-label={`Aumentar ${label} em 1`}
                    title={`+1 ${label}`}
                  >
                    +
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Vínculo Natural — conexão com a natureza (uma vez por sessão) */}
      <section>
        <h3 className="font-display text-lg font-semibold text-foreground mb-3 border-b border-borda pb-1">Vínculo Natural</h3>
        <div className="space-y-3">
          <CampoInline
            rotulo="Descrição do vínculo"
            valor={ficha.vinculoNatural?.descricao ?? ""}
            aoMudar={(descricao) => aoMudarCampo({
              vinculoNatural: descricao.trim()
                ? { descricao: descricao.trim(), usadoNaSessao: ficha.vinculoNatural?.usadoNaSessao ?? false }
                : null,
            })}
            multiline
            linhas={3}
            placeholder="Descreva a conexão do seu personagem com a natureza... (ex: 'Filha da Nevoa Antiga', 'Guardião do Bosque Sussurrante')"
          />
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={ficha.vinculoNatural?.usadoNaSessao ?? false}
              onChange={(e) => aoMudarCampo({
                vinculoNatural: (ficha.vinculoNatural?.descricao ?? "").trim()
                  ? { ...ficha.vinculoNatural!, usadoNaSessao: e.target.checked }
                  : ficha.vinculoNatural,
              })}
              disabled={!ficha.vinculoNatural?.descricao}
              className="h-4 w-4 rounded border-borda bg-background text-primary focus:ring-primary focus:ring-2"
            />
            <span className="text-secondary-foreground">Usado nesta sessão</span>
            {ficha.vinculoNatural?.usadoNaSessao && (
              <span className="text-xs text-sangue px-2 py-0.5 rounded border border-sangue/40 bg-sangue/10">
                Vínculo já utilizado
              </span>
            )}
          </label>
          <p className="text-xs text-muted">
            O Vínculo Natural pode ser usado uma vez por sessão para recuperar Seiva ou Sanidade
            (até o máximo). Marque quando utilizar.
          </p>
        </div>
      </section>

      {/* Habilidades de Classe — movida do resumo para aba Personagem (B1) */}
      {ficha.classe && CLASSE_POR_ID[ficha.classe] && (
        <section aria-label="Habilidades de classe">
          <details className="rounded border border-borda bg-superficie/50" open>
            <summary className="flex flex-wrap items-center gap-2 p-4 border-b border-borda cursor-pointer list-none">
              <h4 className="font-display text-md font-semibold text-foreground">Habilidades de Classe</h4>
              <span className="rounded-full border border-secondary/30 bg-secondary/10 px-2 py-0.5 text-xs font-medium text-secondary-foreground">
                {CLASSE_POR_ID[ficha.classe].rotulo}
              </span>
              {ficha.afinidadeElemental && (
                <span
                  className="rounded-full border border-borda bg-borda/50 px-2 py-0.5 text-xs text-secondary-foreground"
                  title="Afinidade elemental da classe"
                >
                  Afinidade: {ROTULO_AFINIDADE[ficha.afinidadeElemental]}
                </span>
              )}
            </summary>
            <div className="p-4 space-y-3">
              {/* Passiva de classe — sempre ativa, sem custo */}
              <article className="rounded border border-borda bg-background p-3 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs px-2 py-0.5 rounded bg-accent/20 text-accent-foreground border border-accent/30 font-medium">Passiva</span>
                  <span className="font-medium text-foreground">{CLASSE_POR_ID[ficha.classe].passiva.nome}</span>
                </div>
                <p className="text-xs text-muted">{CLASSE_POR_ID[ficha.classe].passiva.descricao}</p>
              </article>

              {/* Habilidades ativas — custo em Seiva, desbloqueio por UM */}
              <ul className="space-y-2">
                {CLASSE_POR_ID[ficha.classe].habilidades.map((h) => (
                  <li key={h.nome} className="rounded border border-borda bg-background p-3 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-foreground">{h.nome}</span>
                      <span className="text-xs px-2 py-0.5 rounded bg-seiva/15 text-secondary-foreground border border-seiva/30 whitespace-nowrap">
                        {h.custoSeiva} Seiva
                      </span>
                      <span className="text-xs px-2 py-0.5 rounded bg-borda/60 text-muted whitespace-nowrap" title="Desbloqueada a partir deste UM">
                        UM {h.umMinimo}+
                      </span>
                    </div>
                    <p className="text-xs text-muted">{h.descricao}</p>
                  </li>
                ))}
              </ul>
            </div>
          </details>
        </section>
      )}
    </div>
  );
}