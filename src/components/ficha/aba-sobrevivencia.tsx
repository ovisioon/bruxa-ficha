"use client";

import { useState } from "react";
import {
  ROTULO_NIVEL_CANSSACO,
  REGRA_NIVEL_CANSSACO,
  PENALIDADE_NIVEL_2,
  NIVEL_CANSSACO_MAXIMO,
  NIVEIS_CANSSACO,
  ESTADOS_PROVISOES,
  ROTULO_PROVISOES,
  REGRA_PROVISOES,
  provisoesEmRisco,
  CD_VIAGEM_BASE,
  CD_ESCOLHA_DIFICIL,
  ROTULO_RESULTADO_VIAGEM,
  TIPOS_SINAL_MATA,
  ROTULO_TIPO_SINAL_MATA,
  EXEMPLOS_SINAIS_MATA,
  REGRA_GERAL_SINAIS_MATA,
  testarViagem,
  sinaisMataPorTipo,
  type EstadoProvisoes,
  type NivelCansaco,
  type ResultadoViagem,
  type SinalMata,
  type TipoSinalMata,
} from "@/domain/sobrevivencia";
import type { RecursoSobrevivencia } from "@/domain/ficha";
import Icons from "@/components/ui/icons";
import Modal from "@/components/ui/modal";

const { MapPin: MapPinIcon, Sparkles: SparklesIcon } = Icons;

type AbaSobrevivenciaProps = {
  /** Dados da ficha que a aba lê. */
  cansaco: NivelCansaco;
  vitalidadeAtual: number;
  provisoes: EstadoProvisoes;
  recursos: RecursoSobrevivencia[];
  sinaisMata: SinalMata[];
  instinto: number;
  bonusSobrevivencia: number;
  /** Callbacks que alteram a ficha no pai. */
  aoMudarCansaco: (delta: number) => void;
  aoMudarProvisoes: (novo: EstadoProvisoes) => void;
  /** Salva o recurso (id null = novo) com os dados do formulário interno. */
  aoSalvarRecurso: (id: string | null, nome: string, quantidade: number, unidade: string) => void;
  aoRemoverRecurso: (recursoId: string) => void;
  /** Salva o sinal da mata (id null = novo) com os dados do formulário interno. */
  aoSalvarSinalMata: (id: string | null, tipo: TipoSinalMata, descricao: string, local: string, notas: string) => void;
  aoRemoverSinalMata: (sinalId: string) => void;
  aoLimparSinaisMata: () => void;
};

/**
 * Aba "Sobrevivência" extraída do ficha-client.
 * Estados de modais/formulários (recurso, sinal da mata, teste de viagem)
 * vivem aqui dentro; o pai só recebe os dados salvos via callbacks.
 */
