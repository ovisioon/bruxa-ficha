"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth/react";
import { useFichas } from "@/lib/fichas/react";
import type { StatusSincronizacao } from "@/lib/fichas/persistencia";
import {
  limitarBonus,
} from "@/domain/pericias";
import {
  calcularDefesas,
  rotuloCalculoDefesaPassiva,
  rotuloCalculoResistenciaSobrenatural,
  avisosCondicaoDefesa,
  condicoesQueBloqueiamReacao,
  DESCRICAO_MODO_DEFESA,
  ROTULO_MODO_DEFESA,
  ModoDefesaAtiva,
  REGRA_DEFESA_PASSIVA,
  REGRA_DEFESA_ATIVA,
  REGRA_RESISTENCIA_SOBRENATURAL,
  BONUS_DEFESA_ATIVA,
} from "@/domain/defesas";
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
  bonusDefesaAtivo,
} from "@/domain/equipamentos";
import type { CategoriaEquipamento, ItemCatalogo } from "@/domain/equipamentos";
import {
  mudarCansaco,
  // Sinais da Mata
  criarSinalMata,
  adicionarSinalMata,
  removerSinalMata,
  limparSinaisMata,
  type TipoSinalMata,
} from "@/domain/sobrevivencia";
import type { EstadoProvisoes } from "@/domain/sobrevivencia";
import {
  alternarCondicao,
  definirDuracao,
} from "@/domain/condicoes";
import type { CondicaoId } from "@/domain/condicoes";
import {
  tentarConjurarRitual,
  garantirRituais,
  alternarUsadoNaCena,
  marcarUsadoNaCena,
  resetarUsadosNaCena,
} from "@/domain/rituais";
import {
  ganharPI,
  gastarPI,
  iniciarInvestigacao,
  encerrarInvestigacao,
  ajustarMaximoPI,
  ROTULO_HABILIDADE_INVESTIGATIVA,
  CUSTO_PI_HABILIDADE,
  type HabilidadeInvestigativaId,
} from "@/domain/investigacao";
import {
  INGREDIENTES_BASE,
  ROTULO_CATEGORIA_INGREDIENTE,
  RECEITAS_ALQUIMIA,
  testarColeta as testarColetaAlquimia,
  testarPreparo,
  podePreparar,
  consumirIngredientes,
  adicionarIngredientes,
  removerIngredientes,
  REGRA_ALQUIMIA_GERAL,
  CD_COLETA_BASE,
  type ResultadoColeta as ResultadoColetaAlquimia,
  type ResultadoPreparo,
} from "@/domain/alquimia";
import {
  MATERIAIS_BASE,
  ROTULO_MATERIAL,
  RECEITAS_FABRICACAO,
  testarColetaSucata,
  testarDesmontagem,
  testarFabricacao,
  podeFabricar,
  consumirMateriais,
  adicionarMateriais,
  removerMateriais,
  REGRA_SUCATA_GERAL,
  CD_POR_RARIDADE,
  type ResultadoColetaSucata,
  type ResultadoDesmontagem,
  type ResultadoFabricacao,
  ROTULO_QUALIDADE,
} from "@/domain/sucata";
import { verificarStatusZero, ROTULO_STATUS_ZERO, EFEITO_STATUS_ZERO, avisoSeivaInsuficiente } from "@/domain/status";
import { CLASSES, ROTULO_CLASSE } from "@/domain/ficha";
import type { Ficha, Classe, AfinidadeElemental } from "@/domain/ficha";
import type { Atributos } from "@/domain/atributos";
import { CLASSE_POR_ID, ROTULO_AFINIDADE } from "@/domain/classes";
import { isUrlRetratoValida, iniciaisRetrato } from "@/domain/retrato";
import {
  validarArquivoRetrato,
  downscaleImagem,
  uploadRetratoCloudinary,
} from "@/lib/cloudinary";
import CampoInline, { CampoInlineNumero } from "@/components/ficha/campo-inline";
import AbaPericias from "@/components/ficha/aba-pericias";
import AbaInvestigacao from "@/components/ficha/aba-investigacao";
import AbaCondicoes from "@/components/ficha/aba-condicoes";
import AbaRituais from "@/components/ficha/aba-rituais";
import AbaPersonagem from "@/components/ficha/aba-personagem";
import AbaSobrevivencia from "@/components/ficha/aba-sobrevivencia";
import Modal from "@/components/ui/modal";
import Icons from "@/components/ui/icons";

const {
  Flask: FlaskIcon,
  Wrench: WrenchIcon,
  MapPin: MapPinIcon,
  Sparkles: SparklesIcon,
  Moon: MoonIcon,
  Clock: ClockIcon,
  Target: TargetIcon,
  Trash: TrashIcon,
  Check: CheckIcon,
  Cross: CrossIcon,
  Alert: AlertIcon,
  ChevronLeft: ChevronLeftIcon,
  ChevronRight: ChevronRightIcon,
} = Icons;

/** Abas disponíveis na ficha — com banners do Grimório. */
const ABAS = [
  {
    id: "personagem",
    label: "Personagem & Atributos",
    banner: {
      src: "/images/tabs/personagem.jpg",
      alt: "Bruxa de chapéu com olhos verdes brilhantes, ao lado de uma fada presa em um pote",
      caption: "Quem ela é, de onde veio e o que a floresta lhe deu.",
      position: "center 28%",
    },
  },
  {
    id: "pericias",
    label: "Perícias",
    banner: {
      src: "/images/tabs/pericias.jpg",
      alt: "Bruxa de pele verde segurando uma criatura mágica em uma biblioteca antiga",
      caption: "Ofícios aprendidos entre frascos, feras e grimórios.",
      position: "center 25%",
    },
  },
  {
    id: "equipamentos",
    label: "Equipamentos",
    banner: {
      src: "/images/tabs/equipamentos.jpg",
      alt: "Mochila de couro aberta revelando frascos, ervas e ferramentas de bruxaria",
      caption: "O peso da jornada e as ferramentas do ofício.",
      position: "center 30%",
    },
  },
  {
    id: "sobrevivencia",
    label: "Sobrevivência",
    banner: {
      src: "/images/tabs/sobrevivencia.jpg",
      alt: "Acampamento na floresta escura com fogueira e sombras de árvores",
      caption: "O que a mata oferece e o que cobra em troca.",
      position: "center 35%",
    },
  },
  {
    id: "condicoes",
    label: "Condições",
    banner: {
      src: "/images/tabs/condicoes.jpg",
      alt: "Bruxa ajoelhada com runas brilhantes ao redor, expressão de dor e poder",
      caption: "Marcas do perigo e da magia no corpo e na mente.",
      position: "center 30%",
    },
  },
  {
    id: "rituais",
    label: "Rituais",
    banner: {
      src: "/images/tabs/rituais.jpg",
      alt: "Círculo ritualístico com velas, símbolos antigos e energia mágica",
      caption: "Poder antigo invocado por sangue, seiva e vontade.",
      position: "center 25%",
    },
  },
  {
    id: "investigacao",
    label: "Investigação",
    banner: {
      src: "/images/tabs/investigacao.jpg",
      alt: "Mesa com mapas, pistas, cartas e uma lupa sobre evidências",
      caption: "O fio que une as pistas e revela a verdade oculta.",
      position: "center 30%",
    },
  },
] as const;

type AbaId = (typeof ABAS)[number]["id"];

