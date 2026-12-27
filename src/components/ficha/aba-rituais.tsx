"use client";

import Icons from "@/components/ui/icons";
import type { EstadoRitual, TesteRitual, Tradicao } from "@/domain/rituais";
import {
  CATALOGO_RITUAIS,
  tentarConjurarRitual,
  garantirRituais,
  alternarUsadoNaCena,
  marcarUsadoNaCena,
  quantosUsadosNaCena,
  resetarUsadosNaCena,
  rituaisDaTradicao,
  ROTULO_TRADICAO,
  TRADICOES,
} from "@/domain/rituais";

type AbaRituaisProps = {
  /** Classe/tradição da ficha */
  tradicao: Tradicao | null | undefined;
  /** Seiva atual */
  seivaAtual: number;
  /** Máximo de Seiva */
  maxSeiva: number;
  /** Estado dos rituais */
  rituais: EstadoRitual[];
  /** Aviso de conjuração */
  avisoRitual: string | null;
  setAvisoRitual: (v: string | null) => void;
  /** Filtro de tradições */
  verTodasTradicoes: boolean;
  setVerTodasTradicoes: (v: boolean) => void;
  /** Callbacks */
  aoConjurarRitual: (ritualId: string) => void;
  aoAlternarUsadoNaCena: (ritualId: string) => void;
  aoEncerrarCena: () => void;
};

