"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth/react";
import { useFichas } from "@/lib/fichas/react";
import type { StatusSincronizacao } from "@/lib/fichas/persistencia";
import {
  BONUS_MAXIMO,
  PERICIA_FAVORECIDA,
  ROTULO_BONUS,
  estadoDistribuicao,
  limitarBonus,
  rotuloAtributoPericia,
  rotuloCalculoPericia,
  totalPericia,
} from "@/domain/pericias";
import {
  CATEGORIAS,
  CATEGORIAS_DO_CATALOGO,
  PENALIDADE_SOBRECARGA,
  ROTULO_CATEGORIA,
  adicionarItemManual,
  comprarItem,
  estadoCarga,
  itensPorCategoria,
  rotuloCarga,
} from "@/domain/equipamentos";
import type { CategoriaEquipamento, ItemCatalogo } from "@/domain/equipamentos";
import {
  ESTADOS_PROVISOES,
  limitarCansaco,
  mudarCansaco,
  NIVEIS_CANSSACO,
  NIVEL_CANSSACO_MAXIMO,
  PENALIDADE_NIVEL_2,
  PROVISOES_INICIAIS,
  REGRA_NIVEL_CANSSACO,
  REGRA_PROVISOES,
  ROTULO_NIVEL_CANSSACO,
  ROTULO_PROVISOES,
  provisoesEmRisco,
} from "@/domain/sobrevivencia";
import type { EstadoProvisoes, NivelCansaco } from "@/domain/sobrevivencia";
import {
  alternarCondicao,
  condicoesAtivas,
  condicoesPorGrupo,
  definirDuracao,
  definicaoCondicao,
  REGRA_GERAL_PENALIDADES,
  ROTULO_GRUPO_CONDICAO,
} from "@/domain/condicoes";
import type { CondicaoId } from "@/domain/condicoes";
import {
  CATALOGO_RITUAIS,
  conjurarRitual,
  garantirRituais,
  alternarUsadoNaCena,
  marcarUsadoNaCena,
  quantosUsadosNaCena,
  resetarUsadosNaCena,
  rituaisDaTradicao,
  ROTULO_TRADICAO,
  TRADICOES,
} from "@/domain/rituais";
import { CLASSES, ROTULO_CLASSE } from "@/domain/ficha";
import type { Ficha, Classe } from "@/domain/ficha";
import type { Atributos } from "@/domain/atributos";

/** Abas disponíveis na ficha. */
const ABAS = [
  { id: "personagem", label: "Personagem & Atributos" },
  { id: "pericias", label: "Perícias" },
  { id: "equipamentos", label: "Equipamentos" },
  { id: "sobrevivencia", label: "Sobrevivência" },
  { id: "condicoes", label: "Condições" },
  { id: "rituais", label: "Rituais" },
] as const;

type AbaId = (typeof ABAS)[number]["id"];