/** Gera um id único fora do render (chamado só em eventos de clique). */
function gerarIdUnico(prefixo: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${prefixo}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export default function FichaClient() {
  const params = useParams();
  const router = useRouter();
  const { sessao } = useAuth();
  const { fichas, carregando: carregandoLista, obter, salvar, statusSync, getStatusSync, forcarSync } = useFichas();

  const fichaId = params.id as string;
  const [ficha, setFicha] = useState<Ficha | null>(null);
  /** Espelho sempre atualizado da ficha — evita gravar payload com closure antiga. */
  const fichaRef = useRef<Ficha | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [abaAtiva, setAbaAtiva] = useState<AbaId>("personagem");
  /** Modo de defesa ativa atual — Aparar, Bloquear ou Esquivar (gasta reação). Estado LOCAL da cena. */
  const [modoDefesaAtiva, setModoDefesaAtiva] = useState<ModoDefesaAtiva>("nenhum");
  // Status de sincronização da ficha atual (do useFichas)
  const statusSyncAtual: StatusSincronizacao = fichaId ? getStatusSync(fichaId) : "sincronizado";

  // Estados transientes do retrato (upload imediato — não depende de salvar)
  const [formRetratoPreview, setFormRetratoPreview] = useState<string | null>(null);
  const [retratoEnviando, setRetratoEnviando] = useState(false);
  const [retratoErroMensagem, setRetratoErroMensagem] = useState<string | null>(null);
  /** Erro de sincronização do retrato (NÃO fatal — não substitui a ficha, ver A5). */
  const [retratoSyncErro, setRetratoSyncErro] = useState<string | null>(null);
  const retratoInputRef = useRef<HTMLInputElement>(null);

  /** Rascunho do nome: permite apagar tudo enquanto digita; commita no blur/Enter (A8). */
  const [nomeRascunho, setNomeRascunho] = useState<string | null>(null);

  /** Commita o rascunho do nome: vazio restaura o último nome válido. */
  const aoComitarNome = () => {
    if (nomeRascunho === null) return;
    const limpo = nomeRascunho.trim().slice(0, 40);
    setNomeRascunho(null);
    if (limpo && limpo !== ficha?.nome) {
      aoMudarCampo({ nome: limpo });
    }
    // rascunho vazio → simplesmente descarta; o último nome válido volta a aparecer
  };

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

  // Investigação: estados de PI e feedback
  const [avisoInvestigacao, setAvisoInvestigacao] = useState<string | null>(null);
  const [ajustandoMaximoPI, setAjustandoMaximoPI] = useState(false);
  const [formMaximoPI, setFormMaximoPI] = useState(0);




  // Alquimia: coleta e preparo
  const [resultadoColetaAlquimia, setResultadoColetaAlquimia] = useState<ResultadoColetaAlquimia | null>(null);
  const [formColetaInstinto, setFormColetaInstinto] = useState(0);
  const [formColetaSobrevivencia, setFormColetaSobrevivencia] = useState(0);
  const [formColetaFerramenta, setFormColetaFerramenta] = useState(true);
  const [formColetaIngredienteId, setFormColetaIngredienteId] = useState("");
  const [resultadoPreparo, setResultadoPreparo] = useState<ResultadoPreparo | null>(null);
  const [formPreparoSaber, setFormPreparoSaber] = useState(0);
  const [formPreparoAlquimia, setFormPreparoAlquimia] = useState(0);
  const [formPreparoKit, setFormPreparoKit] = useState(true);
  const [formPreparoReceitaId, setFormPreparoReceitaId] = useState("");

  // Sucata: coleta, desmontagem, fabricação
  const [resultadoColetaSucata, setResultadoColetaSucata] = useState<ResultadoColetaSucata | null>(null);
  const [formColetaSucataInstinto, setFormColetaSucataInstinto] = useState(0);
  const [formColetaSucataPercepcao, setFormColetaSucataPercepcao] = useState(0);
  const [formColetaSucataFerramentas, setFormColetaSucataFerramentas] = useState(true);
  const [formColetaSucataRaridade, setFormColetaSucataRaridade] = useState<"comum" | "incomum" | "raro" | "precioso">("comum");
  const [formColetaSucataMaterialId, setFormColetaSucataMaterialId] = useState("");
  const [resultadoDesmontagem, setResultadoDesmontagem] = useState<ResultadoDesmontagem | null>(null);
  const [formDesmontagemSaber, setFormDesmontagemSaber] = useState(0);
  const [formDesmontagemCiencias, setFormDesmontagemCiencias] = useState(0);
  const [formDesmontagemFerramentas, setFormDesmontagemFerramentas] = useState(true);
  const [formDesmontagemRaridade, setFormDesmontagemRaridade] = useState<"comum" | "incomum" | "raro" | "precioso">("comum");
  const [formDesmontagemMaterialId, setFormDesmontagemMaterialId] = useState("");
  const [resultadoFabricacao, setResultadoFabricacao] = useState<ResultadoFabricacao | null>(null);
  const [formFabricacaoSaber, setFormFabricacaoSaber] = useState(0);
  const [formFabricacaoProfissao, setFormFabricacaoProfissao] = useState(0);
  const [formFabricacaoFerramentas, setFormFabricacaoFerramentas] = useState(true);
  const [formFabricacaoReceitaId, setFormFabricacaoReceitaId] = useState("");

  // Retrato: controle de erro de carregamento
  const [retratoErro, setRetratoErro] = useState(false);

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
          fichaRef.current = data;
          setFicha(data);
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

  // Edição direta: toda mudança persiste via auto-save (localStorage + debounced no Firestore).
  // Lê sempre de fichaRef para nunca gravar payload montado a partir de closure antiga.
  const aoMudarCampo = useCallback((atualizacao: Partial<Ficha>) => {
    const base = fichaRef.current;
    if (!base) return;
    const fichaAtualizada: Ficha = { ...base, ...atualizacao, atualizadaEm: new Date().toISOString() };
    fichaRef.current = fichaAtualizada;
    setFicha(fichaAtualizada);
    salvar(fichaAtualizada); // debounced auto-save
  }, [salvar]);

  /** Reset do erro de carregamento da imagem quando a URL do retrato muda. */
  const urlRetratoAnteriorRef = useRef<string | null>(null);
  const urlRetratoAtual = ficha?.retrato?.url ?? null;
  useEffect(() => {
    if (urlRetratoAnteriorRef.current !== urlRetratoAtual) {
      urlRetratoAnteriorRef.current = urlRetratoAtual;
      setRetratoErro(false);
    }
  }, [urlRetratoAtual]);

  /** Scroll da aba selecionada para dentro da viewport (B2). */
  const rolarAbaParaVisivel = useCallback((abaId: AbaId) => {
    const tab = document.getElementById(`tab-${abaId}`);
    if (tab) {
      tab.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
  }, []);

  if (!sessao) return null; // redirecionamento tratado no useEffect

  // Recalcula status máximos baseados nos atributos da ficha
  const statusMaximos = {
    vitalidade: 8 * (ficha?.atributos.corpo ?? 0),
    seiva: 3 + (ficha?.atributos.saber ?? 0) + (ficha?.atributos.vontade ?? 0),
    sanidade: 8 * (ficha?.atributos.vontade ?? 0),
  };

  // Recalcula defesas a partir de atributos, perícias e inventário
  const defesas = calcularDefesas(
    ficha?.atributos ?? { corpo: 0, instinto: 0, saber: 0, vontade: 0 },
    ficha?.pericias ?? [],
    ficha?.equipamentos ?? [],
  );

  // Avisos de condições que afetam a defesa (reação indisponível, etc.)
  const avisosDefesa = avisosCondicaoDefesa(ficha?.condicoes ?? []);

  // Ver se a reação está bloqueada por condição (ex.: Atordoado)
  const reacaoBloqueada = condicoesQueBloqueiamReacao(ficha?.condicoes ?? []);

  const statusAtuais = ficha?.statusAtuais ?? { vitalidade: 0, seiva: 0, sanidade: 0 };

  const aoVoltar = () => router.push("/fichas");

  /** Cabeçalho compacto (slim top bar) — B1 */
  const renderCabecalhoCompacto = () => (
    <header className="cabecalho-compacto" role="banner">
      <button
        type="button"
        onClick={aoVoltar}
        className="cabecalho-compacto__voltar"
        aria-label="Voltar para lista de fichas"
        title="Voltar"
      >
        <ChevronLeftIcon className="h-5 w-5" aria-hidden="true" />
      </button>
      <div className="cabecalho-compacto__centro">
        <h1 className="cabecalho-compacto__nome truncate" title={ficha?.nome ?? ""}>
          {ficha?.nome ?? "Carregando…"}
        </h1>
        <div className="cabecalho-compacto__chips">
          {ficha?.classe && (
            <span className="chip chip--classe" title={ROTULO_CLASSE[ficha.classe]}>
              {ROTULO_CLASSE[ficha.classe]}
            </span>
          )}
          {ficha?.afinidadeElemental && (
            <span className="chip chip--afinidade" title={`Afinidade: ${ROTULO_AFINIDADE[ficha.afinidadeElemental]}`}>
              {ROTULO_AFINIDADE[ficha.afinidadeElemental]}
            </span>
          )}
          <span className="chip chip--lt" title={`Lótus: ${ficha?.lt ?? 0}`}>
            {ficha?.lt ?? 0} LT
          </span>
        </div>
      </div>
      <div className="cabecalho-compacto__sync" aria-live="polite" aria-atomic="true">
        {statusSyncAtual === "salvando" && (
          <span className="sync-indicator sync-indicator--salvando" title="Salvando…">
            <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" aria-hidden="true"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" fill="none"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/></svg>
          </span>
        )}
        {statusSyncAtual === "salvo" && (
          <span className="sync-indicator sync-indicator--salvo" title="Salvo">
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"/></svg>
          </span>
        )}
        {statusSyncAtual === "erro" && (
          <span className="sync-indicator sync-indicator--erro" title="Erro ao sincronizar — salvo localmente">
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/></svg>
          </span>
        )}
        {statusSyncAtual === "sincronizado" && (
          <span className="sync-indicator sync-indicator--sincronizado" title="Sincronizado">
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
          </span>
        )}
      </div>
    </header>
  );

  /** Handler para upload de arquivo de retrato: valida, redimensiona, envia ao Cloudinary. */
  const aoMudarRetratoFile = async (evento: React.ChangeEvent<HTMLInputElement>) => {
    const file = evento.target.files?.[0];
    if (!file) return; // usuário cancelou — mantém retrato atual

    // 1) Validação client-side
    const validacao = validarArquivoRetrato(file);
    if (!validacao.ok) {
      setRetratoErroMensagem(validacao.motivo ?? "Arquivo inválido.");
      return;
    }

    // 2) Preview imediato (object URL do arquivo original) APENAS durante o envio
    const previewUrl = URL.createObjectURL(file);
    setFormRetratoPreview(previewUrl);
    setRetratoErroMensagem(null);
    setRetratoSyncErro(null);
    setRetratoErro(false); // nova foto deve renderizar mesmo se a URL anterior falhou
    setRetratoEnviando(true);

    try {
      // 3) Redimensiona (canvas → WebP/JPEG ≤ 800px)
      const blob = await downscaleImagem(file);

      // 4) Upload para Cloudinary com progresso
      const resultado = await uploadRetratoCloudinary(blob, () => {
        // progresso silencioso; poderíamos atualizar estado se quiséssemos barra visual
      });

      if (!resultado.ok) {
        throw new Error(resultado.erro ?? "Falha no upload.");
      }

      // 5) Sucesso: URL segura é persistida imediatamente no Firestore
      // (não depende de botão salvar — edição direta na ficha).
      const url = resultado.secure_url!;
      const base = fichaRef.current;
      // Alt canônico gerado no upload: "<nome> — retrato do personagem".
      // Nome só é usado AQUI; mudanças posteriores de nome não alteram o alt.
      const nomeBase = base?.nome.trim() || "Retrato do personagem";
      const alt = base?.nome.trim() ? `${nomeBase} — retrato do personagem` : "Retrato do personagem";

      if (base) {
        const fichaAtualizada: Ficha = {
          ...base,
          retrato: { url, alt },
          atualizadaEm: new Date().toISOString(),
        };
        fichaRef.current = fichaAtualizada;
        setFicha(fichaAtualizada);
        try {
          await forcarSync(fichaId, fichaAtualizada);
        } catch {
          // Não fatal: a foto está visível e o backup local existe (A5).
          setRetratoSyncErro("A foto foi enviada, mas não foi possível salvar o retrato no servidor. Verifique sua conexão e tente novamente.");
        }
      }
    } catch (err) {
      setRetratoErroMensagem(err instanceof Error ? err.message : "Erro desconhecido ao enviar a foto.");
    } finally {
      // Preview era só do envio em andamento: limpa sempre (sucesso, erro ou remoção).
      URL.revokeObjectURL(previewUrl);
      setFormRetratoPreview(null);
      setRetratoEnviando(false);
      // limpa o input para permitir re-selecionar o mesmo arquivo
      if (retratoInputRef.current) {
        retratoInputRef.current.value = "";
      }
    }
  };

  /** Remove o retrato atual e persiste a remoção imediatamente no Firestore. */
  const aoLimparRetrato = async () => {
    if (retratoEnviando) {
      setRetratoErroMensagem("Aguarde o envio da foto terminar antes de remover.");
      return;
    }
    if (!window.confirm("Remover o retrato do personagem?")) return;
    setFormRetratoPreview(null);
    setRetratoErroMensagem(null);
    setRetratoSyncErro(null);
    setRetratoErro(false);
    const base = fichaRef.current;
    if (!base) return;
    const fichaAtualizada: Ficha = {
      ...base,
      retrato: null,
      atualizadaEm: new Date().toISOString(),
    };
    fichaRef.current = fichaAtualizada;
    setFicha(fichaAtualizada);
    try {
      await forcarSync(fichaId, fichaAtualizada);
    } catch {
      setRetratoSyncErro("Não foi possível remover o retrato no servidor. Verifique sua conexão e tente novamente.");
    }
  };

  /** Repete o forcarSync com a ficha mais recente do ref (alerta de sync do retrato). */
  const aoTentarSyncRetratoNovamente = async () => {
    const base = fichaRef.current;
    if (!base) return;
    setRetratoSyncErro(null);
    try {
      await forcarSync(fichaId, base);
    } catch {
      setRetratoSyncErro("Ainda não foi possível sincronizar com o servidor. A foto está salva neste dispositivo.");
    }
  };

  const aoMudarAtributo = (atributo: keyof Atributos, delta: number) => {
    if (!ficha) return;
    const novosAtributos = { ...ficha.atributos, [atributo]: Math.max(0, Math.min(5, ficha.atributos[atributo] + delta)) };
    // Aumenta de atributo → recalcula máximos; reduz → clamp dos atuais
    const novosMaximos = {
      vitalidade: 8 * novosAtributos.corpo,
      seiva: 3 + novosAtributos.saber + novosAtributos.vontade,
      sanidade: 8 * novosAtributos.vontade,
    };
    const statusAtual = ficha.statusAtuais;
    const statusClampado = {
      vitalidade: Math.min(statusAtual.vitalidade, novosMaximos.vitalidade),
      seiva: Math.min(statusAtual.seiva, novosMaximos.seiva),
      sanidade: Math.min(statusAtual.sanidade, novosMaximos.sanidade),
    };
    aoMudarCampo({ atributos: novosAtributos, statusAtuais: statusClampado });
  };

  /** Troca a classe/tradição; reinicia os rituais para a nova tradição. */
  const aoMudarClasse = (classe: Classe | null) => {
    if (!ficha) return;
    aoMudarCampo({
      classe,
      rituais: classe !== ficha.classe ? garantirRituais(ficha.rituais, classe) : ficha.rituais,
    });
  };

  const aoMudarStatusAtual = (status: keyof typeof statusAtuais, delta: number) => {
    if (!ficha) return;
    const maximo = status === "vitalidade" ? statusMaximos.vitalidade
      : status === "seiva" ? statusMaximos.seiva
      : statusMaximos.sanidade;
    const novoValor = Math.max(0, Math.min(maximo, (ficha.statusAtuais[status] ?? 0) + delta));
    aoMudarCampo({ statusAtuais: { ...ficha.statusAtuais, [status]: novoValor } });
  };

  /** Ajusta o bônus de treinamento (0–2) de uma perícia na ficha. Persiste via auto-save. */
  const aoMudarBonus = (periciaId: string, delta: number) => {
    if (!ficha) return;
    const periciasAtualizadas = ficha.pericias.map((p) =>
      p.id === periciaId ? { ...p, bonus: limitarBonus(p.bonus + delta) } : p,
    );
    aoMudarCampo({ pericias: periciasAtualizadas });
  };

  // ── Equipamentos: saldo, inventário, catálogo ───────────────────────

  /** Saldo em vigor (ficha.lt; já reflete compras/ajustes locais). */
  const saldoEmVigor = ficha?.lt ?? 0;

  /** Ajusta o saldo (compras ou ajuste manual do Mestre/jogador). */
  const aoMudarSaldo = (novoSaldo: number) => {
    aoMudarCampo({ lt: Math.max(0, novoSaldo) });
  };

  /** Remove um item do inventário (recálculo de carga imediato, com confirmação). */
  const aoRemoverItem = (itemId: string) => {
    if (!ficha) return;
    const item = ficha.equipamentos.find((e) => e.id === itemId);
    if (item && !window.confirm(`Remover "${item.nome}" do inventário?`)) return;
    aoMudarCampo({ equipamentos: ficha.equipamentos.filter((e) => e.id !== itemId) });
  };

  /** Altera a quantidade de um item do inventário (mínimo 1). */
  const aoMudarQuantidade = (itemId: string, delta: number) => {
    if (!ficha) return;
    const equipamentosAtualizados = ficha.equipamentos.map((e) => {
      if (e.id !== itemId) return e;
      const novaQtd = Math.max(1, e.quantidade + delta);
      return { ...e, quantidade: novaQtd };
    });
    aoMudarCampo({ equipamentos: equipamentosAtualizados });
  };

  /** Alterna `equipado`. */
  const aoAlternarEquipado = (itemId: string) => {
    if (!ficha) return;
    const equipamentosAtualizados = ficha.equipamentos.map((e) =>
      e.id === itemId ? { ...e, equipado: !e.equipado } : e,
    );
    aoMudarCampo({ equipamentos: equipamentosAtualizados });
  };

  /** Tenta comprar um item do catálogo; mostra mensagem de sucesso/erro. */
  const aoComprarDoCatalogo = (item: ItemCatalogo) => {
    if (!ficha) return;
    setMensagemCompra(null); // limpa anterior
    const resultado = comprarItem(ficha.lt, ficha.equipamentos, {
      nome: item.nome,
      categoria: item.categoria,
      custoLT: item.custoLT,
      slots: item.slots,
      descricao: item.descricao,
      bonusDefesa: item.bonusDefesa,
      qualidade: item.qualidade,
      usos: item.usos,
      usosMax: item.usosMax,
    });
    if (resultado.ok) {
      aoMudarCampo({ lt: resultado.saldoLT, equipamentos: resultado.inventario });
      setMensagemCompra({ tipo: "sucesso", texto: `Comprou ${item.nome} (−${item.custoLT} LT).` });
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
      custoLT: customCusto,
      slots: customSlots,
      descricao: customDesc.trim() || undefined,
    }, customQtd);
    aoMudarCampo({ equipamentos: equipamentosAtualizados });
    // Limpa formulário
    setCustomNome(""); setCustomCusto(0); setCustomSlots(1); setCustomDesc(""); setCustomQtd(1);
  };

  // ── Sobrevivência: Desgaste e Provisões ────────────────────────────────

  /** Muda o Desgaste (±1 ou ±2) aplicando a regra de drenagem ao atingir nível 3. */
  const aoMudarCansaco = (delta: number) => {
    if (!ficha) return;
    const { cansaco, vitalidade, drenouVitalidade } = mudarCansaco(
      ficha.cansaco,
      ficha.statusAtuais.vitalidade,
      delta,
    );
    aoMudarCampo({ cansaco, statusAtuais: { ...ficha.statusAtuais, vitalidade } });
    if (drenouVitalidade) {
      // Feedback opcional: pode adicionar toast/log se quiser
    }
  };

  /** Troca o estado da reserva compartilhada de provisões. */
  const aoMudarProvisoes = (novo: EstadoProvisoes) => {
    aoMudarCampo({ provisoes: novo });
  };

  // ── Sobrevivência: recursos pessoais ────────────────────────────────────
  // Modal/formulário vivem em AbaSobrevivencia; aqui só grava na ficha.

  /** Salva o recurso (id null = novo) vindo do formulário da aba. */
  const aoSalvarRecurso = (id: string | null, nome: string, quantidade: number, unidade: string) => {
    if (!ficha || !nome.trim()) return;
    const recursos = ficha.sobrevivencia ?? [];
    const recursosAtualizados = id === null
      ? [...recursos, { id: gerarIdUnico("rec"), nome: nome.trim(), quantidade, unidade }]
      : recursos.map((r) => (r.id === id ? { ...r, nome: nome.trim(), quantidade, unidade } : r));
    aoMudarCampo({ sobrevivencia: recursosAtualizados });
  };

  /** Remove um recurso pessoal (com confirmação). */
  const aoRemoverRecurso = (recursoId: string) => {
    if (!ficha) return;
    const recurso = (ficha.sobrevivencia ?? []).find((r) => r.id === recursoId);
    if (recurso && !window.confirm(`Remover o recurso "${recurso.nome}"?`)) return;
    aoMudarCampo({ sobrevivencia: (ficha.sobrevivencia ?? []).filter((r) => r.id !== recursoId) });
  };

  // ── Sobrevivência: Sinais da Mata ───────────────────────────────────────
  // Modal/formulário vivem em AbaSobrevivencia; aqui só grava na ficha.

  /** Salva o Sinal da Mata (id null = novo) vindo do formulário da aba. */
  const aoSalvarSinalMata = (id: string | null, tipo: TipoSinalMata, descricao: string, local: string, notas: string) => {
    if (!ficha || !descricao.trim()) return;
    const sinais = ficha.sinaisMata ?? [];
    const sinaisAtualizados = id === null
      ? adicionarSinalMata(sinais, criarSinalMata(tipo, descricao.trim(), local.trim(), notas.trim()))
      : sinais.map((sinal) =>
          sinal.id === id
            ? { ...sinal, tipo, descricao: descricao.trim(), local: local.trim() || undefined, notas: notas.trim() || undefined }
            : sinal,
        );
    aoMudarCampo({ sinaisMata: sinaisAtualizados });
  };

  /** Remove um Sinal da Mata (com confirmação). */
  const aoRemoverSinalMata = (sinalId: string) => {
    if (!ficha) return;
    const sinal = (ficha.sinaisMata ?? []).find((s) => s.id === sinalId);
    if (sinal && !window.confirm(`Remover o sinal "${sinal.descricao}"?`)) return;
    aoMudarCampo({ sinaisMata: removerSinalMata(ficha.sinaisMata ?? [], sinalId) });
  };

  /** Limpa todos os Sinais da Mata (nova região, nova investigação; com confirmação). */
  const aoLimparSinaisMata = () => {
    if (!ficha) return;
    if ((ficha.sinaisMata?.length ?? 0) > 0 && !window.confirm("Remover TODOS os Sinais da Mata anotados?")) return;
    aoMudarCampo({ sinaisMata: limparSinaisMata() });
  };

  // ── Condições: toggles e durações (rastreamento ao vivo) ──────────────

  /** Liga/desliga uma condição (auto-save). */
  const aoAlternarCondicao = (id: CondicaoId, ativa: boolean) => {
    if (!ficha) return;
    aoMudarCampo({ condicoes: alternarCondicao(ficha.condicoes, id, ativa) });
  };

  /** Define a duração anotada de uma condição ("3 rodadas", "1 cena"…). */
  const aoMudarDuracaoCondicao = (id: CondicaoId, duracao: string) => {
    if (!ficha) return;
    aoMudarCampo({ condicoes: definirDuracao(ficha.condicoes, id, duracao) });
  };

  // ── Rituais: conjurar com teste de dados, Seiva e indicador "usado na cena" ─────────────────────

  /** Conjura um ritual: rola o teste (3d6 + Atributo + Perícia), aplica regras de Seiva e marca "usado na cena". */
  const aoConjurarRitual = (ritualId: string) => {
    if (!ficha) return;
    const seivaAtual = ficha.statusAtuais.seiva;
    const atributos = ficha.atributos;
    // Converte perícias da ficha para o formato esperado (Record<string, {bonus}>)
    const pericias: Record<string, { bonus: number }> = {};
    for (const p of ficha.pericias) {
      pericias[p.id] = { bonus: p.bonus };
    }
    // Para testes opostos, usamos a Defesa do alvo se houver (por enquanto, não há alvo selecionado na UI)
    const resultado = tentarConjurarRitual(ritualId, seivaAtual, atributos, pericias);

    if (!resultado.sucesso) {
      // FALHA: mostra aviso com detalhes do teste, perde 1 Seiva, não marca como usado na cena
      let aviso = resultado.aviso ?? "Não foi possível conjurar o ritual.";
      if (resultado.detalhesTeste) {
        aviso += ` [${resultado.detalhesTeste.rotulo} vs CD ${resultado.detalhesTeste.cd}]`;
      }
      setAvisoRitual(aviso);
      // Aplica a perda de 1 Seiva na falha
      aoMudarCampo({
        statusAtuais: { ...ficha.statusAtuais, seiva: resultado.seivaResultante },
      });
      return;
    }

    // SUCESSO: paga custo de Seiva, marca como usado na cena, mostra efeito
    setAvisoRitual(null);
    let mensagemSucesso = `✨ ${resultado.efeitoAplicado}`;
    if (resultado.custoAdicional) {
      mensagemSucesso += ` | Custo adicional: ${resultado.custoAdicional}`;
    }
    if (resultado.detalhesTeste) {
      mensagemSucesso += ` [${resultado.detalhesTeste.rotulo} vs CD ${resultado.detalhesTeste.cd} = SUCESSO]`;
    }
    setAvisoRitual(mensagemSucesso);

    aoMudarCampo({
      statusAtuais: { ...ficha.statusAtuais, seiva: resultado.seivaResultante },
      rituais: marcarUsadoNaCena(ficha.rituais, ritualId),
    });
  };

  /** Alterna manualmente o indicador "usado na cena" de um ritual. */
  const aoAlternarUsadoNaCena = (ritualId: string) => {
    setAvisoRitual(null);
    if (!ficha) return;
    aoMudarCampo({ rituais: alternarUsadoNaCena(ficha.rituais, ritualId) });
  };

  /** Encerra a cena: limpa todos os indicadores "usado na cena". */
  const aoEncerrarCena = () => {
    if (!ficha) return;
    aoMudarCampo({ rituais: resetarUsadosNaCena(ficha.rituais) });
  };

  // ── Investigação: PI (Pontos Investigativos) ────────────────────────────

  /** Ganha PI no pool compartilhado. */
  const aoGanharPI = (quantidade: number) => {
    if (!ficha) return;
    const novoEstado = ganharPI(ficha.investigacao, quantidade);
    aoMudarCampo({ investigacao: novoEstado });
    setAvisoInvestigacao(`+${quantidade} PI (pool: ${novoEstado.pool})`);
  };

  /** Gasta PI em uma habilidade investigativa. */
  const aoGastarPI = (habilidade: HabilidadeInvestigativaId) => {
    if (!ficha) return;
    const { sucesso, estado, aviso } = gastarPI(ficha.investigacao, habilidade);
    if (!sucesso) {
      setAvisoInvestigacao(aviso ?? "PI insuficientes.");
      return;
    }
    aoMudarCampo({ investigacao: estado });
    setAvisoInvestigacao(`✓ ${ROTULO_HABILIDADE_INVESTIGATIVA[habilidade]} (${CUSTO_PI_HABILIDADE[habilidade]} PI) — pool: ${estado.pool}`);
  };

  /** Inicia nova investigação (reseta pool). */
  const aoIniciarInvestigacao = (maximoRecomendado: number) => {
    if (!ficha) return;
    const novoEstado = iniciarInvestigacao(ficha.investigacao, maximoRecomendado);
    aoMudarCampo({ investigacao: novoEstado });
    setAvisoInvestigacao(`Nova investigação iniciada (máx. recomendado: ${maximoRecomendado} PI).`);
    setFormMaximoPI(maximoRecomendado);
    setAjustandoMaximoPI(false);
  };

  /** Encerra investigação atual (reseta tudo; com confirmação). */
  const aoEncerrarInvestigacao = () => {
    if (!ficha) return;
    if (!window.confirm("Encerrar a investigação atual? O pool de PI será resetado.")) return;
    const novoEstado = encerrarInvestigacao(ficha.investigacao);
    aoMudarCampo({ investigacao: novoEstado });
    setAvisoInvestigacao("Investigação encerrada — pool de PI resetado.");
    setFormMaximoPI(0);
    setAjustandoMaximoPI(false);
  };

  /** Ajusta o máximo recomendado (referência visual). */
  const aoAjustarMaximoPI = (maximoRecomendado: number) => {
    if (!ficha) return;
    const novoEstado = ajustarMaximoPI(ficha.investigacao, maximoRecomendado);
    aoMudarCampo({ investigacao: novoEstado });
    setAvisoInvestigacao(`Máximo recomendado ajustado para ${maximoRecomendado} PI.`);
    setAjustandoMaximoPI(false);
  };

  /** Estado de carga derivado (sempre sincronizado com o inventário). */
  const carga = estadoCarga(ficha?.equipamentos ?? []);

  const renderAba = () => {
    if (!ficha) return null;

    switch (abaAtiva) {
      case "personagem": return (
        <AbaPersonagem
          ficha={ficha}
          atributos={ficha.atributos}
          statusMaximos={statusMaximos}
          statusAtuais={statusAtuais}
          aoMudarAtributo={aoMudarAtributo}
          aoMudarStatusAtual={aoMudarStatusAtual}
          aoMudarCampo={aoMudarCampo}
        />
      );

      case "pericias": {
        return (
          <AbaPericias
            pericias={ficha.pericias}
            atributos={ficha.atributos}
            classe={ficha.classe}
            aoMudarBonus={aoMudarBonus}
          />
        );
      }

      case "equipamentos": return (
        <div className="space-y-4">
          {/* Cabeçalho: Saldo LT + Carga + Defesa Ativa */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* Saldo LT */}
            <div className="rounded border border-borda bg-background p-4 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h3 className="font-display text-lg font-semibold text-foreground">Saldo</h3>
                <span className="text-2xl font-semibold text-foreground tabular-nums">{saldoEmVigor} LT</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <button onClick={() => aoMudarSaldo(saldoEmVigor - 10)} disabled={saldoEmVigor < 10} className="rounded border border-borda px-2 py-1 text-secondary-foreground hover:bg-secondary/10 disabled:opacity-30" title="−10 LT">−10</button>
                <button onClick={() => aoMudarSaldo(saldoEmVigor - 1)} disabled={saldoEmVigor < 1} className="rounded border border-borda px-2 py-1 text-secondary-foreground hover:bg-secondary/10 disabled:opacity-30" title="−1 LT">−1</button>
                <button onClick={() => aoMudarSaldo(saldoEmVigor + 1)} className="rounded border border-primary px-2 py-1 text-primary hover:bg-primary/10" title="+1 LT">+1</button>
                <button onClick={() => aoMudarSaldo(saldoEmVigor + 10)} className="rounded border border-primary px-2 py-1 text-primary hover:bg-primary/10" title="+10 LT">+10</button>
                <span className="text-xs text-muted ml-2">Ajuste direto (Mestre/Jogador)</span>
              </div>
            </div>

            {/* Carga / Slots */}
            <div className="rounded border border-borda bg-background p-4 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h3 className="font-display text-lg font-semibold text-foreground">Carga</h3>
                <span className={`text-2xl font-semibold tabular-nums ${carga.sobrecarregado ? "text-sangue" : "text-foreground"}`}>
                  {rotuloCarga(carga)}
                </span>
              </div>
              <div className="h-2 rounded-full bg-borda overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${carga.sobrecarregado ? "bg-sangue" : "bg-seiva"}`}
                  style={{ width: `${Math.min(100, (carga.slotsUsados / carga.capacidade) * 100)}%` }}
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

            {/* Defesa Ativa (maior bônus de proteção equipada) */}
            <div className="rounded border border-borda bg-background p-4 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h3 className="font-display text-lg font-semibold text-foreground">Defesa Ativa</h3>
                <span className="text-2xl font-semibold text-foreground tabular-nums">+{bonusDefesaAtivo(ficha.equipamentos)}</span>
              </div>
              <p className="text-xs text-muted">
                Apenas o maior bônus de proteção equipada se aplica (escudos contam como proteção).
              </p>
              <div className="h-2 rounded-full bg-borda overflow-hidden">
                <div
                  className="h-full transition-all duration-300 bg-seiva"
                  style={{ width: `${Math.min(100, (bonusDefesaAtivo(ficha.equipamentos) / 5) * 100)}%` }}
                />
              </div>
              <div className="text-xs text-muted flex justify-between">
                <span>Bônus atual</span>
                <span>Máx. típico: +5</span>
              </div>
            </div>
          </div>

          {/* Feedback de compra */}
          {mensagemCompra && (
            <div
              className={`rounded border p-3 text-sm ${
                mensagemCompra.tipo === "sucesso"
                  ? "border-secondary/40 bg-secondary/10 text-secondary-foreground"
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
            <h4 className="font-display text-md font-semibold text-foreground border-b border-borda pb-1">Inventário</h4>
            {ficha.equipamentos.length === 0 ? (
              <p className="text-sm text-muted text-center py-6">Inventário vazio.</p>
            ) : (
              <ul className="space-y-2">
                {ficha.equipamentos.map((e) => (
                  <li key={e.id} className="flex items-start justify-between gap-3 rounded border border-borda bg-superficie/50 p-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-secondary-foreground truncate">{e.nome}</span>
                        <span className="text-xs text-muted px-2 py-0.5 rounded bg-borda whitespace-nowrap">
                          {ROTULO_CATEGORIA[e.categoria as keyof typeof ROTULO_CATEGORIA] ?? e.categoria}
                        </span>
                        {e.equipado && (
                          <span className="text-xs text-secondary-foreground px-2 py-0.5 rounded bg-secondary/10 border border-secondary/30">Equipado</span>
                        )}
                      </div>
                      {e.descricao && <div className="text-sm text-muted mt-1 line-clamp-2">{e.descricao}</div>}
                      <div className="text-xs text-muted mt-1 flex flex-wrap gap-3">
                        <span>x{e.quantidade}</span>
                        <span>{e.slots} slot{e.slots !== 1 ? "s" : ""}/un</span>
                        <span>= <strong>{e.quantidade * e.slots}</strong> slots</span>
                        {e.custoLT != null && <span>{e.custoLT} LT (ref.)</span>}
                        {e.bonusDefesa != null && e.bonusDefesa > 0 && (
                          <span className="text-secondary-foreground">+{e.bonusDefesa} Def.</span>
                        )}
                        {e.usos != null && e.usosMax != null && (
                          <span className="text-accent-foreground">{e.usos}/{e.usosMax} usos</span>
                        )}
                        {e.qualidade && (
                          <span className="text-xs px-1.5 py-0.5 rounded bg-accent/20 text-accent-foreground border border-accent/30 capitalize">
                            {e.qualidade}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {/* Quantidade */}
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => aoMudarQuantidade(e.id, -1)}
                          disabled={e.quantidade <= 1}
                          title="Reduzir quantidade"
                          className="rounded border border-borda w-7 h-7 text-sm font-medium text-secondary-foreground hover:bg-secondary/10 disabled:opacity-30 disabled:cursor-not-allowed"
                        >
                          −
                        </button>
                        <span className="w-8 text-center text-sm font-medium text-foreground tabular-nums">{e.quantidade}</span>
                        <button
                          onClick={() => aoMudarQuantidade(e.id, 1)}
                          title="Aumentar quantidade"
                          className="rounded border border-borda w-7 h-7 text-sm font-medium text-secondary-foreground hover:bg-secondary/10 disabled:opacity-30 disabled:cursor-not-allowed"
                        >
                          +
                        </button>
                      </div>

                      {/* Equipado toggle */}
                      <button
                        onClick={() => aoAlternarEquipado(e.id)}
                        className={`rounded border px-2 py-1 text-xs font-medium whitespace-nowrap ${
                          e.equipado
                            ? "border-secondary bg-secondary/10 text-secondary-foreground"
                            : "border-borda text-muted hover:border-secondary hover:text-secondary-foreground"
                        }`}
                        title={e.equipado ? "Desequipar" : "Equipar"}
                      >
                        {e.equipado ? "Equipado" : "Equipar"}
                      </button>

                      {/* Remover */}
                      <button
                        onClick={() => aoRemoverItem(e.id)}
                        title="Remover do inventário"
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
            <h4 className="font-display text-md font-semibold text-foreground border-b border-borda pb-1">Catálogo do Sistema</h4>
            <p className="text-xs text-muted mb-2">Clique em <strong>Comprar</strong> para adquirir (verifica saldo e atualiza carga). Itens iguais se agrupam.</p>
            <div className="space-y-4 max-h-96 overflow-y-auto pr-2">
              {CATEGORIAS_DO_CATALOGO.map((cat) => {
                const itens = itensPorCategoria(cat);
                if (itens.length === 0) return null;
                return (
                  <details key={cat} className="group">
                    <summary className="cursor-pointer font-medium text-secondary-foreground flex items-center gap-2 py-1">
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
                              <span className="text-xs text-secondary-foreground px-2 py-0.5 rounded bg-secondary/10 border border-secondary/20 whitespace-nowrap">
                                {item.custoLT} LT
                              </span>
                              {item.bonusDefesa != null && item.bonusDefesa > 0 && (
                                <span className="text-xs text-secondary-foreground px-2 py-0.5 rounded bg-secondary/10 border border-secondary/20 whitespace-nowrap">
                                  +{item.bonusDefesa} Def.
                                </span>
                              )}
                              {item.qualidade && (
                                <span className="text-xs px-1.5 py-0.5 rounded bg-accent/20 text-accent-foreground border border-accent/30 capitalize">
                                  {item.qualidade}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-muted mt-0.5 line-clamp-1">{item.descricao}</p>
                          </div>
                          <button
                            onClick={() => aoComprarDoCatalogo(item)}
                            className="shrink-0 rounded border border-primary px-3 py-1 text-xs font-medium text-primary hover:bg-primary/10 disabled:opacity-50"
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

          {/* Item personalizado */}
          <details className="space-y-2 pt-2 border-t border-borda">
            <summary className="cursor-pointer font-medium text-secondary-foreground flex items-center gap-2 py-1">
              <span className="text-xs">▸</span>
              <span className="font-display text-md font-semibold text-foreground">Item personalizado (adicionar direto ao inventário)</span>
            </summary>
            <div className="space-y-2 pt-2">
              <p className="text-xs text-muted mb-2">Não custa LT; entra direto no inventário. Útil para itens concedidos pelo Mestre ou criados na mesa.</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                <input
                  value={customNome}
                  onChange={(e) => setCustomNome(e.target.value)}
                  placeholder="Nome do item"
                  className="rounded border border-borda bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted/50 focus:border-primary focus:outline-none"
                />
                <select
                  value={customCategoria}
                  onChange={(e) => setCustomCategoria(e.target.value as CategoriaEquipamento)}
                  className="rounded border border-borda bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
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
                  placeholder="Custo LT (ref.)"
                  className="rounded border border-borda bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
                />
                <input
                  type="number"
                  value={customSlots}
                  onChange={(e) => setCustomSlots(Math.max(1, Number(e.target.value) || 1))}
                  min={1}
                  placeholder="Slots/un"
                  className="rounded border border-borda bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
                />
                <input
                  type="number"
                  value={customQtd}
                  onChange={(e) => setCustomQtd(Math.max(1, Number(e.target.value) || 1))}
                  min={1}
                  placeholder="Quantidade"
                  className="rounded border border-borda bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
                />
                <input
                  value={customDesc}
                  onChange={(e) => setCustomDesc(e.target.value)}
                  placeholder="Descrição (opcional)"
                  className="rounded border border-borda bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted/50 focus:border-primary focus:outline-none sm:col-span-2 lg:col-span-3"
                />
                <button
                  onClick={aoAdicionarPersonalizado}
                  disabled={!customNome.trim()}
                  className="rounded bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                >
                  Adicionar ao inventário
                </button>
              </div>
            </div>
          </details>

          {/* ──────────────────────────────────────────────────────────────
               ALQUIMIA
          ────────────────────────────────────────────────────────────── */}
          <div className="space-y-2 pt-2 border-t border-borda">
            <h4 className="font-display text-md font-semibold text-foreground border-b border-borda pb-1 flex items-center gap-2">
              <span className="text-accent"><FlaskIcon aria-hidden="true" className="inline-block size-4 align-[-0.15em]" /></span> Alquimia
            </h4>
            <p className="text-xs text-muted mb-2">
              <strong>Regra:</strong> {REGRA_ALQUIMIA_GERAL}
            </p>

            {/* Inventário de ingredientes */}
            <div className="space-y-1.5">
              <h5 className="font-medium text-secondary-foreground">Ingredientes coletados</h5>
              {ficha.alquimia.ingredientes.length === 0 ? (
                <p className="text-sm text-muted text-center py-4">Nenhum ingrediente coletado.</p>
              ) : (
                <ul className="space-y-1">
                  {ficha.alquimia.ingredientes.map((ing) => {
                    const base = INGREDIENTES_BASE.find((i) => i.id === ing.id);
                    return (
                      <li key={ing.id} className="flex items-center justify-between gap-2 rounded border border-borda bg-superficie/50 p-2">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-medium text-foreground truncate">{base?.nome ?? ing.id}</span>
                            <span className="text-xs text-muted px-2 py-0.5 rounded bg-borda whitespace-nowrap">
                              {ROTULO_CATEGORIA_INGREDIENTE[base?.categoria as keyof typeof ROTULO_CATEGORIA_INGREDIENTE] ?? base?.categoria}
                            </span>
                          </div>
                          <p className="text-xs text-muted mt-0.5 line-clamp-1">{base?.descricao}</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            onClick={() => {
                              const novo = removerIngredientes(ficha.alquimia, [{ ingredienteId: ing.id, quantidade: 1 }]);
                              aoMudarCampo({ alquimia: novo });
                            }}
                            disabled={ing.quantidade <= 0}
                            className="rounded border border-borda w-7 h-7 text-sm font-medium text-secondary-foreground hover:bg-secondary/10 disabled:opacity-30"
                            title="Remover 1"
                          >
                            −
                          </button>
                          <span className="w-8 text-center text-sm font-medium text-foreground tabular-nums">{ing.quantidade}</span>
                          <button
                            onClick={() => {
                              const novo = adicionarIngredientes(ficha.alquimia, [{ ingredienteId: ing.id, quantidade: 1 }]);
                              aoMudarCampo({ alquimia: novo });
                            }}
                            className="rounded border border-borda w-7 h-7 text-sm font-medium text-secondary-foreground hover:bg-secondary/10 disabled:opacity-30"
                            title="Adicionar 1"
                          >
                            +
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Coleta de ingredientes */}
            <details className="group mt-2">
              <summary className="cursor-pointer font-medium text-secondary-foreground flex items-center gap-2 py-1">
                <span className="text-xs">▸</span> Coletar ingrediente (3d6 + Instinto + Sobrevivência)
              </summary>
              <div className="space-y-2 mt-2 ml-4 border-l border-borda pl-3 p-3 rounded bg-background">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <select
                    value={formColetaIngredienteId}
                    onChange={(e) => setFormColetaIngredienteId(e.target.value)}
                    className="rounded border border-borda bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
                  >
                    <option value="">Selecione o ingrediente</option>
                    {INGREDIENTES_BASE.map((ing) => (
                      <option key={ing.id} value={ing.id}>
                        {ing.nome} ({ROTULO_CATEGORIA_INGREDIENTE[ing.categoria]}) — CD {CD_COLETA_BASE}
                      </option>
                    ))}
                  </select>
                  <div className="flex items-center gap-2">
                    <label className="text-xs text-muted">Instinto</label>
                    <input
                      type="number"
                      value={formColetaInstinto}
                      onChange={(e) => setFormColetaInstinto(Math.max(0, Math.min(5, Number(e.target.value) || 0)))}
                      min={0}
                      max={5}
                      className="rounded border border-borda bg-background px-2 py-1 text-sm text-foreground w-16 focus:border-primary focus:outline-none"
                    />
                    <label className="text-xs text-muted">Sobrevivência</label>
                    <input
                      type="number"
                      value={formColetaSobrevivencia}
                      onChange={(e) => setFormColetaSobrevivencia(Math.max(0, Math.min(2, Number(e.target.value) || 0)))}
                      min={0}
                      max={2}
                      className="rounded border border-borda bg-background px-2 py-1 text-sm text-foreground w-16 focus:border-primary focus:outline-none"
                    />
                    <label className="flex items-center gap-1 text-xs text-muted">
                      <input
                        type="checkbox"
                        checked={formColetaFerramenta}
                        onChange={(e) => setFormColetaFerramenta(e.target.checked)}
                        className="rounded border-borda"
                      />
                      Ferramentas (kit herbalismo)
                    </label>
                  </div>
                </div>
                <button
                  onClick={() => {
                    if (!formColetaIngredienteId) return;
                    const ing = INGREDIENTES_BASE.find((i) => i.id === formColetaIngredienteId);
                    if (!ing) return;
                    const res = testarColetaAlquimia(
                      formColetaInstinto,
                      formColetaSobrevivencia,
                      formColetaFerramenta,
                      CD_COLETA_BASE,
                    );
                    setResultadoColetaAlquimia({ ...res, ingredienteId: ing.id });
                    if (res.sucesso && res.quantidade > 0) {
                      const novo = adicionarIngredientes(ficha.alquimia, [{ ingredienteId: ing.id, quantidade: res.quantidade }]);
                      aoMudarCampo({ alquimia: novo });
                    }
                  }}
                  disabled={!formColetaIngredienteId}
                  className="rounded border border-primary px-3 py-1.5 text-sm font-medium text-primary hover:bg-primary/10 disabled:opacity-50"
                >
                  Rolar coleta
                </button>
                {resultadoColetaAlquimia && (
                  <p className={`text-xs ${resultadoColetaAlquimia.sucesso ? "text-secondary-foreground" : "text-sangue"}`}>
                    {resultadoColetaAlquimia.descricao}
                  </p>
                )}
              </div>
            </details>

            {/* Preparo de poções */}
            <details className="group mt-2">
              <summary className="cursor-pointer font-medium text-secondary-foreground flex items-center gap-2 py-1">
                <span className="text-xs">▸</span> Preparar poção (3d6 + Saber + Alquimia) — Máx. 1 poção/rodada
              </summary>
              <div className="space-y-2 mt-2 ml-4 border-l border-borda pl-3 p-3 rounded bg-background">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <select
                    value={formPreparoReceitaId}
                    onChange={(e) => setFormPreparoReceitaId(e.target.value)}
                    className="rounded border border-borda bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
                  >
                    <option value="">Selecione a receita</option>
                    {RECEITAS_ALQUIMIA.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.nome} — CD {r.cd} — Custo: {r.ingredientes.map((i) => `${i.quantidade}x ${INGREDIENTES_BASE.find((b) => b.id === i.ingredienteId)?.nome ?? i.ingredienteId}`).join(", ")}
                      </option>
                    ))}
                  </select>
                  <div className="flex items-center gap-2">
                    <label className="text-xs text-muted">Saber</label>
                    <input
                      type="number"
                      value={formPreparoSaber}
                      onChange={(e) => setFormPreparoSaber(Math.max(0, Math.min(5, Number(e.target.value) || 0)))}
                      min={0}
                      max={5}
                      className="rounded border border-borda bg-background px-2 py-1 text-sm text-foreground w-16 focus:border-primary focus:outline-none"
                    />
                    <label className="text-xs text-muted">Alquimia</label>
                    <input
                      type="number"
                      value={formPreparoAlquimia}
                      onChange={(e) => setFormPreparoAlquimia(Math.max(0, Math.min(2, Number(e.target.value) || 0)))}
                      min={0}
                      max={2}
                      className="rounded border border-borda bg-background px-2 py-1 text-sm text-foreground w-16 focus:border-primary focus:outline-none"
                    />
                    <label className="flex items-center gap-1 text-xs text-muted">
                      <input
                        type="checkbox"
                        checked={formPreparoKit}
                        onChange={(e) => setFormPreparoKit(e.target.checked)}
                        className="rounded border-borda"
                      />
                      Kit de alquimia
                    </label>
                  </div>
                </div>
                <button
                  onClick={() => {
                    if (!formPreparoReceitaId) return;
                    const rec = RECEITAS_ALQUIMIA.find((r) => r.id === formPreparoReceitaId);
                    if (!rec) return;
                    const pode = podePreparar(ficha.alquimia, rec);
                    if (!pode.ok) {
                      setResultadoPreparo({
                        sucesso: false,
                        total: 0,
                        somaDados: 0,
                        bonus: 0,
                        receitaId: rec.id,
                        quantidadeProduzida: 0,
                        descricao: `Ingredientes insuficientes: ${pode.faltando.map((f) => `${f.nome} (tem ${f.tem}/${f.necessario})`).join(", ")}`,
                      });
                      return;
                    }
                    const res = testarPreparo(formPreparoSaber, formPreparoAlquimia, formPreparoKit, rec.cd);
                    setResultadoPreparo({ ...res, receitaId: rec.id });
                    if (res.sucesso) {
                      const novo = consumirIngredientes(ficha.alquimia, rec);
                      aoMudarCampo({ alquimia: novo });
                    }
                  }}
                  disabled={!formPreparoReceitaId}
                  className="rounded border border-primary px-3 py-1.5 text-sm font-medium text-primary hover:bg-primary/10 disabled:opacity-50"
                >
                  Preparar
                </button>
                {resultadoPreparo && (
                  <p className={`text-xs ${resultadoPreparo.sucesso ? "text-secondary-foreground" : "text-sangue"}`}>
                    {resultadoPreparo.descricao}
                  </p>
                )}
              </div>
            </details>
          </div>

          {/* ──────────────────────────────────────────────────────────────
               SUCATA E FABRICAÇÃO
          ────────────────────────────────────────────────────────────── */}
          <div className="space-y-2 pt-2 border-t border-borda">
            <h4 className="font-display text-md font-semibold text-foreground border-b border-borda pb-1 flex items-center gap-2">
              <span className="text-muted"><WrenchIcon aria-hidden="true" className="inline-block size-4 align-[-0.15em]" /></span> Sucata e Fabricação
            </h4>
            <p className="text-xs text-muted mb-2">
              <strong>Regra:</strong> {REGRA_SUCATA_GERAL}
            </p>

            {/* Inventário de materiais */}
            <div className="space-y-1.5">
              <h5 className="font-medium text-secondary-foreground">Materiais no inventário</h5>
              {ficha.sucata.materiais.length === 0 ? (
                <p className="text-sm text-muted text-center py-4">Nenhum material coletado.</p>
              ) : (
                <ul className="space-y-1">
                  {ficha.sucata.materiais.map((mat) => {
                    const base = MATERIAIS_BASE.find((m) => m.id === mat.id);
                    return (
                      <li key={mat.id} className="flex items-center justify-between gap-2 rounded border border-borda bg-superficie/50 p-2">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-medium text-foreground truncate">{base?.nome ?? mat.id}</span>
                            <span className="text-xs text-muted px-2 py-0.5 rounded bg-borda whitespace-nowrap">
                              {ROTULO_MATERIAL[base?.tipo as keyof typeof ROTULO_MATERIAL] ?? base?.tipo}
                            </span>
                            <span className="text-xs text-muted px-2 py-0.5 rounded bg-borda whitespace-nowrap capitalize">
                              {base?.raridade}
                            </span>
                          </div>
                          <p className="text-xs text-muted mt-0.5 line-clamp-1">{base?.descricao}</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            onClick={() => {
                              const novo = removerMateriais(ficha.sucata, [{ materialId: mat.id, quantidade: 1 }]);
                              aoMudarCampo({ sucata: novo });
                            }}
                            disabled={mat.quantidade <= 0}
                            className="rounded border border-borda w-7 h-7 text-sm font-medium text-secondary-foreground hover:bg-secondary/10 disabled:opacity-30"
                            title="Remover 1"
                          >
                            −
                          </button>
                          <span className="w-8 text-center text-sm font-medium text-foreground tabular-nums">{mat.quantidade}</span>
                          <button
                            onClick={() => {
                              const novo = adicionarMateriais(ficha.sucata, [{ materialId: mat.id, quantidade: 1 }]);
                              aoMudarCampo({ sucata: novo });
                            }}
                            className="rounded border border-borda w-7 h-7 text-sm font-medium text-secondary-foreground hover:bg-secondary/10 disabled:opacity-30"
                            title="Adicionar 1"
                          >
                            +
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Coleta de sucata */}
            <details className="group mt-2">
              <summary className="cursor-pointer font-medium text-secondary-foreground flex items-center gap-2 py-1">
                <span className="text-xs">▸</span> Coletar sucata (3d6 + Instinto + Percepção)
              </summary>
              <div className="space-y-2 mt-2 ml-4 border-l border-borda pl-3 p-3 rounded bg-background">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <select
                    value={formColetaSucataMaterialId}
                    onChange={(e) => setFormColetaSucataMaterialId(e.target.value)}
                    className="rounded border border-borda bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
                  >
                    <option value="">Selecione o material</option>
                    {MATERIAIS_BASE.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.nome} ({m.raridade}) — CD {CD_POR_RARIDADE[m.raridade]}
                      </option>
                    ))}
                  </select>
                  <div className="flex items-center gap-2">
                    <label className="text-xs text-muted">Instinto</label>
                    <input
                      type="number"
                      value={formColetaSucataInstinto}
                      onChange={(e) => setFormColetaSucataInstinto(Math.max(0, Math.min(5, Number(e.target.value) || 0)))}
                      min={0}
                      max={5}
                      className="rounded border border-borda bg-background px-2 py-1 text-sm text-foreground w-16 focus:border-primary focus:outline-none"
                    />
                    <label className="text-xs text-muted">Percepção</label>
                    <input
                      type="number"
                      value={formColetaSucataPercepcao}
                      onChange={(e) => setFormColetaSucataPercepcao(Math.max(0, Math.min(2, Number(e.target.value) || 0)))}
                      min={0}
                      max={2}
                      className="rounded border border-borda bg-background px-2 py-1 text-sm text-foreground w-16 focus:border-primary focus:outline-none"
                    />
                    <label className="flex items-center gap-1 text-xs text-muted">
                      <input
                        type="checkbox"
                        checked={formColetaSucataFerramentas}
                        onChange={(e) => setFormColetaSucataFerramentas(e.target.checked)}
                        className="rounded border-borda"
                      />
                      Ferramentas de coleta
                    </label>
                  </div>
                </div>
                <button
                  onClick={() => {
                    if (!formColetaSucataMaterialId) return;
                    const mat = MATERIAIS_BASE.find((m) => m.id === formColetaSucataMaterialId);
                    if (!mat) return;
                    const res = testarColetaSucata(
                      formColetaSucataInstinto,
                      formColetaSucataPercepcao,
                      formColetaSucataFerramentas,
                      mat.raridade,
                    );
                    setResultadoColetaSucata({ ...res, materialId: mat.id });
                    if (res.sucesso && res.quantidade > 0) {
                      const novo = adicionarMateriais(ficha.sucata, [{ materialId: mat.id, quantidade: res.quantidade }]);
                      aoMudarCampo({ sucata: novo });
                    }
                  }}
                  disabled={!formColetaSucataMaterialId}
                  className="rounded border border-primary px-3 py-1.5 text-sm font-medium text-primary hover:bg-primary/10 disabled:opacity-50"
                >
                  Rolar coleta
                </button>
                {resultadoColetaSucata && (
                  <p className={`text-xs ${resultadoColetaSucata.sucesso ? "text-secondary-foreground" : "text-sangue"}`}>
                    {resultadoColetaSucata.descricao}
                  </p>
                )}
              </div>
            </details>

            {/* Desmontagem */}
            <details className="group mt-2">
              <summary className="cursor-pointer font-medium text-secondary-foreground flex items-center gap-2 py-1">
                <span className="text-xs">▸</span> Desmontar item (3d6 + Saber + Ciências)
              </summary>
              <div className="space-y-2 mt-2 ml-4 border-l border-borda pl-3 p-3 rounded bg-background">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <select
                    value={formDesmontagemMaterialId}
                    onChange={(e) => setFormDesmontagemMaterialId(e.target.value)}
                    className="rounded border border-borda bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
                  >
                    <option value="">Selecione o material alvo</option>
                    {MATERIAIS_BASE.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.nome} ({m.raridade}) — CD {CD_POR_RARIDADE[m.raridade]}
                      </option>
                    ))}
                  </select>
                  <div className="flex items-center gap-2">
                    <label className="text-xs text-muted">Saber</label>
                    <input
                      type="number"
                      value={formDesmontagemSaber}
                      onChange={(e) => setFormDesmontagemSaber(Math.max(0, Math.min(5, Number(e.target.value) || 0)))}
                      min={0}
                      max={5}
                      className="rounded border border-borda bg-background px-2 py-1 text-sm text-foreground w-16 focus:border-primary focus:outline-none"
                    />
                    <label className="text-xs text-muted">Ciências</label>
                    <input
                      type="number"
                      value={formDesmontagemCiencias}
                      onChange={(e) => setFormDesmontagemCiencias(Math.max(0, Math.min(2, Number(e.target.value) || 0)))}
                      min={0}
                      max={2}
                      className="rounded border border-borda bg-background px-2 py-1 text-sm text-foreground w-16 focus:border-primary focus:outline-none"
                    />
                    <label className="flex items-center gap-1 text-xs text-muted">
                      <input
                        type="checkbox"
                        checked={formDesmontagemFerramentas}
                        onChange={(e) => setFormDesmontagemFerramentas(e.target.checked)}
                        className="rounded border-borda"
                      />
                      Ferramentas de desmontagem
                    </label>
                  </div>
                </div>
                <button
                  onClick={() => {
                    if (!formDesmontagemMaterialId) return;
                    const mat = MATERIAIS_BASE.find((m) => m.id === formDesmontagemMaterialId);
                    if (!mat) return;
                    const res = testarDesmontagem(
                      formDesmontagemSaber,
                      formDesmontagemCiencias,
                      formDesmontagemFerramentas,
                      mat.raridade,
                    );
                    setResultadoDesmontagem({ ...res, materialId: mat.id });
                    if (res.sucesso && res.quantidade > 0) {
                      const novo = adicionarMateriais(ficha.sucata, [{ materialId: mat.id, quantidade: res.quantidade }]);
                      aoMudarCampo({ sucata: novo });
                    }
                  }}
                  disabled={!formDesmontagemMaterialId}
                  className="rounded border border-primary px-3 py-1.5 text-sm font-medium text-primary hover:bg-primary/10 disabled:opacity-50"
                >
                  Rolar desmontagem
                </button>
                {resultadoDesmontagem && (
                  <p className={`text-xs ${resultadoDesmontagem.sucesso ? "text-secondary-foreground" : "text-sangue"}`}>
                    {resultadoDesmontagem.descricao}
                  </p>
                )}
              </div>
            </details>

            {/* Fabricação */}
            <details className="group mt-2">
              <summary className="cursor-pointer font-medium text-secondary-foreground flex items-center gap-2 py-1">
                <span className="text-xs">▸</span> Fabricar item (3d6 + Saber + Profissão/Alquimia) — Qualidades: Improvisado / Reforçado / Superior
              </summary>
              <div className="space-y-2 mt-2 ml-4 border-l border-borda pl-3 p-3 rounded bg-background">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <select
                    value={formFabricacaoReceitaId}
                    onChange={(e) => setFormFabricacaoReceitaId(e.target.value)}
                    className="rounded border border-borda bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
                  >
                    <option value="">Selecione a receita</option>
                    {RECEITAS_FABRICACAO.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.nome} — CD {r.cd} — Slots: {r.slots} — Base: {ROTULO_QUALIDADE[r.qualidadeBase]} — Custo: {r.materiais.map((m) => `${m.quantidade}x ${MATERIAIS_BASE.find((b) => b.id === m.materialId)?.nome ?? m.materialId}`).join(", ")}
                      </option>
                    ))}
                  </select>
                  <div className="flex items-center gap-2">
                    <label className="text-xs text-muted">Saber</label>
                    <input
                      type="number"
                      value={formFabricacaoSaber}
                      onChange={(e) => setFormFabricacaoSaber(Math.max(0, Math.min(5, Number(e.target.value) || 0)))}
                      min={0}
                      max={5}
                      className="rounded border border-borda bg-background px-2 py-1 text-sm text-foreground w-16 focus:border-primary focus:outline-none"
                    />
                    <label className="text-xs text-muted">Profissão/Alquimia</label>
                    <input
                      type="number"
                      value={formFabricacaoProfissao}
                      onChange={(e) => setFormFabricacaoProfissao(Math.max(0, Math.min(2, Number(e.target.value) || 0)))}
                      min={0}
                      max={2}
                      className="rounded border border-borda bg-background px-2 py-1 text-sm text-foreground w-16 focus:border-primary focus:outline-none"
                    />
                    <label className="flex items-center gap-1 text-xs text-muted">
                      <input
                        type="checkbox"
                        checked={formFabricacaoFerramentas}
                        onChange={(e) => setFormFabricacaoFerramentas(e.target.checked)}
                        className="rounded border-borda"
                      />
                      Ferramentas adequadas
                    </label>
                  </div>
                </div>
                <button
                  onClick={() => {
                    if (!formFabricacaoReceitaId) return;
                    const rec = RECEITAS_FABRICACAO.find((r) => r.id === formFabricacaoReceitaId);
                    if (!rec) return;
                    const pode = podeFabricar(ficha.sucata, rec);
                    if (!pode.ok) {
                      setResultadoFabricacao({
                        sucesso: false,
                        total: 0,
                        somaDados: 0,
                        bonus: 0,
                        receitaId: rec.id,
                        qualidade: "improvisado",
                        descricao: `Materiais insuficientes: ${pode.faltando.map((f) => `${f.nome} (tem ${f.tem}/${f.necessario})`).join(", ")}`,
                      });
                      return;
                    }
                    const res = testarFabricacao(formFabricacaoSaber, formFabricacaoProfissao, formFabricacaoFerramentas, rec.cd);
                    setResultadoFabricacao({ ...res, receitaId: rec.id });
                    if (res.sucesso) {
                      const novo = consumirMateriais(ficha.sucata, rec);
                      // Adiciona o item fabricado ao inventário de equipamentos
                      const itemFabricado = {
                        nome: rec.nome,
                        categoria: "personalizado" as CategoriaEquipamento,
                        custoLT: 0,
                        slots: rec.slots,
                        descricao: `${rec.descricao} [${ROTULO_QUALIDADE[res.qualidade]}] ${res.qualidade === "reforcado" ? rec.melhoriaReforcado : res.qualidade === "superior" ? rec.melhoriaSuperior : ""}`,
                        bonusDefesa: rec.categoria === "protecao" ? (res.qualidade === "superior" ? 2 : res.qualidade === "reforcado" ? 2 : 1) : undefined,
                        qualidade: res.qualidade,
                      };
                      const equipamentosAtualizados = adicionarItemManual(ficha.equipamentos, itemFabricado, 1);
                      aoMudarCampo({ sucata: novo, equipamentos: equipamentosAtualizados });
                    }
                  }}
                  disabled={!formFabricacaoReceitaId}
                  className="rounded border border-primary px-3 py-1.5 text-sm font-medium text-primary hover:bg-primary/10 disabled:opacity-50"
                >
                  Fabricar
                </button>
                {resultadoFabricacao && (
                  <p className={`text-xs ${resultadoFabricacao.sucesso ? "text-secondary-foreground" : "text-sangue"}`}>
                    {resultadoFabricacao.descricao}
                  </p>
                )}
              </div>
            </details>
          </div>

        </div>
      );

      case "sobrevivencia": return (
        <AbaSobrevivencia
          cansaco={ficha.cansaco}
          vitalidadeAtual={ficha.statusAtuais.vitalidade}
          provisoes={ficha.provisoes}
          recursos={ficha.sobrevivencia ?? []}
          sinaisMata={ficha.sinaisMata ?? []}
          instinto={ficha.atributos.instinto}
          bonusSobrevivencia={ficha.pericias.find((p) => p.id === "sobrevivencia")?.bonus ?? 0}
          aoMudarCansaco={aoMudarCansaco}
          aoMudarProvisoes={aoMudarProvisoes}
          aoSalvarRecurso={aoSalvarRecurso}
          aoRemoverRecurso={aoRemoverRecurso}
          aoSalvarSinalMata={aoSalvarSinalMata}
          aoRemoverSinalMata={aoRemoverSinalMata}
          aoLimparSinaisMata={aoLimparSinaisMata}
        />
      );
      case "condicoes": {
        return (
          <AbaCondicoes
            condicoes={ficha.condicoes}
            aoAlternarCondicao={aoAlternarCondicao}
            aoMudarDuracaoCondicao={aoMudarDuracaoCondicao}
          />
        );
      }

      case "rituais": {
        const maxSeiva = 3 + ficha.atributos.saber + ficha.atributos.vontade;
        return (
          <AbaRituais
            tradicao={ficha.classe}
            seivaAtual={ficha.statusAtuais.seiva}
            maxSeiva={maxSeiva}
            rituais={ficha.rituais}
            avisoRitual={avisoRitual}
            setAvisoRitual={setAvisoRitual}
            verTodasTradicoes={verTodasTradicoes}
            setVerTodasTradicoes={setVerTodasTradicoes}
            aoConjurarRitual={aoConjurarRitual}
            aoAlternarUsadoNaCena={aoAlternarUsadoNaCena}
            aoEncerrarCena={aoEncerrarCena}
          />
        );
      }

      case "investigacao": {
        return (
          <AbaInvestigacao
            pi={ficha.investigacao}
            avisoInvestigacao={avisoInvestigacao}
            setAvisoInvestigacao={setAvisoInvestigacao}
            formMaximoPI={formMaximoPI}
            setFormMaximoPI={setFormMaximoPI}
            ajustandoMaximoPI={ajustandoMaximoPI}
            setAjustandoMaximoPI={setAjustandoMaximoPI}
            aoMudarCampo={aoMudarCampo}
            aoGanharPI={aoGanharPI}
            aoGastarPI={aoGastarPI}
            aoEncerrarInvestigacao={aoEncerrarInvestigacao}
            aoAjustarMaximoPI={aoAjustarMaximoPI}
          />
        );
      }

      default: return null;
    }
  };

  if (carregando || carregandoLista) {
    return (
      <main className="flex min-h-screen flex-1 flex-col items-center justify-center px-4">
        <div className="w-full max-w-4xl glass-panel rounded-xl p-6 text-center">
          <div className="flex items-center justify-center gap-4 text-muted">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            <span>Carregando ficha…</span>
          </div>
        </div>
      </main>
    );
  }

  if (erro || !ficha) {
    return (
      <main className="flex min-h-screen flex-1 flex-col items-center justify-center px-4">
        <div className="w-full max-w-md text-center glass-panel rounded-xl p-6">
          <p className="text-sangue mb-4">{erro ?? "Ficha não encontrada."}</p>
          <button onClick={aoVoltar} className="rounded border border-primary px-4 py-2 text-sm text-primary hover:bg-primary/10">
            Voltar à lista
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen flex-1 flex-col px-4 pb-8">
      {/* Cabeçalho compacto (B1) — fixo no topo */}
      {renderCabecalhoCompacto()}

      {/* Resumo simplificado — glass panel */}
      <section className="w-full max-w-4xl mx-auto mb-4" aria-label="Resumo do personagem">
        <div className="glass-panel rounded-xl p-3 sm:p-4">
          <div className="flex flex-col sm:flex-row items-start gap-6">
            {/* Retrato — estilo Grimório com anéis */}
            <div className="flex flex-col items-center gap-2 shrink-0 w-28 sm:w-32">
              <div className="relative w-full aspect-square">
                {/* Anel externo — accent */}
                <span aria-hidden="true" className="absolute -inset-2 rounded-full border border-accent/30" />
                {/* Moldura-acionador: botão real (Enter/Espaço abrem o seletor de arquivos). */}
                <button
                  type="button"
                  onClick={() => retratoInputRef.current?.click()}
                  disabled={retratoEnviando}
                  aria-label={`Alterar retrato de ${ficha.nome}`}
                  className="retrato-acionador relative size-full overflow-hidden rounded-full border border-primary/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  {/* Durante o envio mostra o preview local; fora dele, o retrato persistido. */}
                  {(retratoEnviando && formRetratoPreview) || isUrlRetratoValida(ficha.retrato?.url) ? (
                    <img
                      src={(retratoEnviando && formRetratoPreview) || ficha.retrato!.url}
                      alt={ficha.retrato?.alt ?? ficha.nome}
                      className="w-full h-full object-cover object-[50%_40%] scale-[1.35]"
                      onError={(e) => {
                        setRetratoErro(true);
                        e.currentTarget.style.display = "none";
                      }}
                      style={retratoErro ? { display: "none" } : undefined}
                    />
                  ) : null}
                  {!isUrlRetratoValida(ficha.retrato?.url) || retratoErro ? (
                    <span className="w-full h-full flex items-center justify-center bg-secondary/10 text-secondary-foreground text-3xl sm:text-4xl font-display select-none">
                      {iniciaisRetrato(ficha.nome)}
                    </span>
                  ) : null}
                  {/* Ícone de câmera no hover/foco (dica de que é clicável) */}
                  <span
                    aria-hidden="true"
                    className="retrato-acionador__camera absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity"
                  >
                    <svg className="h-7 w-7 text-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  </span>
                  {/* Spinner com role="status" durante o upload */}
                  {retratoEnviando && (
                    <span
                      role="status"
                      aria-live="polite"
                      className="absolute inset-0 flex items-center justify-center bg-black/60 text-foreground"
                    >
                      <span className="flex flex-col items-center gap-2">
                        <span className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" aria-hidden="true" />
                        <span className="text-xs font-medium">Enviando…</span>
                      </span>
                    </span>
                  )}
                </button>
              </div>
              {/* Dica de descoberta sob a moldura */}
              <span className="text-xs text-muted" aria-hidden="true">Alterar retrato</span>
              {/* Ação de remoção única — irmã do acionador, FORA do overflow-hidden.
                  Botão real com área de toque confortável (min 44px). */}
              <button
                type="button"
                onClick={aoLimparRetrato}
                disabled={retratoEnviando}
                aria-label="Remover retrato"
                className="rounded border border-sangue/40 bg-sangue/10 px-3 min-h-[44px] py-2 text-xs font-medium text-sangue hover:bg-sangue/20 disabled:opacity-50 transition-colors"
              >
                Remover retrato
              </button>
            </div>

            {/* Info principal */}
            <div className="min-w-0 flex-1 space-y-3">
                <div className="space-y-3">
                  <CampoInline
                    rotulo="Nome *"
                    valor={nomeRascunho ?? ficha.nome}
                    aoMudar={setNomeRascunho}
                    aoConfirmar={aoComitarNome}
                    maxLength={40}
                    required
                    placeholder="Nome do personagem"
                  />
                  <label className="block text-sm">
                    <span className="text-muted">Tradição Mágica (classe)</span>
                    <select value={ficha.classe ?? ""} onChange={(e) => aoMudarClasse((e.target.value || null) as Classe | null)} className="mt-1 w-full rounded border border-borda bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none">
                      <option value="">Nenhuma</option>
                      <optgroup label="Bruxarias">
                        {CLASSES.filter((c) => c.startsWith("bruxaria-")).map((c) => (
                          <option key={c} value={c} className="text-secondary-foreground">{ROTULO_CLASSE[c]}</option>
                        ))}
                      </optgroup>
                      <optgroup label="Ciganas">
                        {CLASSES.filter((c) => c.startsWith("cigana-")).map((c) => (
                          <option key={c} value={c} className="text-secondary-foreground">{ROTULO_CLASSE[c]}</option>
                        ))}
                      </optgroup>
                    </select>
                  </label>
                  {/* Afinidade Elemental — apenas classes elementais */}
                  {ficha.classe && CLASSE_POR_ID[ficha.classe]?.pedeAfinidade && (
                    <label className="block text-sm">
                      <span className="text-muted">Afinidade Elemental *</span>
                      <select
                        value={ficha.afinidadeElemental ?? ""}
                        onChange={(e) => aoMudarCampo({ afinidadeElemental: (e.target.value || null) as AfinidadeElemental | null })}
                        className="mt-1 w-full rounded border border-borda bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
                      >
                        <option value="">Selecione...</option>
                        <option value="terra">Terra</option>
                        <option value="agua">Água</option>
                        <option value="fogo">Fogo</option>
                        <option value="ar">Ar</option>
                      </select>
                      <p className="mt-1 text-xs text-muted">Obrigatório para Bruxa Elemental e Cigana Elemental.</p>
                    </label>
                  )}
                    <label className="block text-sm">
                      <span className="text-muted">Retrato</span>
                      {/* Input oculto — acionado pela moldura-botão acima via ref */}
                      <input
                        ref={retratoInputRef}
                        type="file"
                        accept="image/*"
                        onChange={aoMudarRetratoFile}
                        disabled={retratoEnviando}
                        className="sr-only"
                        aria-label="Selecionar arquivo de retrato do dispositivo"
                      />
                      {/* Mensagem de erro de validação/upload */}
                      {retratoErroMensagem && (
                        <p className="mt-1 text-sm text-sangue" role="alert" aria-live="polite">
                          {retratoErroMensagem}
                        </p>
                      )}
                      {retratoSyncErro && (
                        <div className="mt-1 rounded border border-amarelo/30 bg-amarelo/10 px-3 py-2 text-sm text-foreground" role="alert">
                          <p>{retratoSyncErro}</p>
                          <button
                            type="button"
                            onClick={aoTentarSyncRetratoNovamente}
                            className="mt-1 text-xs text-primary hover:underline"
                          >
                            Tentar novamente
                          </button>
                        </div>
                      )}
                      <p className="mt-1 text-xs text-muted">
                        JPG, PNG ou WebP — máx. 5 MB. A imagem será redimensionada para 800px e otimizada.
                      </p>
                    </label>
                  <CampoInlineNumero
                    rotulo="LT (Lótus)"
                    valor={ficha.lt}
                    aoMudar={(lt) => aoMudarCampo({ lt })}
                    minimo={0}
                  />
                </div>

                {/* Status barras — sempre visíveis no resumo (leitura rápida, sem controles) */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-borda">
                  {([
                    { key: "vitalidade", label: "Vitalidade", classe: "vitality", maximo: statusMaximos.vitalidade, atual: statusAtuais.vitalidade },
                    { key: "seiva", label: "Seiva", classe: "seiva", maximo: statusMaximos.seiva, atual: statusAtuais.seiva },
                    { key: "sanidade", label: "Sanidade", classe: "sanity", maximo: statusMaximos.sanidade, atual: statusAtuais.sanidade },
                  ] as const).map(({ key, label, classe, maximo, atual }) => {
                    const percentual = maximo > 0 ? Math.min(100, Math.max(0, (atual / maximo) * 100)) : 0;
                    return (
                      <div key={key} className="status-bar status-bar--wide">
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
                      </div>
                    );
                  })}
                </div>

                {/* Defesas — cálculo automático, topo da ficha */}
                <div className="defesas grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-borda">
                  {/* Defesa Passiva */}
                  <div key="passiva" className="defesa-card">
                    <div className="defesa-card__valor">{defesas.passiva}</div>
                    <div className="defesa-card__formula">{rotuloCalculoDefesaPassiva(ficha?.atributos ?? { corpo: 0, instinto: 0, saber: 0, vontade: 0 }, ficha?.pericias ?? [], ficha?.equipamentos ?? [])}</div>
                    <div className="defesa-card__tooltips">
                      <span className="defesa-card__regra" title={REGRA_DEFESA_PASSIVA}>
                        Sempre ativa — não gasta ação nem reação
                      </span>
                    </div>
                  </div>

                  {/* Defesa Ativa — consome a reação (1/rodada), estado local da cena */}
                  <div key="ativa" className="defesa-card">
                    <div className="defesa-card__valor" aria-label={`Defesa Ativa: ${defesas.ativa}`}>
                      {defesas.ativa}
                    </div>
                    <div className="defesa-card__formula">Passiva + {BONUS_DEFESA_ATIVA} (usa a reação)</div>
                    <div className="defesa-card__toggle" role="group" aria-label="Modo de defesa ativa">
                      {(["aparar", "bloquear", "esquivar"] as const).map((modo) => (
                        <button
                          key={modo}
                          type="button"
                          onClick={() => setModoDefesaAtiva((atual) => (atual === modo ? "nenhum" : modo))}
                          className={modoDefesaAtiva === modo ? "defesa-card__btnAtiva" : "defesa-card__btn"}
                          title={DESCRICAO_MODO_DEFESA[modo]}
                          aria-pressed={modoDefesaAtiva === modo}
                          disabled={reacaoBloqueada}
                        >
                          {ROTULO_MODO_DEFESA[modo]}
                        </button>
                      ))}
                    </div>
                    <div className="defesa-card__status">
                      {reacaoBloqueada
                        ? "Reação indisponível (Atordoado)"
                        : modoDefesaAtiva === "nenhum"
                          ? "Nenhuma reação declarada"
                          : `${ROTULO_MODO_DEFESA[modoDefesaAtiva]} declarado — reação gasta`}
                    </div>
                    <div className="defesa-card__tooltips">
                      <span className="defesa-card__regra" title={REGRA_DEFESA_ATIVA}>
                        Declarada antes de saber se o ataque acerta
                      </span>
                    </div>
                  </div>

                  {/* Resistência Sobrenatural */}
                  <div key="resistencia" className="defesa-card">
                    <div className="defesa-card__valor">{defesas.resistenciaSobrenatural}</div>
                    <div className="defesa-card__formula">{rotuloCalculoResistenciaSobrenatural(ficha?.atributos ?? { corpo: 0, instinto: 0, saber: 0, vontade: 0 }, ficha?.pericias ?? [])}</div>
                    <div className="defesa-card__tooltips">
                      <span className="defesa-card__regra" title={REGRA_RESISTENCIA_SOBRENATURAL}>
                        Contra efeitos mentais, possessões e maldições
                      </span>
                    </div>
                  </div>
                </div>

                {/* Avisos de condições que interferem na defesa (Atordoado/Caído/Preso) */}
                {avisosDefesa.length > 0 && (
                  <div className="mt-2 space-y-1" role="status">
                    {avisosDefesa.map((aviso) => (
                      <div key={aviso} className="rounded border border-amarelo/50 bg-amarelo/10 px-3 py-1.5 text-xs text-foreground">
                        ⚠️ {aviso}
                      </div>
                    ))}
                  </div>
                )}

                {/* Avisos de status zero (consequências graves) */}
                {(() => {
                  const avisosZero = verificarStatusZero(statusAtuais);
                  if (avisosZero.length === 0) return null;
                  return (
                    <div className="mt-3 space-y-2" role="alert" aria-live="assertive">
                      {avisosZero.map((sz) => (
                        <div key={sz} className="rounded border border-sangue/60 bg-sangue/10 p-3 space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-lg">⚠️</span>
                            <span className="font-semibold text-sangue">{ROTULO_STATUS_ZERO[sz]}</span>
                          </div>
                          <p className="text-sm text-foreground">{EFEITO_STATUS_ZERO[sz]}</p>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
      </section>

      {/* Banner da aba ativa — full-bleed image com caption */}
      {(() => {
        const activeTab = ABAS.find((a) => a.id === abaAtiva);
        if (!activeTab?.banner) return null;
        return (
          <figure className="tab-banner w-full max-w-4xl mx-auto mb-4" aria-hidden="true">
            <img
              src={activeTab.banner.src}
              alt={activeTab.banner.alt}
              className="tab-banner__image"
              style={{ objectPosition: activeTab.banner.position }}
            />
            <div className="tab-banner__overlay" />
            <figcaption className="tab-banner__caption">
              <span className="tab-banner__title">{activeTab.label}</span>
              <span className="tab-banner__text">{activeTab.banner.caption}</span>
            </figcaption>
          </figure>
        );
      })()}

      {/* Navegação por abas — accessible tablist (B2) */}
      <nav className="relative w-full max-w-4xl mx-auto mb-4" aria-label="Abas da ficha">
        {/* Scroll hint gradient fade (B2) — fora do tablist, fixo na borda direita */}
        <div className="sheet-tabs__scroll-hint" aria-hidden="true" />
        <div
          role="tablist"
          className="sheet-tabs__list"
          aria-label="Abas da ficha de personagem"
          id="sheet-tabs-list"
        >
          {ABAS.map((aba) => (
            <button
              key={aba.id}
              role="tab"
              id={`tab-${aba.id}`}
              aria-controls={abaAtiva === aba.id ? `panel-${aba.id}` : undefined}
              aria-selected={abaAtiva === aba.id}
              tabIndex={abaAtiva === aba.id ? 0 : -1}
              onClick={() => {
                setAbaAtiva(aba.id);
                // Scroll selected tab into view (B2)
                requestAnimationFrame(() => rolarAbaParaVisivel(aba.id));
              }}
              onKeyDown={(e) => {
                // Keyboard navigation: ArrowLeft/Right, Home, End
                const tabs = ABAS.map((a) => a.id);
                const currentIndex = tabs.indexOf(abaAtiva);
                let nextIndex = currentIndex;
                if (e.key === "ArrowRight") {
                  nextIndex = (currentIndex + 1) % tabs.length;
                  e.preventDefault();
                } else if (e.key === "ArrowLeft") {
                  nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
                  e.preventDefault();
                } else if (e.key === "Home") {
                  nextIndex = 0;
                  e.preventDefault();
                } else if (e.key === "End") {
                  nextIndex = tabs.length - 1;
                  e.preventDefault();
                }
                if (nextIndex !== currentIndex) {
                  const nextTabId = tabs[nextIndex];
                  setAbaAtiva(nextTabId);
                  // Focus the next tab
                  const nextTab = document.getElementById(`tab-${nextTabId}`);
                  nextTab?.focus();
                  // Scroll into view (B2)
                  requestAnimationFrame(() => rolarAbaParaVisivel(nextTabId));
                }
              }}
              className="sheet-tabs__tab"
            >
              {aba.label}
            </button>
          ))}
        </div>
      </nav>

      {/* Conteúdo da aba ativa — glass panel */}
      <section className="w-full max-w-4xl mx-auto" aria-labelledby={`tab-${abaAtiva}`}>
        <div
          role="tabpanel"
          id={`panel-${abaAtiva}`}
          aria-labelledby={`tab-${abaAtiva}`}
          className="glass-panel rounded-xl p-5 md:p-6"
          tabIndex={0}
        >
          {renderAba()}
        </div>
      </section>
    </main>
  );
}