export default function AbaSobrevivencia({
  cansaco,
  vitalidadeAtual,
  provisoes,
  recursos,
  sinaisMata,
  instinto,
  bonusSobrevivencia,
  aoMudarCansaco,
  aoMudarProvisoes,
  aoSalvarRecurso,
  aoRemoverRecurso,
  aoSalvarSinalMata,
  aoRemoverSinalMata,
  aoLimparSinaisMata,
}: AbaSobrevivenciaProps) {
  // ── Recursos pessoais: modal add/edit ──
  const [recursoModalId, setRecursoModalId] = useState<string | null>(null);
  const [recursoFormNome, setRecursoFormNome] = useState("");
  const [recursoFormQuantidade, setRecursoFormQuantidade] = useState(1);
  const [recursoFormUnidade, setRecursoFormUnidade] = useState("un");

  const aoAbrirAdicionarRecurso = () => {
    setRecursoFormNome("");
    setRecursoFormQuantidade(1);
    setRecursoFormUnidade("un");
    setRecursoModalId("novo");
  };

  const aoAbrirEditarRecurso = (recurso: RecursoSobrevivencia) => {
    setRecursoFormNome(recurso.nome);
    setRecursoFormQuantidade(recurso.quantidade);
    setRecursoFormUnidade(recurso.unidade);
    setRecursoModalId(recurso.id);
  };

  const aoFecharModalRecurso = () => {
    setRecursoModalId(null);
    setRecursoFormNome("");
    setRecursoFormQuantidade(1);
    setRecursoFormUnidade("un");
  };

  const salvarRecurso = () => {
    if (!recursoFormNome.trim()) return;
    aoSalvarRecurso(
      recursoModalId === "novo" ? null : recursoModalId,
      recursoFormNome.trim(),
      recursoFormQuantidade,
      recursoFormUnidade,
    );
    aoFecharModalRecurso();
  };

  // ── Teste de viagem/navegação ──
  const [resultadoViagem, setResultadoViagem] = useState<ResultadoViagem | null>(null);
  const [formViagemInstinto, setFormViagemInstinto] = useState(0);
  const [formViagemSobrevivencia, setFormViagemSobrevivencia] = useState(0);
  const [formViagemCD, setFormViagemCD] = useState(CD_VIAGEM_BASE);
  const [formViagemPerigoExtremo, setFormViagemPerigoExtremo] = useState(false);

  /** Rola o teste de viagem (3d6 + Instinto + Sobrevivência) e guarda o resultado. */
  const aoTestarViagem = () => {
    // Se o jogador não preencheu, usa os atributos da ficha
    const instintoTeste = formViagemInstinto > 0 ? formViagemInstinto : instinto;
    const totalSobrevivencia = formViagemSobrevivencia + bonusSobrevivencia;
    setResultadoViagem(testarViagem(instintoTeste, totalSobrevivencia, formViagemCD, formViagemPerigoExtremo));
  };

  const aoLimparResultadoViagem = () => {
    setResultadoViagem(null);
  };

  // ── Sinais da Mata: formulário ──
  const [sinalModalId, setSinalModalId] = useState<string | null>(null);
  const [sinalFormTipo, setSinalFormTipo] = useState<TipoSinalMata>("alerta");
  const [sinalFormDescricao, setSinalFormDescricao] = useState("");
  const [sinalFormLocal, setSinalFormLocal] = useState("");
  const [sinalFormNotas, setSinalFormNotas] = useState("");

  const aoAbrirAdicionarSinalMata = () => {
    setSinalFormTipo("alerta");
    setSinalFormDescricao("");
    setSinalFormLocal("");
    setSinalFormNotas("");
    setSinalModalId("novo");
  };

  const aoAbrirEditarSinalMata = (sinal: SinalMata) => {
    setSinalFormTipo(sinal.tipo);
    setSinalFormDescricao(sinal.descricao);
    setSinalFormLocal(sinal.local ?? "");
    setSinalFormNotas(sinal.notas ?? "");
    setSinalModalId(sinal.id);
  };

  const aoFecharModalSinalMata = () => {
    setSinalModalId(null);
    setSinalFormTipo("alerta");
    setSinalFormDescricao("");
    setSinalFormLocal("");
    setSinalFormNotas("");
  };

  const salvarSinalMata = () => {
    if (!sinalFormDescricao.trim()) return;
    aoSalvarSinalMata(
      sinalModalId === "novo" ? null : sinalModalId,
      sinalFormTipo,
      sinalFormDescricao.trim(),
      sinalFormLocal.trim(),
      sinalFormNotas.trim(),
    );
    aoFecharModalSinalMata();
  };

  return (
    <div className="space-y-4">
      {/* Desgaste (individual) */}
      <section className="rounded border border-borda bg-superficie/50 p-4 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="font-display text-lg font-semibold text-foreground">Desgaste</h3>
          <span
            className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold ${
              cansaco === 0 ? "bg-secondary/20 text-secondary-foreground" :
              cansaco === 1 ? "bg-accent/20 text-accent" :
              cansaco === 2 ? "bg-sangue/20 text-sangue" :
              "bg-sangue/30 text-sangue"
            }`}
          >
            {ROTULO_NIVEL_CANSSACO[cansaco]} ({cansaco}/{NIVEL_CANSSACO_MAXIMO})
          </span>
        </div>

        {/* Regra ativa do nível atual */}
        <div className="rounded bg-background p-3 border border-borda">
          <p className="text-sm text-foreground">{REGRA_NIVEL_CANSSACO[cansaco]}</p>
        </div>

        {/* Barra visual do desgaste (0–3) */}
        <div
          className="status-bar__track status-bar__track--tall"
          role="meter"
          aria-valuenow={cansaco}
          aria-valuemin={0}
          aria-valuemax={NIVEL_CANSSACO_MAXIMO}
          aria-label={`Desgaste: ${cansaco} de ${NIVEL_CANSSACO_MAXIMO}`}
        >
          <div
            className="status-bar__fill status-bar__fill--desgaste"
            style={{ width: `${(cansaco / NIVEL_CANSSACO_MAXIMO) * 100}%` }}
          />
        </div>

        {/* Controle de ajuste */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => aoMudarCansaco(-1)}
            disabled={cansaco <= 0}
            title="Reduzir Desgaste (descanso/recuperação)"
            className="rounded border border-borda w-9 h-9 text-lg font-medium text-secondary-foreground hover:bg-secondary/10 disabled:opacity-30 disabled:cursor-not-allowed"
          >
            −
          </button>
          <div className="flex items-center gap-1">
            {NIVEIS_CANSSACO.map((n) => (
              <button
                key={n}
                onClick={() => aoMudarCansaco(n - cansaco)}
                disabled={cansaco === n}
                className={`w-10 h-10 text-sm font-semibold rounded transition-colors ${
                  cansaco === n
                    ? "bg-secondary text-secondary-foreground border-secondary"
                    : "bg-background border-borda text-foreground hover:bg-secondary/10"
                }`}
                title={`Definir Desgaste = ${n} (${ROTULO_NIVEL_CANSSACO[n]})`}
              >
                {n}
              </button>
            ))}
          </div>
          <button
            onClick={() => aoMudarCansaco(1)}
            disabled={cansaco >= NIVEL_CANSSACO_MAXIMO}
            title="Aumentar Desgaste (fadiga/fome/sede)"
            className="rounded border border-borda w-9 h-9 text-lg font-medium text-secondary-foreground hover:bg-secondary/10 disabled:opacity-30 disabled:cursor-not-allowed"
          >
            +
          </button>
          <span className="text-xs text-muted ml-2">Intervalo inteiro [0, 3]</span>
        </div>

        {/* Alertas específicos do nível */}
        {cansaco === 3 && (
          <div className="rounded border border-sangue/50 bg-sangue/10 p-3 space-y-1">
            <p className="font-medium text-sangue">⚠ Debilitado</p>
            <p className="text-sm text-sangue/80">
              Vitalidade atual drenou 1 ponto na transição para este nível (piso 0).
              A perda não se reaplica enquanto permanecer no nível 3.
            </p>
            <p className="text-xs text-sangue/60">
              Vitalidade atual: <strong>{vitalidadeAtual}</strong> /
              {vitalidadeAtual > 0 ? "pode sofrer mais drenagem" : "piso atingido"}
            </p>
          </div>
        )}
        {cansaco === 2 && (
          <div className="rounded border border-sangue/30 bg-sangue/5 p-3">
            <p className="text-sm text-sangue/90">
              Penalidade ativa: <strong>−{PENALIDADE_NIVEL_2}</strong> em testes físicos ou de concentração
              relacionados à causa do desgaste (a critério do Mestre).
            </p>
          </div>
        )}
        {cansaco === 1 && (
          <div className="rounded border border-amarelo/30 bg-amarelo/5 p-3">
            <p className="text-sm text-amarelo/90">
              Sinais narrativos ativos: fadiga, fome, frio ou sede aparentes.
              Nenhum efeito mecânico direto, mas o Mestre pode pedir testes.
            </p>
          </div>
        )}
      </section>

      {/* Provisões (reserva compartilhada do grupo) */}
      <section className="rounded border border-borda bg-superficie/50 p-4 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="font-display text-lg font-semibold text-foreground">Provisões do Grupo</h3>
          <span
            className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold ${
              provisoes === "abundantes" ? "bg-secondary/20 text-secondary-foreground" :
              provisoes === "baixas" ? "bg-accent/20 text-accent" :
              "bg-sangue/30 text-sangue"
            }`}
          >
            {ROTULO_PROVISOES[provisoes]}
          </span>
        </div>

        {/* Regra de consumo/viagem */}
        <div className="rounded bg-background p-3 border border-borda">
          <p className="text-sm text-foreground">{REGRA_PROVISOES[provisoes]}</p>
        </div>

        {/* Seletor de estado */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted">Estado da reserva:</span>
          {ESTADOS_PROVISOES.map((e) => (
            <button
              key={e}
              onClick={() => aoMudarProvisoes(e)}
              disabled={provisoes === e}
              className={`rounded border px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors ${
                provisoes === e
                  ? "bg-secondary border-secondary text-secondary-foreground"
                  : "border-borda bg-background text-foreground hover:border-secondary hover:text-secondary-foreground"
              }`}
            >
              {ROTULO_PROVISOES[e]}
            </button>
          ))}
        </div>

        {/* Alerta de risco ativo */}
        {provisoesEmRisco(provisoes) && (
          <div className="rounded border border-sangue/50 bg-sangue/10 p-3 space-y-1">
            <p className="font-medium text-sangue">⚠ Provisões Esgotadas — Risco de Desgaste</p>
            <p className="text-sm text-sangue/80">
              Ao fim de cada dia de viagem <strong>TODOS</strong> os personagens sobem
              automaticamente 1 nível de Desgaste (fadiga/fome/sede). Recupere com
              reabastecimento e descanso.
            </p>
          </div>
        )}
      </section>

      {/* Recursos individuais de sobrevivência (mantido para itens pessoais) */}
      <section className="rounded border border-borda bg-superficie/50 p-4 space-y-3">
        <h4 className="font-display text-md font-semibold text-foreground border-b border-borda pb-2">
          Recursos Pessoais (comida, água, bandagens, etc.)
        </h4>
        {recursos.length === 0 ? (
          <p className="text-sm text-muted text-center py-4">Nenhum recurso pessoal cadastrado.</p>
        ) : (
          <ul className="space-y-2">
            {recursos.map((r) => (
              <li key={r.id} className="flex items-center justify-between rounded border border-borda bg-background p-3">
                <div className="flex-1 min-w-0">
                  <span className="font-medium text-secondary-foreground truncate">{r.nome}</span>
                  <div className="text-sm text-muted mt-0.5">{r.quantidade} {r.unidade}</div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => aoAbrirEditarRecurso(r)}
                    className="rounded border border-borda w-7 h-7 text-sm font-medium text-foreground hover:bg-secondary/10 disabled:opacity-30"
                    title="Editar recurso"
                  >
                    ✎
                  </button>
                  <button
                    onClick={() => aoRemoverRecurso(r.id)}
                    className="rounded border border-sangue/30 w-7 h-7 text-sm font-medium text-sangue hover:bg-sangue/10 disabled:opacity-30"
                    title="Remover recurso"
                  >
                    ✕
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
        {/* Cadastrar recurso */}
        <button
          id="botao-cadastrar-recurso"
          className="w-full rounded border border-primary px-3 py-2 text-sm text-primary hover:bg-primary/10 disabled:opacity-50"
          onClick={aoAbrirAdicionarRecurso}
          aria-label="Cadastrar novo recurso pessoal"
        >
          + Cadastrar recurso
        </button>

        {/* Modal Adicionar/Editar Recurso — componente centralizado (portal, trap de foco, Escape/backdrop) */}
        <Modal
          aberto={!!recursoModalId}
          titulo={recursoModalId === "novo" ? "Adicionar Recurso Pessoal" : "Editar Recurso Pessoal"}
          onFechar={aoFecharModalRecurso}
        >
          <div className="space-y-3">
            <label className="block text-sm">
              <span className="text-muted">Nome *</span>
              <input
                value={recursoFormNome}
                onChange={(e) => setRecursoFormNome(e.target.value)}
                required
                maxLength={60}
                className="mt-1 w-full rounded border border-borda bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted/50 focus:border-primary focus:outline-none"
              />
            </label>
            <div className="grid grid-cols-[1fr_80px] gap-2">
              <label className="block text-sm">
                <span className="text-muted">Quantidade *</span>
                <input
                  type="number"
                  value={recursoFormQuantidade}
                  onChange={(e) => setRecursoFormQuantidade(Math.max(1, Number(e.target.value) || 1))}
                  min={1}
                  className="mt-1 w-full rounded border border-borda bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
                />
              </label>
              <label className="block text-sm">
                <span className="text-muted">Unidade</span>
                <select
                  value={recursoFormUnidade}
                  onChange={(e) => setRecursoFormUnidade(e.target.value)}
                  className="mt-1 w-full rounded border border-borda bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
                >
                  <option value="un">un</option>
                  <option value="kg">kg</option>
                  <option value="L">L</option>
                  <option value="dia">dia</option>
                </select>
              </label>
            </div>
          </div>
          <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-borda">
            <button
              type="button"
              onClick={aoFecharModalRecurso}
              className="rounded border border-borda px-3 py-2 text-sm text-foreground hover:bg-background transition-colors"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={salvarRecurso}
              disabled={!recursoFormNome.trim()}
              className="rounded border border-primary px-3 py-2 text-sm font-medium text-primary hover:bg-primary/10 disabled:opacity-50"
            >
              {recursoModalId === "novo" ? "Adicionar" : "Salvar"}
            </button>
          </div>
        </Modal>
      </section>

      {/* Teste de Viagem/Navegação (3d6 + Instinto + Sobrevivência) */}
      <section className="rounded border border-borda bg-superficie/50 p-4 space-y-3">
        <h4 className="font-display text-md font-semibold text-foreground border-b border-borda pb-2">
          Teste de Viagem / Navegação
        </h4>
        <p className="text-xs text-muted">
          Use quando há incerteza, perigo ou decisão relevante na travessia. 3d6 + Instinto + Sobrevivência.
          CD base {CD_VIAGEM_BASE}. Sucesso &ge; CD; Complicacao CD-3 a CD-1; Falha &lt; CD-3.
          Perigo extremo ativa &quot;Escolha Dificil&quot; em total &ge; {CD_ESCOLHA_DIFICIL}.
        </p>

        {/* Formulário rápido (usa atributos da ficha se vazio) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <label className="block text-sm">
            <span className="text-muted">Instinto (0–5)</span>
            <input
              type="number"
              min="0"
              max="5"
              value={formViagemInstinto}
              onChange={(e) => setFormViagemInstinto(Math.max(0, Math.min(5, Number(e.target.value) || 0)))}
              placeholder={`Ficha: ${instinto}`}
              className="mt-1 w-full rounded border border-borda bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
            />
          </label>
          <label className="block text-sm">
            <span className="text-muted">Sobrevivência (bônus extra)</span>
            <input
              type="number"
              min="-2"
              max="5"
              value={formViagemSobrevivencia}
              onChange={(e) => setFormViagemSobrevivencia(Math.max(-2, Math.min(5, Number(e.target.value) || 0)))}
              placeholder={`Perícia: +${bonusSobrevivencia}`}
              className="mt-1 w-full rounded border border-borda bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
            />
          </label>
          <label className="block text-sm">
            <span className="text-muted">CD (base {CD_VIAGEM_BASE})</span>
            <input
              type="number"
              min="6"
              max="20"
              value={formViagemCD}
              onChange={(e) => setFormViagemCD(Math.max(6, Math.min(20, Number(e.target.value) || CD_VIAGEM_BASE)))}
              className="mt-1 w-full rounded border border-borda bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
            />
          </label>
          <label className="block text-sm flex items-end">
            <input
              type="checkbox"
              checked={formViagemPerigoExtremo}
              onChange={(e) => setFormViagemPerigoExtremo(e.target.checked)}
              className="w-4 h-4 mr-2 rounded border-borda text-primary focus:ring-primary"
            />
            <span className="text-muted">Perigo extremo</span>
          </label>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={aoTestarViagem}
            className="rounded border border-primary bg-primary/10 px-4 py-2 text-sm font-medium text-primary hover:bg-primary/20 transition-colors"
          >
            Rolar Teste de Viagem (3d6)
          </button>
          {resultadoViagem && (
            <button
              type="button"
              onClick={aoLimparResultadoViagem}
              className="rounded border border-borda px-3 py-2 text-sm text-muted hover:bg-borda/50 transition-colors"
            >
              Limpar
            </button>
          )}
        </div>

        {/* Resultado do teste */}
        {resultadoViagem && (
          <div
            className={`rounded border p-3 space-y-1.5 ${
              resultadoViagem.resultado === "sucesso" ? "border-secondary/50 bg-secondary/10" :
              resultadoViagem.resultado === "complicacao" ? "border-accent/50 bg-accent/10" :
              resultadoViagem.resultado === "escolha-dificil" ? "border-primary/50 bg-primary/10" :
              "border-sangue/50 bg-sangue/10"
            }`}
          >
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className={`font-semibold ${resultadoViagem.resultado === "sucesso" ? "text-secondary-foreground" : resultadoViagem.resultado === "complicacao" ? "text-accent" : resultadoViagem.resultado === "escolha-dificil" ? "text-primary" : "text-sangue"}`}>
                {ROTULO_RESULTADO_VIAGEM[resultadoViagem.resultado]}
              </span>
              <span className="font-mono text-lg text-foreground">
                Total: {resultadoViagem.total} (3d6: {resultadoViagem.somaDados} + bônus: {resultadoViagem.bonus})
              </span>
            </div>
            <p className="text-sm text-foreground">{resultadoViagem.descricao}</p>
            {resultadoViagem.resultado === "escolha-dificil" && (
              <p className="text-xs text-primary/80 font-medium">
                ⚠ O Mestre deve apresentar duas opções ruins; o grupo escolhe uma.
              </p>
            )}
          </div>
        )}
      </section>

      {/* Sinais da Mata */}
      <section className="rounded border border-borda bg-superficie/50 p-4 space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h4 className="font-display text-md font-semibold text-foreground">Sinais da Mata</h4>
          <button
            type="button"
            id="botao-adicionar-sinal"
            onClick={aoAbrirAdicionarSinalMata}
            className="rounded border border-primary px-3 py-1.5 text-xs font-medium text-primary hover:bg-primary/10 transition-colors"
          >
            + Adicionar Sinal
          </button>
        </div>
        <p className="text-xs text-muted">{REGRA_GERAL_SINAIS_MATA}</p>

        {/* Lista de sinais agrupados por tipo */}
        {(sinaisMata?.length ?? 0) > 0 ? (
          <div className="space-y-3">
            {TIPOS_SINAL_MATA.map((tipo) => {
              const sinaisDoTipo = sinaisMataPorTipo(sinaisMata ?? [])[tipo];
              if (sinaisDoTipo.length === 0) return null;
              return (
                <details key={tipo} className="group rounded border border-borda bg-background p-3">
                  <summary className="cursor-pointer flex items-center gap-2 font-medium text-secondary-foreground">
                    <span>{ROTULO_TIPO_SINAL_MATA[tipo]}</span>
                    <span className="text-xs px-2 py-0.5 rounded border border-borda bg-superficie text-muted">{sinaisDoTipo.length}</span>
                  </summary>
                  <ul className="mt-2 space-y-2">
                    {sinaisDoTipo.map((sinal) => (
                      <li key={sinal.id} className="rounded border border-borda/50 bg-superficie/30 p-3 space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm text-foreground flex-1">{sinal.descricao}</p>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              onClick={() => aoAbrirEditarSinalMata(sinal)}
                              className="rounded border border-borda w-7 h-7 text-sm font-medium text-foreground hover:bg-secondary/10 disabled:opacity-30"
                              title="Editar sinal"
                            >
                              ✎
                            </button>
                            <button
                              onClick={() => aoRemoverSinalMata(sinal.id)}
                              className="rounded border border-sangue/30 w-7 h-7 text-sm font-medium text-sangue hover:bg-sangue/10 disabled:opacity-30"
                              title="Remover sinal"
                            >
                              ✕
                            </button>
                          </div>
                        </div>
                        {sinal.local && (
                          <p className="text-xs text-muted flex items-center gap-1"><MapPinIcon aria-hidden="true" className="size-3" /> {sinal.local}</p>
                        )}
                        {sinal.notas && (
                          <p className="text-xs text-muted/80 italic flex items-center gap-1"><SparklesIcon aria-hidden="true" className="size-3" /> {sinal.notas}</p>
                        )}
                        <p className="text-xs text-muted/60">
                          Observado: {new Date(sinal.observadoEm).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}
                        </p>
                      </li>
                    ))}
                  </ul>
                </details>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-muted text-center py-4">Nenhum Sinal da Mata registrado.</p>
        )}

        {(sinaisMata?.length ?? 0) > 0 && (
          <button
            type="button"
            onClick={aoLimparSinaisMata}
            className="w-full rounded border border-sangue/40 bg-sangue/10 px-3 py-2 text-sm font-medium text-sangue hover:bg-sangue/20 transition-colors"
          >
            Limpar todos os Sinais da Mata
          </button>
        )}

        {/* Modal Adicionar/Editar Sinal da Mata — componente centralizado (portal, trap de foco, Escape/backdrop) */}
        <Modal
          aberto={!!sinalModalId}
          titulo={sinalModalId === "novo" ? "Adicionar Sinal da Mata" : "Editar Sinal da Mata"}
          onFechar={aoFecharModalSinalMata}
        >
          <div className="space-y-3">
            <label className="block text-sm">
              <span className="text-muted">Tipo *</span>
              <select
                value={sinalFormTipo}
                onChange={(e) => setSinalFormTipo(e.target.value as TipoSinalMata)}
                className="mt-1 w-full rounded border border-borda bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
              >
                {TIPOS_SINAL_MATA.map((t) => (
                  <option key={t} value={t}>{ROTULO_TIPO_SINAL_MATA[t]}</option>
                ))}
              </select>
            </label>
            <label className="block text-sm">
              <span className="text-muted">Descrição *</span>
              <textarea
                value={sinalFormDescricao}
                onChange={(e) => setSinalFormDescricao(e.target.value)}
                required
                maxLength={300}
                rows={3}
                className="mt-1 w-full rounded border border-borda bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted/50 focus:border-primary focus:outline-none resize-none"
                placeholder="Ex.: Fauna silencia de repente; cheiro de ozônio no ar; raízes formam setas naturais..."
              />
            </label>
            <label className="block text-sm">
              <span className="text-muted">Local (opcional)</span>
              <input
                value={sinalFormLocal}
                onChange={(e) => setSinalFormLocal(e.target.value)}
                maxLength={60}
                className="mt-1 w-full rounded border border-borda bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted/50 focus:border-primary focus:outline-none"
                placeholder="Ex.: trilha norte, clareira do carvalho, beira do rio"
              />
            </label>
            <label className="block text-sm">
              <span className="text-muted">Notas / Interpretação (opcional)</span>
              <textarea
                value={sinalFormNotas}
                onChange={(e) => setSinalFormNotas(e.target.value)}
                maxLength={300}
                rows={2}
                className="mt-1 w-full rounded border border-borda bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted/50 focus:border-primary focus:outline-none resize-none"
                placeholder="O que o grupo deduziu, ações tomadas, presságio sentido..."
              />
            </label>
          </div>
          <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-borda">
            <button
              type="button"
              onClick={aoFecharModalSinalMata}
              className="rounded border border-borda px-3 py-2 text-sm text-foreground hover:bg-background transition-colors"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={salvarSinalMata}
              disabled={!sinalFormDescricao.trim()}
              className="rounded border border-primary px-3 py-2 text-sm font-medium text-primary hover:bg-primary/10 disabled:opacity-50"
            >
              {sinalModalId === "novo" ? "Adicionar" : "Salvar"}
            </button>
          </div>
        </Modal>

        {/* Exemplos canônicos para inspiração do Mestre (colapsável) */}
        <details className="rounded border border-borda/50 bg-superficie/30 p-3">
          <summary className="cursor-pointer text-sm font-medium text-secondary-foreground">
            Exemplos canônicos por tipo (inspiração para o Mestre)
          </summary>
          <div className="mt-2 space-y-3 text-xs text-muted">
            {TIPOS_SINAL_MATA.map((tipo) => (
              <div key={tipo} className="space-y-1">
                <p className="font-medium text-foreground">{ROTULO_TIPO_SINAL_MATA[tipo]}</p>
                <ul className="list-disc list-inside space-y-0.5 ml-4">
                  {EXEMPLOS_SINAIS_MATA[tipo].map((ex, i) => (
                    <li key={i} className="text-muted/80">{ex}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </details>
      </section>
    </div>
  );
}