export default function FichaClient() {
  const params = useParams();
  const router = useRouter();
  const { sessao } = useAuth();
  const { fichas, carregando: carregandoLista, obter, salvar, statusSync, getStatusSync, forcarSync } = useFichas();

  const fichaId = params.id as string;
  const [ficha, setFicha] = useState<Ficha | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [abaAtiva, setAbaAtiva] = useState<AbaId>("personagem");
  const [editando, setEditando] = useState(false);
  // Status de sincronização da ficha atual (do useFichas)
  const statusSyncAtual: StatusSincronizacao = fichaId ? getStatusSync(fichaId) : "sincronizado";

  // Estados de formulário para edição
  const [formNome, setFormNome] = useState("");
  const [formClasse, setFormClasse] = useState<Classe | null>(null);
  const [formRetratoUrl, setFormRetratoUrl] = useState("");
  const [formRetratoAlt, setFormRetratoAlt] = useState("");
  const [formUm, setFormUm] = useState(0);
  const [formAtributos, setFormAtributos] = useState<Atributos>({ corpo: 0, instinto: 0, saber: 0, vontade: 0 });

  // ── Equipamentos: estados de feedback e formulário de item personalizado ──
  /** Mensagem de feedback de compra (sucesso/erro), limpa ao tentar de novo. */
  const [mensagemCompra, setMensagemCompra] = useState<{ tipo: "sucesso" | "erro"; texto: string } | null>(null);
  const [customNome, setCustomNome] = useState("");
  const [customCategoria, setCustomCategoria] = useState<CategoriaEquipamento>("personalizado");
  const [customCusto, setCustomCusto] = useState(0);
  const [customSlots, setCustomSlots] = useState(1);
  const [customDesc, setCustomDesc] = useState("");
  const [customQtd, setCustomQtd] = useState(1);

  // Rituais: filtro "ver todas as tradições" e aviso de conjuração bloqueada
  const [verTodasTradicoes, setVerTodasTradicoes] = useState(false);
  const [avisoRitual, setAvisoRitual] = useState<string | null>(null);

  // Carrega a ficha ao montar ou quando fichaId mudar
  useEffect(() => {
    if (!sessao) {
      router.replace("/login");
      return;
    }
    const carregar = async () => {
      setCarregando(true);
      setErro(null);
      try {
        const data = await obter(fichaId);
        if (data) {
          setFicha(data);
          // Inicializa formulário
          setFormNome(data.nome);
          setFormClasse(data.classe);
          setFormRetratoUrl(data.retrato?.url ?? "");
          setFormRetratoAlt(data.retrato?.alt ?? "");
          setFormUm(data.um);
          setFormAtributos(data.atributos);
        } else {
          setErro("Ficha não encontrada.");
        }
      } catch (e) {
        setErro(e instanceof Error ? e.message : "Erro ao carregar ficha.");
      } finally {
        setCarregando(false);
      }
    };
    carregar();
  }, [fichaId, sessao, obter]);

  // Auto-save ao alterar campos do formulário (fora do modo edição, persiste no localStorage e debounced no Firestore)
  const aoMudarCampo = useCallback((atualizacao: Partial<Ficha>) => {
    if (!ficha) return;
    const fichaAtualizada: Ficha = { ...ficha, ...atualizacao, atualizadaEm: new Date().toISOString() };
    setFicha(fichaAtualizada);
    salvar(fichaAtualizada); // debounced auto-save
  }, [ficha, salvar]);

  if (!sessao) return null; // redirecionamento tratado no useEffect

  // Recalcula status máximos baseados nos atributos do formulário
  const statusMaximos = {
    vitalidade: 8 * formAtributos.corpo,
    seiva: 3 + formAtributos.saber + formAtributos.vontade,
    sanidade: 8 * formAtributos.vontade,
  };

  const statusAtuais = ficha?.statusAtuais ?? { vitalidade: 0, seiva: 0, sanidade: 0 };

  const aoVoltar = () => router.push("/fichas");

  const aoAlternarEdicao = () => {
    if (!editando) {
      // Entrando em edição - sincroniza com dados atuais
      if (ficha) {
        setFormNome(ficha.nome);
        setFormClasse(ficha.classe);
        setFormRetratoUrl(ficha.retrato?.url ?? "");
        setFormRetratoAlt(ficha.retrato?.alt ?? "");
        setFormUm(ficha.um);
        setFormAtributos(ficha.atributos);
      }
    } else {
      // Saindo da edição sem salvar - reseta para dados salvos
      if (ficha) {
        setFormNome(ficha.nome);
        setFormClasse(ficha.classe);
        setFormRetratoUrl(ficha.retrato?.url ?? "");
        setFormRetratoAlt(ficha.retrato?.alt ?? "");
        setFormUm(ficha.um);
        setFormAtributos(ficha.atributos);
      }
    }
    setEditando((e) => !e);
  };

  const aoSalvar = async () => {
    if (!ficha) return;
    setSalvando(true);
    setErro(null);
    try {
      const fichaAtualizada: Ficha = {
        ...ficha,
        nome: formNome,
        classe: formClasse,
        retrato: formRetratoUrl ? { url: formRetratoUrl, alt: formRetratoAlt || formNome } : null,
        um: formUm,
        atributos: formAtributos,
        // Trocou a classe/tradição? Reinicia os rituais para a nova tradição.
        rituais: formClasse !== ficha.classe
          ? garantirRituais(ficha.rituais, formClasse)
          : ficha.rituais,
        // Recalcula status máximos; mantém atuais se não excederem
        statusAtuais: {
          vitalidade: Math.min(ficha.statusAtuais.vitalidade, statusMaximos.vitalidade),
          seiva: Math.min(ficha.statusAtuais.seiva, statusMaximos.seiva),
          sanidade: Math.min(ficha.statusAtuais.sanidade, statusMaximos.sanidade),
        },
        atualizadaEm: new Date().toISOString(),
      };
      // Força sync imediato (ignora debounce)
      await forcarSync(fichaId);
      setFicha(fichaAtualizada);
      setEditando(false);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao salvar ficha.");
    } finally {
      setSalvando(false);
    }
  };

  const aoMudarAtributo = (atributo: keyof Atributos, delta: number) => {
    const novosAtributos = { ...formAtributos, [atributo]: Math.max(0, Math.min(5, formAtributos[atributo] + delta)) };
    setFormAtributos(novosAtributos);
    if (editando) {
      // Em edição: só atualiza form; persiste ao clicar "Salvar alterações"
    } else {
      // Fora de edição: auto-save imediato
      aoMudarCampo({ atributos: novosAtributos });
    }
  };

  const aoMudarStatusAtual = (status: keyof typeof statusAtuais, delta: number) => {
    if (!ficha) return;
    const maximo = status === "vitalidade" ? statusMaximos.vitalidade
      : status === "seiva" ? statusMaximos.seiva
      : statusMaximos.sanidade;
    const novoValor = Math.max(0, Math.min(maximo, (ficha.statusAtuais[status] ?? 0) + delta));
    aoMudarCampo({ statusAtuais: { ...ficha.statusAtuais, [status]: novoValor } });
  };

  /** Atributos em vigor: os do formulário durante a edição, os salvos fora dela. */
  const atributosEmVigor: Atributos = editando
    ? formAtributos
    : ficha?.atributos ?? { corpo: 0, instinto: 0, saber: 0, vontade: 0 };

  /** Classe em vigor: a do formulário durante a edição, a salva fora dela. */
  const classeEmVigor: Classe | null = editando ? formClasse : ficha?.classe ?? null;

  /** Id da perícia favorecida da classe atual (null quando sem classe). */
  const idPericiaFavorecida = classeEmVigor ? PERICIA_FAVORECIDA[classeEmVigor] : null;

  /** Ajusta o bônus de treinamento (0–2) de uma perícia na ficha local. Auto-save fora de edição. */
  const aoMudarBonus = (periciaId: string, delta: number) => {
    if (!ficha) return;
    const periciasAtualizadas = ficha.pericias.map((p) =>
      p.id === periciaId ? { ...p, bonus: limitarBonus(p.bonus + delta) } : p,
    );
    if (editando) {
      setFicha((atual) => atual ? { ...atual, pericias: periciasAtualizadas } : null);
    } else {
      aoMudarCampo({ pericias: periciasAtualizadas });
    }
  };

  // ── Equipamentos: saldo, inventário, catálogo ───────────────────────

  /** Saldo em vigor (ficha.um; já reflete compras/ajustes locais). */
  const saldoEmVigor = ficha?.um ?? 0;

  /**
   * Ajusta o saldo (compras ou ajuste manual do Mestre/jogador).
   * Sincroniza `ficha.um` e, se em edição, também `formUm` para não divergir no salvar.
   */
  const aoMudarSaldo = (novoSaldo: number) => {
    const seguro = Math.max(0, novoSaldo);
    if (editando) {
      setFicha((atual) => atual ? { ...atual, um: seguro } : null);
      setFormUm(seguro);
    } else {
      aoMudarCampo({ um: seguro });
    }
  };

  /** Remove um item do inventário (recálcula carga imediatamente). */
  const aoRemoverItem = (itemId: string) => {
    if (!ficha) return;
    const equipamentosAtualizados = ficha.equipamentos.filter((e) => e.id !== itemId);
    if (editando) {
      setFicha((atual) => atual ? { ...atual, equipamentos: equipamentosAtualizados } : null);
    } else {
      aoMudarCampo({ equipamentos: equipamentosAtualizados });
    }
  };

  /** Altera a quantidade de um item do inventário (mínimo 1; ≤0 remove). */
  const aoMudarQuantidade = (itemId: string, delta: number) => {
    if (!ficha) return;
    const equipamentosAtualizados = ficha.equipamentos.map((e) => {
      if (e.id !== itemId) return e;
      const novaQtd = Math.max(1, e.quantidade + delta);
      return { ...e, quantidade: novaQtd };
    });
    if (editando) {
      setFicha((atual) => atual ? { ...atual, equipamentos: equipamentosAtualizados } : null);
    } else {
      aoMudarCampo({ equipamentos: equipamentosAtualizados });
    }
  };

  /** Alterna `equipado` (somente em edição). */
  const aoAlternarEquipado = (itemId: string) => {
    if (!editando || !ficha) return;
    const equipamentosAtualizados = ficha.equipamentos.map((e) =>
      e.id === itemId ? { ...e, equipado: !e.equipado } : e,
    );
    setFicha((atual) => atual ? { ...atual, equipamentos: equipamentosAtualizados } : null);
  };

  /** Tenta comprar um item do catálogo; mostra mensagem de sucesso/erro. */
  const aoComprarDoCatalogo = (item: ItemCatalogo) => {
    if (!ficha) return;
    setMensagemCompra(null); // limpa anterior
    const resultado = comprarItem(ficha.um, ficha.equipamentos, {
      nome: item.nome,
      categoria: item.categoria,
      custoUM: item.custoUM,
      slots: item.slots,
      descricao: item.descricao,
    });
    if (resultado.ok) {
      if (editando) {
        setFicha((atual) => atual ? { ...atual, um: resultado.saldoUM, equipamentos: resultado.inventario } : null);
        setFormUm(resultado.saldoUM);
      } else {
        aoMudarCampo({ um: resultado.saldoUM, equipamentos: resultado.inventario });
      }
      setMensagemCompra({ tipo: "sucesso", texto: `Comprou ${item.nome} (−${item.custoUM} UM).` });
    } else {
      setMensagemCompra({ tipo: "erro", texto: resultado.motivo });
    }
  };

  /** Adiciona item personalizado diretamente ao inventário (sem custo). */
  const aoAdicionarPersonalizado = () => {
    if (!ficha || !customNome.trim()) return;
    const equipamentosAtualizados = adicionarItemManual(ficha.equipamentos, {
      nome: customNome.trim(),
      categoria: customCategoria,
      custoUM: customCusto,
      slots: customSlots,
      descricao: customDesc.trim() || undefined,
    }, customQtd);
    if (editando) {
      setFicha((atual) => atual ? { ...atual, equipamentos: equipamentosAtualizados } : null);
    } else {
      aoMudarCampo({ equipamentos: equipamentosAtualizados });
    }
    // Limpa formulário
    setCustomNome(""); setCustomCusto(0); setCustomSlots(1); setCustomDesc(""); setCustomQtd(1);
  };

  // ── Sobrevivência: Cansaço e Provisões ────────────────────────────────

  /** Muda o Cansaço (±1 ou ±2) aplicando a regra de drenagem ao atingir nível 3. */
  const aoMudarCansaco = (delta: number) => {
    if (!ficha) return;
    const { cansaco, vitalidade, drenouVitalidade } = mudarCansaco(
      ficha.cansaco,
      ficha.statusAtuais.vitalidade,
      delta,
    );
    if (editando) {
      setFicha((atual) => atual ? {
        ...atual,
        cansaco,
        statusAtuais: { ...atual.statusAtuais, vitalidade },
      } : null);
    } else {
      aoMudarCampo({ cansaco, statusAtuais: { ...ficha.statusAtuais, vitalidade } });
    }
    if (drenouVitalidade) {
      // Feedback opcional: pode adicionar toast/log se quiser
    }
  };

  /** Troca o estado da reserva compartilhada de provisões. */
  const aoMudarProvisoes = (novo: EstadoProvisoes) => {
    if (editando) {
      setFicha((atual) => atual ? { ...atual, provisoes: novo } : null);
    } else {
      aoMudarCampo({ provisoes: novo });
    }
  };

  // ── Condições: toggles e durações (rastreamento ao vivo) ──────────────

  /** Liga/desliga uma condição (auto-save fora de edição). */
  const aoAlternarCondicao = (id: CondicaoId, ativa: boolean) => {
    if (!ficha) return;
    const condicoesAtualizadas = alternarCondicao(ficha.condicoes, id, ativa);
    if (editando) {
      setFicha((atual) => atual ? { ...atual, condicoes: condicoesAtualizadas } : null);
    } else {
      aoMudarCampo({ condicoes: condicoesAtualizadas });
    }
  };

  /** Define a duração anotada de uma condição ("3 rodadas", "1 cena"…). */
  const aoMudarDuracaoCondicao = (id: CondicaoId, duracao: string) => {
    if (!ficha) return;
    const condicoesAtualizadas = definirDuracao(ficha.condicoes, id, duracao);
    if (editando) {
      setFicha((atual) => atual ? { ...atual, condicoes: condicoesAtualizadas } : null);
    } else {
      aoMudarCampo({ condicoes: condicoesAtualizadas });
    }
  };

  // ── Rituais: conjurar e indicador "usado na cena" ─────────────────────

  /** Conjura um ritual: valida Seiva, deduz (piso 0) e marca "usado na cena". */
  const aoConjurarRitual = (ritualId: string) => {
    if (!ficha) return;
    const seivaAtual = ficha.statusAtuais.seiva;
    const resultado = conjurarRitual(ritualId, seivaAtual);
    if (!resultado.sucesso) {
      // Bloqueia a conjuração e mostra aviso explícito.
      setAvisoRitual(resultado.aviso ?? "Não foi possível conjurar o ritual.");
      return;
    }
    setAvisoRitual(null);
    const fichaAtualizada = {
      ...ficha,
      statusAtuais: { ...ficha.statusAtuais, seiva: resultado.seivaResultante },
      rituais: marcarUsadoNaCena(ficha.rituais, ritualId),
    };
    if (editando) {
      setFicha(fichaAtualizada);
    } else {
      aoMudarCampo(fichaAtualizada);
    }
  };

  /** Alterna manualmente o indicador "usado na cena" de um ritual. */
  const aoAlternarUsadoNaCena = (ritualId: string) => {
    setAvisoRitual(null);
    if (!ficha) return;
    const fichaAtualizada = { ...ficha, rituais: alternarUsadoNaCena(ficha.rituais, ritualId) };
    if (editando) {
      setFicha(fichaAtualizada);
    } else {
      aoMudarCampo(fichaAtualizada);
    }
  };

  /** Encerra a cena: limpa todos os indicadores "usado na cena". */
  const aoEncerrarCena = () => {
    if (!ficha) return;
    const fichaAtualizada = { ...ficha, rituais: resetarUsadosNaCena(ficha.rituais) };
    if (editando) {
      setFicha(fichaAtualizada);
    } else {
      aoMudarCampo(fichaAtualizada);
    }
  };

  /** Estado de carga derivado (sempre sincronizado com o inventário). */
  const carga = estadoCarga(ficha?.equipamentos ?? []);

  const renderAba = () => {
    if (!ficha) return null;

    switch (abaAtiva) {
      case "personagem": return (
        <div className="space-y-6">
          {/* Atributos */}
          <section>
            <h3 className="font-display text-lg font-semibold text-pergaminho mb-3 border-b border-borda pb-1">Atributos (0–5)</h3>
            <div className="grid grid-cols-2 gap-4">
              {([
                { key: "corpo", label: "Corpo", status: "Vitalidade", valorMax: statusMaximos.vitalidade },
                { key: "instinto", label: "Instinto", status: "—", valorMax: null },
                { key: "saber", label: "Saber", status: "Seiva", valorMax: statusMaximos.seiva },
                { key: "vontade", label: "Vontade", status: "Sanidade", valorMax: statusMaximos.sanidade },
              ] as const).map(({ key, label, status, valorMax }) => (
                <div key={key} className="rounded border border-borda bg-superficie/50 p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium text-musgo-claro">{label}</span>
                    {editando && (
                      <div className="flex items-center gap-1">
                        <button onClick={() => aoMudarAtributo(key, -1)} disabled={salvando || formAtributos[key] <= 0} className="rounded border border-borda w-8 h-8 text-sm font-medium text-musgo-claro hover:bg-musgo/10 disabled:opacity-40">−</button>
                        <span className="w-8 text-center text-xl font-semibold text-pergaminho">{formAtributos[key]}</span>
                        <button onClick={() => aoMudarAtributo(key, 1)} disabled={salvando || formAtributos[key] >= 5} className="rounded border border-borda w-8 h-8 text-sm font-medium text-musgo-claro hover:bg-musgo/10 disabled:opacity-40">+</button>
                      </div>
                    )}
                  </div>
                  {valorMax !== null && (
                    <div className="text-xs text-muted">
                      {status}: <span className="text-foreground">{editando ? valorMax : statusAtuais[key as keyof typeof statusAtuais]}/{valorMax}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Status Atuais */}
          <section>
            <h3 className="font-display text-lg font-semibold text-pergaminho mb-3 border-b border-borda pb-1">Status Atuais</h3>
            <div className="grid grid-cols-3 gap-3">
              {([
                { key: "vitalidade", label: "Vitalidade", cor: "sangue", maximo: statusMaximos.vitalidade },
                { key: "seiva", label: "Seiva", cor: "musgo", maximo: statusMaximos.seiva },
                { key: "sanidade", label: "Sanidade", cor: "musgo-claro", maximo: statusMaximos.sanidade },
              ] as const).map(({ key, label, cor, maximo }) => (
                <div key={key} className="rounded border border-borda bg-superficie/50 p-4 text-center">
                  <div className="text-xs text-muted uppercase tracking-wide mb-1">{label}</div>
                  <div className="flex items-center justify-center gap-2">
                    {editando && (
                      <button onClick={() => aoMudarStatusAtual(key, -1)} disabled={salvando || statusAtuais[key] <= 0} className="rounded border border-borda w-8 h-8 text-sm font-medium text-musgo-claro hover:bg-musgo/10 disabled:opacity-40">−</button>
                    )}
                    <span className="text-3xl font-semibold text-pergaminho tabular-nums">
                      {editando ? `${statusAtuais[key]}/${maximo}` : `${statusAtuais[key]}/${maximo}`}
                    </span>
                    {editando && (
                      <button onClick={() => aoMudarStatusAtual(key, 1)} disabled={salvando || statusAtuais[key] >= maximo} className="rounded border border-borda w-8 h-8 text-sm font-medium text-musgo-claro hover:bg-musgo/10 disabled:opacity-40">+</button>
                    )}
                  </div>
                  <div className="mt-2 h-2 rounded-full bg-borda overflow-hidden">
                    <div className="h-full transition-all duration-300" style={{
                      width: `${maximo > 0 ? (statusAtuais[key] / maximo) * 100 : 0}%`,
                      backgroundColor: `var(--color-${cor})`,
                    }} />
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      );

      case "pericias": {
        const distribuicao = estadoDistribuicao(ficha.pericias);
        const restanteZero = ficha.pericias.length - distribuicao.usadosDois - distribuicao.usadosUm;
        const pillDistribuicao = {
          dentro: { texto: "Na distribuição inicial", classe: "border-musgo/50 bg-musgo/10 text-musgo-claro" },
          abaixo: { texto: "Abaixo da referência", classe: "border-borda bg-borda/40 text-muted" },
          acima: { texto: "Acima da referência", classe: "border-sangue/50 bg-sangue/10 text-sangue" },
        }[distribuicao.situacao];

        return (
          <div className="space-y-4">
            {/* Cabeçalho + referência de distribuição inicial */}
            <div className="rounded border border-borda bg-background p-4 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h3 className="font-display text-lg font-semibold text-pergaminho">Perícias</h3>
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

            {/* As 29 perícias oficiais */}
            <ul className="space-y-2">
              {ficha.pericias.map((p) => {
                const total = totalPericia(atributosEmVigor, p);
                const favorecida = p.id === idPericiaFavorecida;
                return (
                  <li
                    key={p.id}
                    className={`flex items-center justify-between gap-3 rounded border p-3 ${
                      favorecida
                        ? "border-sangue/60 bg-sangue/5"
                        : "border-borda bg-superficie/50"
                    }`}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`font-medium truncate ${favorecida ? "text-pergaminho" : "text-musgo-claro"}`}>{p.nome}</span>
                        {favorecida && (
                          <span className="text-xs text-sangue px-2 py-0.5 rounded border border-sangue/40 bg-sangue/10 whitespace-nowrap">
                            ✦ Favorecida
                          </span>
                        )}
                        <span className="text-xs text-muted px-2 py-0.5 rounded bg-borda whitespace-nowrap">
                          {rotuloAtributoPericia(p)}
                        </span>
                      </div>
                      <div className="text-xs text-muted mt-1 tabular-nums" title={`Total = ${rotuloAtributoPericia(p)} + bônus`}>
                        {rotuloCalculoPericia(atributosEmVigor, p)} = {total}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="w-10 text-2xl font-semibold text-pergaminho text-right tabular-nums">{total}</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => aoMudarBonus(p.id, -1)}
                          disabled={!editando || salvando || p.bonus <= 0}
                          title={editando ? "Reduzir treinamento" : "Ative a edição para ajustar"}
                          className="rounded border border-borda w-7 h-7 text-sm font-medium text-musgo-claro hover:bg-musgo/10 disabled:opacity-30 disabled:cursor-not-allowed"
                        >
                          −
                        </button>
                        <button
                          type="button"
                          onClick={() => aoMudarBonus(p.id, 1)}
                          disabled={!editando || salvando || p.bonus >= BONUS_MAXIMO}
                          title={editando ? "Aumentar treinamento" : "Ative a edição para ajustar"}
                          className="rounded border border-borda w-7 h-7 text-sm font-medium text-musgo-claro hover:bg-musgo/10 disabled:opacity-30 disabled:cursor-not-allowed"
                        >
                          +
                        </button>
                      </div>
                      <span className="w-20 text-xs text-muted whitespace-nowrap">{ROTULO_BONUS[p.bonus]}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      }

      case "equipamentos": return (
        <div className="space-y-4">
          {/* Cabeçalho: Saldo UM + Carga */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Saldo UM */}
            <div className="rounded border border-borda bg-background p-4 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h3 className="font-display text-lg font-semibold text-pergaminho">Saldo</h3>
                <span className="text-2xl font-semibold text-pergaminho tabular-nums">{saldoEmVigor} UM</span>
              </div>
              {editando && (
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <button onClick={() => aoMudarSaldo(saldoEmVigor - 10)} disabled={salvando || saldoEmVigor < 10} className="rounded border border-borda px-2 py-1 text-musgo-claro hover:bg-musgo/10 disabled:opacity-30" title="−10 UM">−10</button>
                  <button onClick={() => aoMudarSaldo(saldoEmVigor - 1)} disabled={salvando || saldoEmVigor < 1} className="rounded border border-borda px-2 py-1 text-musgo-claro hover:bg-musgo/10 disabled:opacity-30" title="−1 UM">−1</button>
                  <button onClick={() => aoMudarSaldo(saldoEmVigor + 1)} disabled={salvando} className="rounded border border-musgo px-2 py-1 text-musgo-claro hover:bg-musgo/10" title="+1 UM">+1</button>
                  <button onClick={() => aoMudarSaldo(saldoEmVigor + 10)} disabled={salvando} className="rounded border border-musgo px-2 py-1 text-musgo-claro hover:bg-musgo/10" title="+10 UM">+10</button>
                  <span className="text-xs text-muted ml-2">Ajuste direto (Mestre/Jogador)</span>
                </div>
              )}
            </div>

            {/* Carga / Slots */}
            <div className="rounded border border-borda bg-background p-4 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h3 className="font-display text-lg font-semibold text-pergaminho">Carga</h3>
                <span className={`text-2xl font-semibold tabular-nums ${carga.sobrecarregado ? "text-sangue" : "text-pergaminho"}`}>
                  {rotuloCarga(carga)}
                </span>
              </div>
              <div className="h-2 rounded-full bg-borda overflow-hidden">
                <div
                  className="h-full transition-all duration-300"
                  style={{
                    width: `${Math.min(100, (carga.slotsUsados / carga.capacidade) * 100)}%`,
                    backgroundColor: carga.sobrecarregado ? "var(--color-sangue)" : "var(--color-musgo)",
                  }}
                />
              </div>
              <div className="text-xs text-muted flex justify-between">
                <span>{carga.slotsUsados} slots ocupados</span>
                <span>Capacidade: {carga.capacidade}</span>
              </div>
              {carga.sobrecarregado && (
                <span className="text-xs text-sangue font-medium">
                  ⚠ Sobrecarregado (+{carga.excesso} slots) — Penalidade: −{PENALIDADE_SOBRECARGA} em testes físicos e de mobilidade
                </span>
              )}
            </div>
          </div>

          {/* Feedback de compra */}
          {mensagemCompra && (
            <div
              className={`rounded border p-3 text-sm ${
                mensagemCompra.tipo === "sucesso"
                  ? "border-musgo/40 bg-musgo/10 text-musgo-claro"
                  : "border-sangue/40 bg-sangue/10 text-sangue"
              }`}
            >
              {mensagemCompra.texto}
            </div>
          )}

          {/* Alerta de sobrecarga proeminente */}
          {carga.sobrecarregado && (
            <div className="rounded border border-sangue/50 bg-sangue/10 p-4 space-y-2">
              <div className="flex items-start gap-3">
                <span className="text-sangue text-xl" aria-hidden="true">⚠</span>
                <div>
                  <p className="font-medium text-sangue">Sobrecarregado</p>
                  <p className="text-sm text-sangue/80">
                    Você carrega <strong>{carga.slotsUsados} slots</strong> (capacidade {carga.capacidade}).
                    O excesso de <strong>{carga.excesso}</strong> slots impõe <strong>−{PENALIDADE_SOBRECARGA} em todos os testes físicos e de mobilidade</strong>
                    (atributos Corpo e Instinto, perícias baseadas neles, iniciativa, reflexos, etc.).
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Inventário atual */}
          <div className="space-y-2">
            <h4 className="font-display text-md font-semibold text-pergaminho border-b border-borda pb-1">Inventário</h4>
            {ficha.equipamentos.length === 0 ? (
              <p className="text-sm text-muted text-center py-6">Inventário vazio.</p>
            ) : (
              <ul className="space-y-2">
                {ficha.equipamentos.map((e) => (
                  <li key={e.id} className="flex items-start justify-between gap-3 rounded border border-borda bg-superficie/50 p-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-musgo-claro truncate">{e.nome}</span>
                        <span className="text-xs text-muted px-2 py-0.5 rounded bg-borda whitespace-nowrap">
                          {ROTULO_CATEGORIA[e.categoria as keyof typeof ROTULO_CATEGORIA] ?? e.categoria}
                        </span>
                        {e.equipado && (
                          <span className="text-xs text-musgo px-2 py-0.5 rounded bg-musgo/10 border border-musgo/30">Equipado</span>
                        )}
                      </div>
                      {e.descricao && <div className="text-sm text-muted mt-1 line-clamp-2">{e.descricao}</div>}
                      <div className="text-xs text-muted mt-1 flex flex-wrap gap-3">
                        <span>x{e.quantidade}</span>
                        <span>{e.slots} slot{e.slots !== 1 ? "s" : ""}/un</span>
                        <span>= <strong>{e.quantidade * e.slots}</strong> slots</span>
                        {e.custoUM != null && <span>{e.custoUM} UM (ref.)</span>}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {/* Quantidade */}
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => aoMudarQuantidade(e.id, -1)}
                          disabled={!editando || salvando || e.quantidade <= 1}
                          title={editando ? "Reduzir quantidade (em 1 remove o item)" : "Ative a edição para ajustar"}
                          className="rounded border border-borda w-7 h-7 text-sm font-medium text-musgo-claro hover:bg-musgo/10 disabled:opacity-30 disabled:cursor-not-allowed"
                        >
                          −
                        </button>
                        <span className="w-8 text-center text-sm font-medium text-pergaminho tabular-nums">{e.quantidade}</span>
                        <button
                          onClick={() => aoMudarQuantidade(e.id, 1)}
                          disabled={!editando || salvando}
                          title={editando ? "Aumentar quantidade" : "Ative a edição para ajustar"}
                          className="rounded border border-borda w-7 h-7 text-sm font-medium text-musgo-claro hover:bg-musgo/10 disabled:opacity-30 disabled:cursor-not-allowed"
                        >
                          +
                        </button>
                      </div>

                      {/* Equipado toggle */}
                      {editando && (
                        <button
                          onClick={() => aoAlternarEquipado(e.id)}
                          className={`rounded border px-2 py-1 text-xs font-medium whitespace-nowrap ${
                            e.equipado
                              ? "border-musgo bg-musgo/10 text-musgo-claro"
                              : "border-borda text-muted hover:border-musgo hover:text-musgo-claro"
                          }`}
                          title={e.equipado ? "Desequipar" : "Equipar"}
                        >
                          {e.equipado ? "Equipado" : "Equipar"}
                        </button>
                      )}

                      {/* Remover */}
                      <button
                        onClick={() => aoRemoverItem(e.id)}
                        disabled={!editando || salvando}
                        title={editando ? "Remover do inventário" : "Ative a edição para remover"}
                        className="rounded border border-sangue/30 w-7 h-7 text-sm font-medium text-sangue hover:bg-sangue/10 disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        ✕
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Catálogo do sistema */}
          <div className="space-y-2 pt-2 border-t border-borda">
            <h4 className="font-display text-md font-semibold text-pergaminho border-b border-borda pb-1">Catálogo do Sistema</h4>
            <p className="text-xs text-muted mb-2">Clique em <strong>Comprar</strong> para adquirir (verifica saldo e atualiza carga). Itens iguais se agrupam.</p>
            <div className="space-y-4 max-h-96 overflow-y-auto pr-2">
              {CATEGORIAS_DO_CATALOGO.map((cat) => {
                const itens = itensPorCategoria(cat);
                if (itens.length === 0) return null;
                return (
                  <details key={cat} className="group">
                    <summary className="cursor-pointer font-medium text-musgo-claro flex items-center gap-2 py-1">
                      <span className="text-xs">▸</span>
                      {ROTULO_CATEGORIA[cat]}
                      <span className="text-xs text-muted ml-auto">{itens.length} itens</span>
                    </summary>
                    <ul className="space-y-1.5 mt-1 ml-4 border-l border-borda pl-3">
                      {itens.map((item) => (
                        <li key={item.id} className="flex items-center justify-between gap-2 py-1.5 rounded border border-borda bg-background">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-medium text-foreground truncate">{item.nome}</span>
                              <span className="text-xs text-muted px-2 py-0.5 rounded bg-borda whitespace-nowrap">
                                {item.slots} slot{item.slots !== 1 ? "s" : ""}
                              </span>
                              <span className="text-xs text-musgo-claro px-2 py-0.5 rounded bg-musgo/10 border border-musgo/20 whitespace-nowrap">
                                {item.custoUM} UM
                              </span>
                            </div>
                            <p className="text-xs text-muted mt-0.5 line-clamp-1">{item.descricao}</p>
                          </div>
                          <button
                            onClick={() => aoComprarDoCatalogo(item)}
                            disabled={salvando}
                            className="shrink-0 rounded border border-musgo px-3 py-1 text-xs font-medium text-musgo-claro hover:bg-musgo/10 disabled:opacity-50"
                          >
                            Comprar
                          </button>
                        </li>
                      ))}
                    </ul>
                  </details>
                );
              })}
            </div>
          </div>

          {/* Item personalizado (modo edição) */}
          {editando && (
            <div className="space-y-2 pt-2 border-t border-borda">
              <h4 className="font-display text-md font-semibold text-pergaminho border-b border-borda pb-1">Item personalizado (adicionar direto ao inventário)</h4>
              <p className="text-xs text-muted mb-2">Não custa UM; entra direto no inventário. Útil para itens concedidos pelo Mestre ou criados na mesa.</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                <input
                  value={customNome}
                  onChange={(e) => setCustomNome(e.target.value)}
                  placeholder="Nome do item"
                  className="rounded border border-borda bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted/50 focus:border-musgo focus:outline-none"
                />
                <select
                  value={customCategoria}
                  onChange={(e) => setCustomCategoria(e.target.value as CategoriaEquipamento)}
                  className="rounded border border-borda bg-background px-3 py-2 text-sm text-foreground focus:border-musgo focus:outline-none"
                >
                  {CATEGORIAS.map((c) => (
                    <option key={c} value={c}>{ROTULO_CATEGORIA[c]}</option>
                  ))}
                </select>
                <input
                  type="number"
                  value={customCusto}
                  onChange={(e) => setCustomCusto(Number(e.target.value) || 0)}
                  min={0}
                  placeholder="Custo UM (ref.)"
                  className="rounded border border-borda bg-background px-3 py-2 text-sm text-foreground focus:border-musgo focus:outline-none"
                />
                <input
                  type="number"
                  value={customSlots}
                  onChange={(e) => setCustomSlots(Math.max(1, Number(e.target.value) || 1))}
                  min={1}
                  placeholder="Slots/un"
                  className="rounded border border-borda bg-background px-3 py-2 text-sm text-foreground focus:border-musgo focus:outline-none"
                />
                <input
                  type="number"
                  value={customQtd}
                  onChange={(e) => setCustomQtd(Math.max(1, Number(e.target.value) || 1))}
                  min={1}
                  placeholder="Quantidade"
                  className="rounded border border-borda bg-background px-3 py-2 text-sm text-foreground focus:border-musgo focus:outline-none"
                />
                <input
                  value={customDesc}
                  onChange={(e) => setCustomDesc(e.target.value)}
                  placeholder="Descrição (opcional)"
                  className="rounded border border-borda bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted/50 focus:border-musgo focus:outline-none sm:col-span-2 lg:col-span-3"
                />
                <button
                  onClick={aoAdicionarPersonalizado}
                  disabled={!customNome.trim() || salvando}
                  className="rounded bg-musgo px-4 py-2 text-sm font-medium text-pergaminho hover:bg-musgo-claro hover:text-background disabled:opacity-50"
                >
                  Adicionar ao inventário
                </button>
              </div>
            </div>
          )}
        </div>
      );

      case "sobrevivencia": return (
        <div className="space-y-4">
          {/* Cansaço (individual) */}
          <section className="rounded border border-borda bg-superficie/50 p-4 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h3 className="font-display text-lg font-semibold text-pergaminho">Cansaço</h3>
              <span
                className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold ${
                  ficha.cansaco === 0 ? "bg-musgo/20 text-musgo-claro" :
                  ficha.cansaco === 1 ? "bg-amarelo/20 text-amarelo" :
                  ficha.cansaco === 2 ? "bg-sangue/20 text-sangue" :
                  "bg-sangue/30 text-sangue"
                }`}
              >
                {ROTULO_NIVEL_CANSSACO[ficha.cansaco]} ({ficha.cansaco}/{NIVEL_CANSSACO_MAXIMO})
              </span>
            </div>

            {/* Regra ativa do nível atual */}
            <div className="rounded bg-background p-3 border border-borda">
              <p className="text-sm text-foreground">{REGRA_NIVEL_CANSSACO[ficha.cansaco]}</p>
            </div>

            {/* Controle de ajuste */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => aoMudarCansaco(-1)}
                disabled={salvando || ficha.cansaco <= 0}
                title="Reduzir Cansaço (descanso/recuperação)"
                className="rounded border border-borda w-9 h-9 text-lg font-medium text-musgo-claro hover:bg-musgo/10 disabled:opacity-30 disabled:cursor-not-allowed"
              >
                −
              </button>
              <div className="flex items-center gap-1">
                {NIVEIS_CANSSACO.map((n) => (
                  <button
                    key={n}
                    onClick={() => aoMudarCansaco(n - ficha.cansaco)}
                    disabled={salvando || ficha.cansaco === n}
                    className={`w-10 h-10 text-sm font-semibold rounded transition-colors ${
                      ficha.cansaco === n
                        ? "bg-musgo text-pergaminho border-musgo"
                        : "bg-background border-borda text-foreground hover:bg-musgo/10"
                    }`}
                    title={`Definir Cansaço = ${n} (${ROTULO_NIVEL_CANSSACO[n]})`}
                  >
                    {n}
                  </button>
                ))}
              </div>
              <button
                onClick={() => aoMudarCansaco(1)}
                disabled={salvando || ficha.cansaco >= NIVEL_CANSSACO_MAXIMO}
                title="Aumentar Cansaço (fadiga/fome/sede)"
                className="rounded border border-borda w-9 h-9 text-lg font-medium text-musgo-claro hover:bg-musgo/10 disabled:opacity-30 disabled:cursor-not-allowed"
              >
                +
              </button>
              <span className="text-xs text-muted ml-2">Intervalo inteiro [0, 3]</span>
            </div>

            {/* Alertas específicos do nível */}
            {ficha.cansaco === 3 && (
              <div className="rounded border border-sangue/50 bg-sangue/10 p-3 space-y-1">
                <p className="font-medium text-sangue">⚠ Debilitado</p>
                <p className="text-sm text-sangue/80">
                  Vitalidade atual drenou 1 ponto na transição para este nível (piso 0).
                  A perda não se reaplica enquanto permanecer no nível 3.
                </p>
                <p className="text-xs text-sangue/60">
                  Vitalidade atual: <strong>{ficha.statusAtuais.vitalidade}</strong> /
                  {ficha.statusAtuais.vitalidade > 0 ? "pode sofrer mais drenagem" : "piso atingido"}
                </p>
              </div>
            )}
            {ficha.cansaco === 2 && (
              <div className="rounded border border-sangue/30 bg-sangue/5 p-3">
                <p className="text-sm text-sangue/90">
                  Penalidade ativa: <strong>−{PENALIDADE_NIVEL_2}</strong> em testes físicos ou de concentração
                  relacionados à causa do desgaste (a critério do Mestre).
                </p>
              </div>
            )}
            {ficha.cansaco === 1 && (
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
              <h3 className="font-display text-lg font-semibold text-pergaminho">Provisões do Grupo</h3>
              <span
                className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold ${
                  ficha.provisoes === "abundantes" ? "bg-musgo/20 text-musgo-claro" :
                  ficha.provisoes === "baixas" ? "bg-amarelo/20 text-amarelo" :
                  "bg-sangue/30 text-sangue"
                }`}
              >
                {ROTULO_PROVISOES[ficha.provisoes]}
              </span>
            </div>

            {/* Regra de consumo/viagem */}
            <div className="rounded bg-background p-3 border border-borda">
              <p className="text-sm text-foreground">{REGRA_PROVISOES[ficha.provisoes]}</p>
            </div>

            {/* Seletor de estado (apenas em edição) */}
            {editando && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm text-muted">Estado da reserva:</span>
                {ESTADOS_PROVISOES.map((e) => (
                  <button
                    key={e}
                    onClick={() => aoMudarProvisoes(e)}
                    disabled={salvando || ficha.provisoes === e}
                    className={`rounded border px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors ${
                      ficha.provisoes === e
                        ? "bg-musgo border-musgo text-pergaminho"
                        : "border-borda bg-background text-foreground hover:border-musgo hover:text-musgo-claro"
                    }`}
                  >
                    {ROTULO_PROVISOES[e]}
                  </button>
                ))}
              </div>
            )}

            {/* Alerta de risco ativo */}
            {provisoesEmRisco(ficha.provisoes) && (
              <div className="rounded border border-sangue/50 bg-sangue/10 p-3 space-y-1">
                <p className="font-medium text-sangue">⚠ Provisões Esgotadas — Risco de Desgaste</p>
                <p className="text-sm text-sangue/80">
                  Ao fim de cada dia de viagem <strong>TODOS</strong> os personagens sobem
                  automaticamente 1 nível de Cansaço (fadiga/fome/sede). Recupere com
                  reabastecimento e descanso.
                </p>
              </div>
            )}
          </section>

          {/* Recursos individuais de sobrevivência (mantido para itens pessoais) */}
          <section className="rounded border border-borda bg-superficie/50 p-4 space-y-3">
            <h4 className="font-display text-md font-semibold text-pergaminho border-b border-borda pb-2">
              Recursos Pessoais (comida, água, bandagens, etc.)
            </h4>
            {ficha.sobrevivencia.length === 0 ? (
              <p className="text-sm text-muted text-center py-4">Nenhum recurso pessoal cadastrado.</p>
            ) : (
              <ul className="space-y-2">
                {ficha.sobrevivencia.map((r) => (
                  <li key={r.id} className="flex items-center justify-between rounded border border-borda bg-background p-3">
                    <div className="flex-1 min-w-0">
                      <span className="font-medium text-musgo-claro truncate">{r.nome}</span>
                      <div className="text-sm text-muted mt-0.5">{r.quantidade} {r.unidade}</div>
                    </div>
                    {editando && (
                      <button
                        onClick={() => setFicha((atual) => atual ? {
                          ...atual,
                          sobrevivencia: atual.sobrevivencia.filter((x) => x.id !== r.id),
                        } : null)}
                        disabled={salvando}
                        className="rounded border border-sangue/30 w-7 h-7 text-sm font-medium text-sangue hover:bg-sangue/10 disabled:opacity-30"
                        title="Remover recurso"
                      >
                        ✕
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {editando && (
              <button
                className="w-full rounded border border-musgo px-3 py-2 text-sm text-musgo-claro hover:bg-musgo/10 disabled:opacity-50"
                onClick={() => {
                  // Placeholder: abrir modal para adicionar recurso pessoal
                }}
              >
                + Adicionar recurso pessoal
              </button>
            )}
          </section>
        </div>
      );

      case "condicoes": {
        const ativas = condicoesAtivas(ficha.condicoes);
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
                <h3 className="font-display text-lg font-semibold text-pergaminho">Condições Ativas</h3>
                <span
                  className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold ${
                    ativas.length > 0 ? "bg-sangue/30 text-sangue" : "bg-musgo/20 text-musgo-claro"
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
                              ⏳ {estado.duracao}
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
                  <strong className="text-pergaminho">Regra geral:</strong> {REGRA_GERAL_PENALIDADES}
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
                <h3 className="font-display text-lg font-semibold text-pergaminho border-b border-borda pb-2">
                  Condições {ROTULO_GRUPO_CONDICAO[grupo]}
                </h3>
                <ul className="space-y-2">
                  {condicoesPorGrupo(ficha.condicoes, grupo).map(({ definicao, estado }) => (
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
                          disabled={salvando}
                          className="mt-1 h-4 w-4 shrink-0 accent-musgo cursor-pointer"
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
                              disabled={salvando}
                              placeholder="Duração: 3 rodadas, 1 cena, até curar…"
                              className="rounded border border-borda bg-superficie px-2 py-1 text-xs text-foreground placeholder:text-muted/60 focus:border-musgo focus:outline-none w-56 max-w-full"
                            />
                          </div>
                          <p className="text-sm leading-relaxed">
                            <span className="font-medium text-pergaminho">Efeitos:</span>{" "}
                            <span className="text-foreground">{definicao.efeitos}</span>
                          </p>
                          <p className="text-sm leading-relaxed">
                            <span className="font-medium text-musgo-claro">Encerra:</span>{" "}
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

      case "rituais": {
        const tradicao = classeEmVigor;
        const seivaAtual = ficha.statusAtuais.seiva;
        // Máximo de Seiva: 3 + Saber + Vontade (mesma fórmula dos status máximos).
        const maxSeiva = 3 + atributosEmVigor.saber + atributosEmVigor.vontade;
        const usadosNaCena = quantosUsadosNaCena(ficha.rituais);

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
            {/* Aviso de conjuração bloqueada (Seiva insuficiente) */}
            {avisoRitual && (
              <div className="flex items-start justify-between gap-2 rounded border border-sangue/40 bg-sangue/10 px-3 py-2" role="alert">
                <p className="text-sm text-sangue">⛔ {avisoRitual}</p>
                <button
                  type="button"
                  onClick={() => setAvisoRitual(null)}
                  className="text-sangue/70 hover:text-sangue"
                  aria-label="Fechar aviso"
                >×</button>
              </div>
            )}

            {/* Cabeçalho: tradição, Seiva atual/máxima e filtro de tradições */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <h3 className="font-display text-lg font-semibold text-pergaminho">Rituais &amp; Magia</h3>
                {tradicao && (
                  <span className="inline-flex items-center rounded-full border border-musgo/30 bg-musgo/20 px-3 py-1 text-sm font-semibold text-musgo-claro">
                    {ROTULO_TRADICAO[tradicao]}
                  </span>
                )}
                <span className="flex items-center gap-1.5 text-sm">
                  <span className="text-muted">Seiva:</span>
                  <span className={`font-mono text-lg font-semibold ${seivaAtual === 0 ? "text-sangue" : "text-musgo-claro"}`}>{seivaAtual}</span>
                  <span className="text-muted">/ {maxSeiva}</span>
                </span>
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-sm text-muted">
                <input
                  type="checkbox"
                  checked={verTodasTradicoes}
                  onChange={(e) => setVerTodasTradicoes(e.target.checked)}
                  className="accent-musgo"
                />
                Ver todas as tradições ({CATALOGO_RITUAIS.length} rituais)
              </label>
            </div>

            {/* Resumo da cena: quantos usados + encerrar cena */}
            {usadosNaCena > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-amarelo/30 bg-amarelo/5 px-3 py-2">
                <p className="text-sm text-amarelo">
                  🌙 {usadosNaCena} ritual{usadosNaCena === 1 ? "" : "ais"} já conjurado{usadosNaCena === 1 ? "" : "s"} nesta cena
                </p>
                <button
                  type="button"
                  onClick={aoEncerrarCena}
                  disabled={salvando}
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
                const estado = ficha.rituais.find((r) => r.id === def.id);
                const usadoNaCena = estado?.usadoNaCena ?? false;
                const seivaSuficiente = seivaAtual >= def.custoSeiva;

                return (
                  <li
                    key={def.id}
                    className={`rounded border p-3 transition-colors ${
                      usadoNaCena
                        ? "border-amarelo/40 bg-amarelo/5"
                        : daTradicao
                          ? "border-borda bg-superficie/50"
                          : "border-borda/50 bg-superficie/30 opacity-80"
                    }`}
                  >
                    <div className="flex flex-wrap items-start gap-3">
                      {/* Info principal */}
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-medium text-pergaminho">{def.nome}</span>
                          {verTodasTradicoes && (
                            <span className={`rounded px-2 py-0.5 text-xs ${daTradicao ? "border border-musgo/30 bg-musgo/10 text-musgo-claro" : "border border-borda bg-borda/50 text-muted"}`}>
                              {ROTULO_TRADICAO[def.tradicao]}
                            </span>
                          )}
                          <span className="text-xs text-muted">Nível {def.nivel}</span>
                          <span className="text-xs font-medium text-sangue">Seiva: {def.custoSeiva}</span>
                          {usadoNaCena && (
                            <span className="rounded border border-amarelo/40 bg-amarelo/10 px-2 py-0.5 text-xs text-amarelo">
                              ✓ Usado na cena
                            </span>
                          )}
                          {!daTradicao && (
                            <span className="text-xs italic text-muted">
                              outra tradição — somente consulta
                            </span>
                          )}
                        </div>

                        {/* Metadados mecânicos */}
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                          <span>⏱️ {def.tempoConjuracao}</span>
                          <span>📏 {def.alcance}</span>
                          <span>⏳ {def.duracao}</span>
                          <span>🎲 {def.teste}</span>
                        </div>

                        {/* Efeito */}
                        <p className="text-sm leading-relaxed text-foreground">{def.efeito}</p>
                      </div>

                      {/* Ações: apenas para os rituais da própria tradição */}
                      {daTradicao && (
                        <div className="flex shrink-0 flex-col items-end gap-2">
                          <button
                            type="button"
                            onClick={() => aoConjurarRitual(def.id)}
                            disabled={salvando}
                            className={`rounded border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors disabled:opacity-50 ${
                              seivaSuficiente
                                ? "border-musgo bg-musgo/10 text-musgo-claro hover:bg-musgo/20"
                                : "border-sangue/50 bg-sangue/10 text-sangue hover:bg-sangue/20"
                            }`}
                            title={
                              seivaSuficiente
                                ? `Conjura o ritual e gasta ${def.custoSeiva} de Seiva`
                                : `Seiva insuficiente: precisa de ${def.custoSeiva}, você tem ${seivaAtual}`
                            }
                          >
                            ✨ Conjurar (−{def.custoSeiva} Seiva)
                          </button>

                          <label className="flex cursor-pointer items-center gap-1.5" title="Marque quando o ritual for conjurado nesta cena; desmarque quando o efeito terminar">
                            <input
                              type="checkbox"
                              checked={usadoNaCena}
                              onChange={() => aoAlternarUsadoNaCena(def.id)}
                              disabled={salvando}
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

      default: return null;
    }
  };

  if (carregando || carregandoLista) {
    return (
      <main className="flex min-h-screen flex-1 flex-col items-center justify-center px-4">
        <div className="w-full max-w-4xl">
          <div className="flex items-center gap-4 text-muted">
            <div className="w-8 h-8 border-4 border-musgo border-t-transparent rounded-full animate-spin" />
            <span>Carregando ficha…</span>
          </div>
        </div>
      </main>
    );
  }

  if (erro || !ficha) {
    return (
      <main className="flex min-h-screen flex-1 flex-col items-center justify-center px-4">
        <div className="w-full max-w-md text-center">
          <p className="text-sangue mb-4">{erro ?? "Ficha não encontrada."}</p>
          <button onClick={aoVoltar} className="rounded border border-musgo px-4 py-2 text-sm text-musgo-claro hover:bg-musgo/10">
            Voltar à lista
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen flex-1 flex-col px-4 pb-8">
      {/* Botão voltar + Header */}
      <header className="w-full max-w-4xl mx-auto py-4 flex items-start justify-between gap-4">
        <button onClick={aoVoltar} className="flex items-center gap-2 rounded border border-borda px-3 py-2 text-sm text-muted transition-colors hover:border-musgo hover:text-musgo flex-shrink-0">
          ← Voltar
        </button>
        <div className="flex-1 min-w-0">
          <h1 className="font-display text-3xl font-semibold tracking-wide text-pergaminho truncate">{ficha.nome}</h1>
          <p className="text-sm text-muted">
            {ficha.classe ? ROTULO_CLASSE[ficha.classe] : "Sem classe"} · UM: <span className="font-medium text-musgo-claro">{ficha.um}</span>
          </p>
        </div>
        {/* Indicador de status de sincronização */}
        <div className="flex items-center gap-2 flex-shrink-0" aria-live="polite" aria-atomic="true" title={statusSyncAtual === "salvando" ? "Sincronizando com o servidor..." : statusSyncAtual === "salvo" ? "Salvo no servidor" : statusSyncAtual === "erro" ? "Erro ao sincronizar — salvo localmente" : "Sincronizado"}>
          {statusSyncAtual === "salvando" && (
            <span className="flex items-center gap-1.5 text-xs text-amarelo" title="Salvando...">
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" fill="none"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/></svg>
              Salvando...
            </span>
          )}
          {statusSyncAtual === "salvo" && (
            <span className="flex items-center gap-1.5 text-xs text-musgo-claro" title="Salvo">
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"/></svg>
              Salvo
            </span>
          )}
          {statusSyncAtual === "erro" && (
            <span className="flex items-center gap-1.5 text-xs text-sangue" title="Erro ao sincronizar — salvo localmente">
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/></svg>
              Offline
            </span>
          )}
          {statusSyncAtual === "sincronizado" && (
            <span className="flex items-center gap-1.5 text-xs text-muted" title="Sincronizado">
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
              Sincronizado
            </span>
          )}
        </div>
        <button onClick={aoAlternarEdicao} disabled={salvando} className="rounded border border-musgo px-4 py-2 text-sm font-medium text-musgo-claro hover:bg-musgo/10 disabled:opacity-50 flex-shrink-0">
          {editando ? "Cancelar" : "Editar"}
        </button>
      </header>

      {/* Cabeçalho/Resumo superior sempre visível */}
      <section className="w-full max-w-4xl mx-auto mb-6" aria-label="Resumo do personagem">
        <div className="rounded-lg border border-borda bg-superficie shadow-lg shadow-black/30 overflow-hidden">
          <div className="p-4 sm:p-6">
            <div className="grid grid-cols-1 sm:grid-cols-[120px_1fr] gap-4 sm:gap-6 items-start">
              {/* Retrato */}
              <div className="flex justify-center sm:justify-start">
                <div className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-lg border-2 border-borda bg-background overflow-hidden flex-shrink-0">
                  {ficha.retrato?.url ? (
                    <img src={ficha.retrato.url} alt={ficha.retrato.alt} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-muted/50 text-xs">
                      Sem retrato
                    </div>
                  )}
                  {editando && ficha.retrato?.url && (
                    <button type="button" onClick={() => { setFormRetratoUrl(""); setFormRetratoAlt(""); }} className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-sangue/90 text-pergaminho text-xs font-bold hover:bg-sangue transition-colors" aria-label="Remover retrato">×</button>
                  )}
                </div>
              </div>

              {/* Info principal */}
              <div className="space-y-3 sm:pt-2">
                {editando ? (
                  <div className="space-y-3">
                    <label className="block text-sm">
                      <span className="text-muted">Nome *</span>
                      <input value={formNome} onChange={(e) => setFormNome(e.target.value)} required maxLength={40} className="mt-1 w-full rounded border border-borda bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted/50 focus:border-musgo focus:outline-none" />
                    </label>
                    <label className="block text-sm">
                      <span className="text-muted">Tradição Mágica (classe)</span>
                      <select value={formClasse ?? ""} onChange={(e) => setFormClasse((e.target.value || null) as Classe | null)} className="mt-1 w-full rounded border border-borda bg-background px-3 py-2 text-sm text-foreground focus:border-musgo focus:outline-none">
                        <option value="">Nenhuma</option>
                        <optgroup label="Bruxarias">
                          {CLASSES.filter((c) => c.startsWith("bruxaria-")).map((c) => (
                            <option key={c} value={c} className="text-musgo-claro">{ROTULO_CLASSE[c]}</option>
                          ))}
                        </optgroup>
                        <optgroup label="Ciganas">
                          {CLASSES.filter((c) => c.startsWith("cigana-")).map((c) => (
                            <option key={c} value={c} className="text-musgo-claro">{ROTULO_CLASSE[c]}</option>
                          ))}
                        </optgroup>
                      </select>
                    </label>
                    <label className="block text-sm">
                      <span className="text-muted">Retrato (URL)</span>
                      <input value={formRetratoUrl} onChange={(e) => setFormRetratoUrl(e.target.value)} placeholder="https://..." className="mt-1 w-full rounded border border-borda bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted/50 focus:border-musgo focus:outline-none" />
                    </label>
                    <label className="block text-sm">
                      <span className="text-muted">Alt do retrato</span>
                      <input value={formRetratoAlt} onChange={(e) => setFormRetratoAlt(e.target.value)} placeholder="Descrição da imagem" className="mt-1 w-full rounded border border-borda bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted/50 focus:border-musgo focus:outline-none" />
                    </label>
                    <label className="block text-sm">
                      <span className="text-muted">UM (Unidade Monetária)</span>
                      <input type="number" value={formUm} onChange={(e) => setFormUm(Number(e.target.value) || 0)} min={0} className="mt-1 w-full rounded border border-borda bg-background px-3 py-2 text-sm text-foreground focus:border-musgo focus:outline-none" />
                    </label>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-3 text-sm">
                    <span className="font-medium text-musgo-claro">{ficha.classe ? ROTULO_CLASSE[ficha.classe] : "Sem classe"}</span>
                    <span className="text-muted">|</span>
                    <span className="text-muted">UM:</span>
                    <span className="font-medium text-musgo-claro">{ficha.um}</span>
                  </div>
                )}

                {/* Status barras - sempre visíveis */}
                <div className="grid grid-cols-3 gap-3 pt-2 border-t border-borda">
                  {([
                    { key: "vitalidade", label: "Vitalidade", cor: "sangue", maximo: statusMaximos.vitalidade, atual: statusAtuais.vitalidade },
                    { key: "seiva", label: "Seiva", cor: "musgo", maximo: statusMaximos.seiva, atual: statusAtuais.seiva },
                    { key: "sanidade", label: "Sanidade", cor: "musgo-claro", maximo: statusMaximos.sanidade, atual: statusAtuais.sanidade },
                  ] as const).map(({ key, label, cor, maximo, atual }) => (
                    <div key={key} className="rounded border border-borda bg-background p-3 text-center">
                      <div className="text-xs text-muted uppercase tracking-wide mb-1">{label}</div>
                      <div className="text-2xl font-semibold text-pergaminho tabular-nums">{atual}/{maximo}</div>
                      <div className="mt-1.5 h-1.5 rounded-full bg-borda overflow-hidden">
                        <div className="h-full transition-all duration-300" style={{
                          width: `${maximo > 0 ? (atual / maximo) * 100 : 0}%`,
                          backgroundColor: `var(--color-${cor})`,
                        }} />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Atributos resumo */}
                <div className="grid grid-cols-4 gap-2 pt-2 border-t border-borda">
                  {([
                    { key: "corpo", label: "Corpo", valor: editando ? formAtributos.corpo : ficha.atributos.corpo },
                    { key: "instinto", label: "Instinto", valor: editando ? formAtributos.instinto : ficha.atributos.instinto },
                    { key: "saber", label: "Saber", valor: editando ? formAtributos.saber : ficha.atributos.saber },
                    { key: "vontade", label: "Vontade", valor: editando ? formAtributos.vontade : ficha.atributos.vontade },
                  ] as const).map(({ key, label, valor }) => (
                    <div key={key} className="rounded border border-borda bg-background p-2 text-center">
                      <div className="text-xs text-muted uppercase tracking-wide">{label}</div>
                      {editando ? (
                        <div className="flex items-center justify-center gap-1 mt-1">
                          <button onClick={() => aoMudarAtributo(key, -1)} disabled={salvando || (editando ? formAtributos[key] : ficha.atributos[key]) <= 0} className="rounded border border-borda w-7 h-7 text-sm font-medium text-musgo-claro hover:bg-musgo/10 disabled:opacity-40">−</button>
                          <span className="w-7 text-center text-lg font-semibold text-pergaminho">{valor}</span>
                          <button onClick={() => aoMudarAtributo(key, 1)} disabled={salvando || (editando ? formAtributos[key] : ficha.atributos[key]) >= 5} className="rounded border border-borda w-7 h-7 text-sm font-medium text-musgo-claro hover:bg-musgo/10 disabled:opacity-40">+</button>
                        </div>
                      ) : (
                        <div className="text-2xl font-semibold text-pergaminho mt-1">{valor}</div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Navegação por abas */}
      <nav className="w-full max-w-4xl mx-auto mb-4" aria-label="Abas da ficha">
        <div className="flex flex-wrap gap-1 border-b border-borda">
          {ABAS.map((aba) => (
            <button
              key={aba.id}
              onClick={() => setAbaAtiva(aba.id)}
              className={`px-4 py-2 text-sm font-medium transition-colors rounded-t-none ${
                abaAtiva === aba.id
                  ? "bg-superficie border-b-2 border-musgo text-pergaminho"
                  : "text-muted hover:text-foreground hover:bg-superficie/50"
              }`}
              aria-current={abaAtiva === aba.id ? "page" : undefined}
            >
              {aba.label}
            </button>
          ))}
        </div>
      </nav>

      {/* Conteúdo da aba ativa */}
      <section className="w-full max-w-4xl mx-auto" aria-labelledby={abaAtiva}>
        <div className="rounded-lg border border-borda bg-superficie shadow-lg shadow-black/30 p-6">
          {renderAba()}
        </div>
      </section>

      {/* Botões de salvamento fixos no rodapé quando editando */}
      {editando && (
        <footer className="fixed bottom-0 left-0 right-0 bg-background/95 backdrop-blur-sm border-t border-borda p-4 z-40">
          <div className="max-w-4xl mx-auto flex items-center justify-end gap-3">
            <span className="text-sm text-muted hidden sm:block">
              Alterações não salvas
            </span>
            <button onClick={aoSalvar} disabled={salvando} className="rounded bg-musgo px-5 py-2.5 text-sm font-medium text-pergamino hover:bg-musgo-claro hover:text-background disabled:cursor-wait disabled:opacity-60">
              {salvando ? "Salvando..." : "Salvar alterações"}
            </button>
          </div>
        </footer>
      )}
    </main>
  );
}