export default function AbaRituais({
  tradicao,
  seivaAtual,
  maxSeiva,
  rituais,
  avisoRitual,
  setAvisoRitual,
  verTodasTradicoes,
  setVerTodasTradicoes,
  aoConjurarRitual,
  aoAlternarUsadoNaCena,
  aoEncerrarCena,
}: AbaRituaisProps) {
  const usadosNaCena = quantosUsadosNaCena(rituais);

  // Filtro: por padrão só a tradição do personagem; toggle inspeciona todas.
  const rituaisParaExibir = verTodasTradicoes
    ? [...CATALOGO_RITUAIS].sort(
        (a, b) =>
          TRADICOES.indexOf(a.tradicao) - TRADICOES.indexOf(b.tradicao) ||
          a.nivel - b.nivel ||
          a.nome.localeCompare(b.nome),
      )
    : tradicao
    ? rituaisDaTradicao(tradicao)
    : [];

  return (
    <div className="space-y-4">
      {/* Aviso/feedback de conjuração (erro ou sucesso) */}
      {avisoRitual && (
        (() => {
          const sucesso = avisoRitual.startsWith("✨");
          return (
            <div
              className={`flex items-start justify-between gap-2 rounded border px-3 py-2 ${
                sucesso ? "border-primary/40 bg-primary/10" : "border-sangue/40 bg-sangue/10"
              }`}
              role="alert"
            >
              <p className={`text-sm ${sucesso ? "text-primary" : "text-sangue"}`}>
                {sucesso ? <Icons.Check aria-hidden="true" className="size-4 inline-block align-[-0.15em]" /> : <Icons.Cross aria-hidden="true" className="size-4 inline-block align-[-0.15em]" />} {avisoRitual}
              </p>
              <button
                type="button"
                onClick={() => setAvisoRitual(null)}
                className={sucesso ? "text-primary/70 hover:text-primary" : "text-sangue/70 hover:text-sangue"}
                aria-label="Fechar aviso"
              >×</button>
            </div>
          );
        })()
      )}

      {/* Cabeçalho: tradição, Seiva atual/máxima e filtro de tradições */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h3 className="font-display text-lg font-semibold text-foreground">Rituais &amp; Magia</h3>
          {tradicao && (
            <span className="inline-flex items-center rounded-full border border-secondary/30 bg-secondary/10 px-3 py-1 text-sm font-semibold text-secondary-foreground">
              {ROTULO_TRADICAO[tradicao]}
            </span>
          )}
          <span className="flex items-center gap-1.5 text-sm">
            <span className="text-muted">Seiva:</span>
            <span className={`font-mono text-lg font-semibold ${seivaAtual === 0 ? "text-sangue" : "text-secondary-foreground"}`}>{seivaAtual}</span>
            <span className="text-muted">/ {maxSeiva}</span>
          </span>
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-muted">
          <input
            type="checkbox"
            checked={verTodasTradicoes}
            onChange={(e) => setVerTodasTradicoes(e.target.checked)}
            className="accent-primary"
          />
          Ver todas as tradições ({CATALOGO_RITUAIS.length} rituais)
        </label>
      </div>

      {/* Resumo da cena: quantos usados + encerrar cena */}
      {usadosNaCena > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-amarelo/30 bg-amarelo/5 px-3 py-2">
          <p className="text-sm text-amarelo flex items-center gap-1">
            <Icons.Moon aria-hidden="true" className="size-4" /> {usadosNaCena} ritual{usadosNaCena === 1 ? "" : "ais"} já conjurado{usadosNaCena === 1 ? "" : "s"} nesta cena
          </p>
          <button
            type="button"
            onClick={aoEncerrarCena}
            className="rounded border border-amarelo/40 px-2 py-1 text-xs text-amarelo transition-colors hover:bg-amarelo/10 disabled:opacity-50"
            title="Limpa os indicadores &quot;usado na cena&quot; de todos os rituais"
          >
            Encerrar cena
          </button>
        </div>
      )}

      {/* Sem classe: nada a conjurar, mas permite inspecionar o catálogo */}
      {!tradicao && !verTodasTradicoes && (
        <p className="rounded border border-borda bg-superficie/50 px-3 py-2 text-sm text-muted">
          Selecione uma tradição mágica na ficha (aba Personagem → Editar) para ver os rituais disponíveis — ou marque
          &quot;Ver todas as tradições&quot; para consultar o catálogo completo (somente leitura).
        </p>
      )}

      {/* Lista de rituais */}
      <ul className="space-y-2">
        {rituaisParaExibir.map((def) => {
          const daTradicao = def.tradicao === tradicao;
          const estado = rituais.find((r) => r.id === def.id);
          const usadoNaCena = estado?.usadoNaCena ?? false;
          const seivaSuficiente = seivaAtual >= def.custoSeiva;
          const teste = def.teste as TesteRitual; // novo formato estruturado

          return (
            <li
              key={def.id}
              className={`ritual-card ${
                usadoNaCena
                  ? "ritual-card--used"
                  : daTradicao
                    ? ""
                    : "ritual-card--other-tradition"
              }`}
            >
              <div className="flex flex-wrap items-start gap-3">
                {/* Info principal */}
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="ritual-card__name">{def.nome}</span>
                    {verTodasTradicoes && (
                      <span className={`rounded px-2 py-0.5 text-xs ${daTradicao ? "border border-secondary/30 bg-secondary/10 text-secondary-foreground" : "border border-borda bg-borda/50 text-muted"}`}>
                        {ROTULO_TRADICAO[def.tradicao]}
                      </span>
                    )}
                    <span className="ritual-card__meta-item">Nível {def.nivel}</span>
                    <span className="ritual-card__meta-item ritual-card__meta-item--cost">Seiva {def.custoSeiva}</span>
                    {usadoNaCena && (
                      <span className="ritual-card__meta-item ritual-card__meta-item--used flex items-center gap-1">
                        <Icons.Check aria-hidden="true" className="size-3" /> Usado na cena
                      </span>
                    )}
                    {!daTradicao && (
                      <span className="text-xs italic text-muted">
                        outra tradição — somente consulta
                      </span>
                    )}
                  </div>

                  {/* Metadados mecânicos — novos campos estruturados */}
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                    <span className="flex items-center gap-1"><Icons.Clock aria-hidden="true" className="size-3" /> {def.tempoConjuracao}</span>
                    <span className="flex items-center gap-1"><Icons.Clock aria-hidden="true" className="size-3" /> {def.alcance}</span>
                    <span className="flex items-center gap-1"><Icons.Target aria-hidden="true" className="size-3" /> {def.alvo}</span>
                    <span className="flex items-center gap-1"><Icons.Clock aria-hidden="true" className="size-3" /> {def.duracao}</span>
                    <span className="flex items-center gap-1"><Icons.Alert aria-hidden="true" className="size-3" /> {teste.rotulo}</span>
                  </div>

                  {/* Efeito */}
                  <p className="text-sm leading-relaxed text-foreground">{def.efeito}</p>
                  {def.custoAdicionalSucesso && (
                    <p className="text-xs text-amarelo">
                      <span className="font-medium">Custo adicional em sucesso:</span> {def.custoAdicionalSucesso}
                    </p>
                  )}
                </div>

                {/* Ações: apenas para os rituais da própria tradição */}
                {daTradicao && (
                  <div className="flex shrink-0 flex-col items-end gap-2">
                    <button
                      type="button"
                      onClick={() => aoConjurarRitual(def.id)}
                      disabled={usadoNaCena}
                      className={`ritual-card__conjure-btn ${
                        seivaSuficiente && !usadoNaCena
                          ? "ritual-card__conjure-btn--ready"
                          : "ritual-card__conjure-btn--unavailable"
                      }`}
                      title={
                        usadoNaCena
                          ? "Já usado nesta cena (desmarque para permitir nova conjuração)"
                          : seivaSuficiente
                          ? `Conjura o ritual: rola ${teste.rotulo}, gasta ${def.custoSeiva} Seiva se sucesso (falha custa 1 Seiva)`
                          : `Seiva insuficiente: precisa de ${def.custoSeiva} para custo, você tem ${seivaAtual} (falha custaria 1)`
                      }
                    >
                      {usadoNaCena ? (
                        <> <Icons.Check aria-hidden="true" className="size-4 inline-block align-[-0.15em]" /> Usado na cena </> )
                      : (
                        <> <Icons.Sparkles aria-hidden="true" className="size-4 inline-block align-[-0.15em]" /> Conjugar (−{def.custoSeiva} Seiva) </> )}
                    </button>

                    <label className="flex cursor-pointer items-center gap-1.5" title="Marque quando o ritual for conjurado nesta cena; desmarque quando o efeito terminar">
                      <input
                        type="checkbox"
                        checked={usadoNaCena}
                        onChange={() => aoAlternarUsadoNaCena(def.id)}
                        className="h-4 w-4 accent-amarelo"
                      />
                      <span className="text-xs whitespace-nowrap text-muted">Usado na cena</span>
                    </label>
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {rituaisParaExibir.length === 0 && tradicao && (
        <p className="py-8 text-center text-sm text-muted">
          Nenhum ritual catalogado para {ROTULO_TRADICAO[tradicao]}.
        </p>
      )}
    </div>
  );
}