"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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
  bonusDefesaAtivo,
  REGRA_EQUIPAMENTOS_GERAL,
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
  // Viagem/Navegação
  testarViagem,
  CD_VIAGEM_BASE,
  CD_ESCOLHA_DIFICIL,
  ROTULO_RESULTADO_VIAGEM,
  type ResultadoViagem,
  // Sinais da Mata
  TIPOS_SINAL_MATA,
  ROTULO_TIPO_SINAL_MATA,
  EXEMPLOS_SINAIS_MATA,
  criarSinalMata,
  adicionarSinalMata,
  removerSinalMata,
  limparSinaisMata,
  sinaisMataPorTipo,
  REGRA_GERAL_SINAIS_MATA,
  type SinalMata,
  type TipoSinalMata,
  type EstadoSinaisMata,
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
  tentarConjurarRitual,
  garantirRituais,
  alternarUsadoNaCena,
  marcarUsadoNaCena,
  quantosUsadosNaCena,
  resetarUsadosNaCena,
  rituaisDaTradicao,
  ROTULO_TRADICAO,
  TRADICOES,
  type TesteRitual,
} from "@/domain/rituais";
import {
  ganharPI,
  gastarPI,
  iniciarInvestigacao,
  encerrarInvestigacao,
  ajustarMaximoPI,
  garantirPI,
  HABILIDADES_INVESTIGATIVAS,
  ROTULO_HABILIDADE_INVESTIGATIVA,
  DESCRICAO_HABILIDADE_INVESTIGATIVA,
  CUSTO_PI_HABILIDADE,
  REGRA_GERAL_PI,
  type EstadoPI,
  type HabilidadeInvestigativaId,
} from "@/domain/investigacao";
import {
  INGREDIENTES_BASE,
  CATEGORIAS_INGREDIENTE,
  ROTULO_CATEGORIA_INGREDIENTE,
  RECEITAS_ALQUIMIA,
  testarColeta as testarColetaAlquimia,
  testarPreparo,
  podePreparar,
  consumirIngredientes,
  adicionarIngredientes,
  removerIngredientes,
  obterQuantidadeIngrediente,
  REGRA_ALQUIMIA_GERAL,
  CD_COLETA_BASE,
  type EstadoAlquimia,
  type IngredienteInventario,
  type ReceitaAlquimia,
  type ResultadoColeta as ResultadoColetaAlquimia,
  type ResultadoPreparo,
} from "@/domain/alquimia";
import {
  MATERIAIS_BASE,
  TIPOS_MATERIAL,
  ROTULO_MATERIAL,
  RECEITAS_FABRICACAO,
  testarColetaSucata,
  testarDesmontagem,
  testarFabricacao,
  podeFabricar,
  consumirMateriais,
  adicionarMateriais,
  removerMateriais,
  obterQuantidadeMaterial,
  REGRA_SUCATA_GERAL,
  CD_POR_RARIDADE,
  type EstadoSucata,
  type MaterialInventario,
  type ReceitaFabricacao,
  type ResultadoColetaSucata,
  type ResultadoDesmontagem,
  type ResultadoFabricacao,
  type QualidadeItem,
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
import Stepper from "@/components/ficha/stepper";
import CampoInline, { CampoInlineNumero } from "@/components/ficha/campo-inline";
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

  // Sobrevivência: modal para adicionar/editar recursos pessoais
  const [recursoModalId, setRecursoModalId] = useState<string | null>(null);
  const [recursoFormNome, setRecursoFormNome] = useState("");
  const [recursoFormQuantidade, setRecursoFormQuantidade] = useState(1);
  const [recursoFormUnidade, setRecursoFormUnidade] = useState("un");

  // Sobrevivência: teste de viagem/navegação
  const [resultadoViagem, setResultadoViagem] = useState<ResultadoViagem | null>(null);
  const [formViagemInstinto, setFormViagemInstinto] = useState(0);
  const [formViagemSobrevivencia, setFormViagemSobrevivencia] = useState(0);
  const [formViagemCD, setFormViagemCD] = useState(CD_VIAGEM_BASE);
  const [formViagemPerigoExtremo, setFormViagemPerigoExtremo] = useState(false);

  // Sobrevivência: Sinais da Mata — formulário
  const [sinalModalId, setSinalModalId] = useState<string | null>(null);
  const [sinalFormTipo, setSinalFormTipo] = useState<TipoSinalMata>("alerta");
  const [sinalFormDescricao, setSinalFormDescricao] = useState("");
  const [sinalFormLocal, setSinalFormLocal] = useState("");
  const [sinalFormNotas, setSinalFormNotas] = useState("");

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

  /** Id da perícia favorecida da classe atual (null quando sem classe). */
  const idPericiaFavorecida = ficha?.classe ? PERICIA_FAVORECIDA[ficha.classe] : null;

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

  // ── Sobrevivência: recursos pessoais (modal add/edit) ───────────────────

  /** Abre o modal para adicionar novo recurso. */
  const aoAbrirAdicionarRecurso = () => {
    setRecursoFormNome("");
    setRecursoFormQuantidade(1);
    setRecursoFormUnidade("un");
    setRecursoModalId("novo");
  };

  /** Abre o modal para editar recurso existente. */
  const aoAbrirEditarRecurso = (recurso: { id: string; nome: string; quantidade: number; unidade: string }) => {
    setRecursoFormNome(recurso.nome);
    setRecursoFormQuantidade(recurso.quantidade);
    setRecursoFormUnidade(recurso.unidade);
    setRecursoModalId(recurso.id);
  };

  /** Fecha o modal e limpa o formulário. */
  const aoFecharModalRecurso = () => {
    setRecursoModalId(null);
    setRecursoFormNome("");
    setRecursoFormQuantidade(1);
    setRecursoFormUnidade("un");
  };

  /** Salva o recurso (cria ou atualiza) e fecha o modal. */
  const aoSalvarRecurso = () => {
    if (!ficha || !recursoFormNome.trim()) return;
    const recursos = ficha.sobrevivencia ?? [];

    let recursosAtualizados: typeof recursos;
    if (recursoModalId === "novo") {
      // Criar novo — id gerado no clique (evento), não durante o render.
      const novoId = gerarIdUnico("rec");
      recursosAtualizados = [
        ...recursos,
        { id: novoId, nome: recursoFormNome.trim(), quantidade: recursoFormQuantidade, unidade: recursoFormUnidade },
      ];
    } else {
      // Atualizar existente
      recursosAtualizados = recursos.map((r) =>
        r.id === recursoModalId ? { ...r, nome: recursoFormNome.trim(), quantidade: recursoFormQuantidade, unidade: recursoFormUnidade } : r
      );
    }

    aoMudarCampo({ sobrevivencia: recursosAtualizados });
    aoFecharModalRecurso();
  };

  /** Remove um recurso pessoal (com confirmação). */
  const aoRemoverRecurso = (recursoId: string) => {
    if (!ficha) return;
    const recurso = (ficha.sobrevivencia ?? []).find((r) => r.id === recursoId);
    if (recurso && !window.confirm(`Remover o recurso "${recurso.nome}"?`)) return;
    aoMudarCampo({ sobrevivencia: (ficha.sobrevivencia ?? []).filter((r) => r.id !== recursoId) });
  };

  // ── Sobrevivência: Teste de Viagem/Navegação ────────────────────────────

  /** Rola o teste de viagem (3d6 + Instinto + Sobrevivência) e guarda o resultado. */
  const aoTestarViagem = () => {
    if (!ficha) return;
    // Se o jogador não preencheu, usa os atributos da ficha
    const instinto = formViagemInstinto > 0 ? formViagemInstinto : ficha.atributos.instinto;
    const sobrevivencia = formViagemSobrevivencia !== 0 ? formViagemSobrevivencia : 0;
    // Encontra o bônus da perícia Sobrevivência na ficha
    const perSobrevivencia = ficha.pericias.find((p) => p.id === "sobrevivencia");
    const bonusSobrevivencia = perSobrevivencia ? perSobrevivencia.bonus : 0;
    const totalSobrevivencia = sobrevivencia + bonusSobrevivencia;

    const resultado = testarViagem(instinto, totalSobrevivencia, formViagemCD, formViagemPerigoExtremo);
    setResultadoViagem(resultado);
  };

  /** Limpa o resultado do teste de viagem. */
  const aoLimparResultadoViagem = () => {
    setResultadoViagem(null);
  };

  // ── Sobrevivência: Sinais da Mata ───────────────────────────────────────

  /** Abre o modal para adicionar novo Sinal da Mata. */
  const aoAbrirAdicionarSinalMata = () => {
    setSinalFormTipo("alerta");
    setSinalFormDescricao("");
    setSinalFormLocal("");
    setSinalFormNotas("");
    setSinalModalId("novo");
  };

  /** Abre o modal para editar Sinal da Mata existente. */
  const aoAbrirEditarSinalMata = (sinal: SinalMata) => {
    setSinalFormTipo(sinal.tipo);
    setSinalFormDescricao(sinal.descricao);
    setSinalFormLocal(sinal.local ?? "");
    setSinalFormNotas(sinal.notas ?? "");
    setSinalModalId(sinal.id);
  };

  /** Fecha o modal de Sinal da Mata e limpa o formulário. */
  const aoFecharModalSinalMata = () => {
    setSinalModalId(null);
    setSinalFormTipo("alerta");
    setSinalFormDescricao("");
    setSinalFormLocal("");
    setSinalFormNotas("");
  };

  /** Salva o Sinal da Mata (cria ou atualiza) e fecha o modal. */
  const aoSalvarSinalMata = () => {
    if (!ficha || !sinalFormDescricao.trim()) return;
    const sinais = ficha.sinaisMata ?? [];

    let sinaisAtualizados: typeof sinais;
    if (sinalModalId === "novo") {
      const novoSinal = criarSinalMata(sinalFormTipo, sinalFormDescricao.trim(), sinalFormLocal.trim(), sinalFormNotas.trim());
      sinaisAtualizados = adicionarSinalMata(sinais, novoSinal);
    } else {
      sinaisAtualizados = sinais.map((s) =>
        s.id === sinalModalId
          ? { ...s, tipo: sinalFormTipo, descricao: sinalFormDescricao.trim(), local: sinalFormLocal.trim() || undefined, notas: sinalFormNotas.trim() || undefined }
          : s
      );
    }

    aoMudarCampo({ sinaisMata: sinaisAtualizados });
    aoFecharModalSinalMata();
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
                  <span className="attribute-chip__value" aria-hidden="true">{ficha.atributos[key]}</span>
                  <Stepper
                    rotulo={label}
                    valor={ficha.atributos[key]}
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

      case "pericias": {
        const distribuicao = estadoDistribuicao(ficha.pericias);
        const restanteZero = ficha.pericias.length - distribuicao.usadosDois - distribuicao.usadosUm;
        const pillDistribuicao = {
          dentro: { texto: "Na distribuição inicial", classe: "border-secondary/50 bg-secondary/10 text-secondary-foreground" },
          abaixo: { texto: "Abaixo da referência", classe: "border-borda bg-borda/40 text-muted" },
          acima: { texto: "Acima da referência", classe: "border-sangue/50 bg-sangue/10 text-sangue" },
        }[distribuicao.situacao];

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
              {ficha.pericias.map((p) => {
                const total = totalPericia(ficha.atributos, p);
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
                      {rotuloCalculoPericia(ficha.atributos, p)} = {total}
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
                        <span className="skill-card__bonus-label">{ROTULO_BONUS[p.bonus]}</span>
                      </div>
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
        <div className="space-y-4">
          {/* Desgaste (individual) */}
          <section className="rounded border border-borda bg-superficie/50 p-4 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h3 className="font-display text-lg font-semibold text-foreground">Desgaste</h3>
              <span
                className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold ${
                  ficha.cansaco === 0 ? "bg-secondary/20 text-secondary-foreground" :
                  ficha.cansaco === 1 ? "bg-accent/20 text-accent" :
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

            {/* Barra visual do desgaste (0–3) */}
            <div
              className="status-bar__track status-bar__track--tall"
              role="meter"
              aria-valuenow={ficha.cansaco}
              aria-valuemin={0}
              aria-valuemax={NIVEL_CANSSACO_MAXIMO}
              aria-label={`Desgaste: ${ficha.cansaco} de ${NIVEL_CANSSACO_MAXIMO}`}
            >
              <div
                className="status-bar__fill status-bar__fill--desgaste"
                style={{ width: `${(ficha.cansaco / NIVEL_CANSSACO_MAXIMO) * 100}%` }}
              />
            </div>

            {/* Controle de ajuste */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => aoMudarCansaco(-1)}
                disabled={ficha.cansaco <= 0}
                title="Reduzir Desgaste (descanso/recuperação)"
                className="rounded border border-borda w-9 h-9 text-lg font-medium text-secondary-foreground hover:bg-secondary/10 disabled:opacity-30 disabled:cursor-not-allowed"
              >
                −
              </button>
              <div className="flex items-center gap-1">
                {NIVEIS_CANSSACO.map((n) => (
                  <button
                    key={n}
                    onClick={() => aoMudarCansaco(n - ficha.cansaco)}
                    disabled={ficha.cansaco === n}
                    className={`w-10 h-10 text-sm font-semibold rounded transition-colors ${
                      ficha.cansaco === n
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
                disabled={ficha.cansaco >= NIVEL_CANSSACO_MAXIMO}
                title="Aumentar Desgaste (fadiga/fome/sede)"
                className="rounded border border-borda w-9 h-9 text-lg font-medium text-secondary-foreground hover:bg-secondary/10 disabled:opacity-30 disabled:cursor-not-allowed"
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
              <h3 className="font-display text-lg font-semibold text-foreground">Provisões do Grupo</h3>
              <span
                className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold ${
                  ficha.provisoes === "abundantes" ? "bg-secondary/20 text-secondary-foreground" :
                  ficha.provisoes === "baixas" ? "bg-accent/20 text-accent" :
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

            {/* Seletor de estado */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm text-muted">Estado da reserva:</span>
              {ESTADOS_PROVISOES.map((e) => (
                <button
                  key={e}
                  onClick={() => aoMudarProvisoes(e)}
                  disabled={ficha.provisoes === e}
                  className={`rounded border px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors ${
                    ficha.provisoes === e
                      ? "bg-secondary border-secondary text-secondary-foreground"
                      : "border-borda bg-background text-foreground hover:border-secondary hover:text-secondary-foreground"
                  }`}
                >
                  {ROTULO_PROVISOES[e]}
                </button>
              ))}
            </div>

            {/* Alerta de risco ativo */}
            {provisoesEmRisco(ficha.provisoes) && (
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
            {ficha.sobrevivencia.length === 0 ? (
              <p className="text-sm text-muted text-center py-4">Nenhum recurso pessoal cadastrado.</p>
            ) : (
              <ul className="space-y-2">
                {ficha.sobrevivencia.map((r) => (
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
                  onClick={aoSalvarRecurso}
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
                  placeholder={`Ficha: ${ficha.atributos.instinto}`}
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
                  placeholder={`Perícia: +${ficha.pericias.find(p => p.id === "sobrevivencia")?.bonus ?? 0}`}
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
            {(ficha.sinaisMata?.length ?? 0) > 0 ? (
              <div className="space-y-3">
                {TIPOS_SINAL_MATA.map((tipo) => {
                  const sinaisDoTipo = sinaisMataPorTipo(ficha.sinaisMata ?? [])[tipo];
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

            {(ficha.sinaisMata?.length ?? 0) > 0 && (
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
                  onClick={aoSalvarSinalMata}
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
                              <ClockIcon aria-hidden="true" className="inline size-3 align-middle" /> {estado.duracao}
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

      case "rituais": {
        const tradicao = ficha.classe;
        const seivaAtual = ficha.statusAtuais.seiva;
        // Máximo de Seiva: 3 + Saber + Vontade (mesma fórmula dos status máximos).
        const maxSeiva = 3 + ficha.atributos.saber + ficha.atributos.vontade;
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
                      {sucesso ? <CheckIcon aria-hidden="true" className="size-4 inline-block align-[-0.15em]" /> : <CrossIcon aria-hidden="true" className="size-4 inline-block align-[-0.15em]" />} {avisoRitual}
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
                  <MoonIcon aria-hidden="true" className="size-4" /> {usadosNaCena} ritual{usadosNaCena === 1 ? "" : "ais"} já conjurado{usadosNaCena === 1 ? "" : "s"} nesta cena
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
                const estado = ficha.rituais.find((r) => r.id === def.id);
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
                              <CheckIcon aria-hidden="true" className="size-3" /> Usado na cena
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
                          <span className="flex items-center gap-1"><ClockIcon aria-hidden="true" className="size-3" /> {def.tempoConjuracao}</span>
                          <span className="flex items-center gap-1"><ClockIcon aria-hidden="true" className="size-3" /> {def.alcance}</span>
                          <span className="flex items-center gap-1"><TargetIcon aria-hidden="true" className="size-3" /> {def.alvo}</span>
                          <span className="flex items-center gap-1"><ClockIcon aria-hidden="true" className="size-3" /> {def.duracao}</span>
                          <span className="flex items-center gap-1"><AlertIcon aria-hidden="true" className="size-3" /> {teste.rotulo}</span>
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
                              <> <CheckIcon aria-hidden="true" className="size-4 inline-block align-[-0.15em]" /> Usado na cena </> )
                            : (
                              <> <SparklesIcon aria-hidden="true" className="size-4 inline-block align-[-0.15em]" /> Conjugar (−{def.custoSeiva} Seiva) </> )}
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

      case "investigacao": {
        const pi = ficha.investigacao;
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
                      {sucesso ? <CheckIcon aria-hidden="true" className="size-4" /> : <CrossIcon aria-hidden="true" className="size-4" />} {avisoInvestigacao}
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
          <div className="grid grid-cols-1 sm:grid-cols-[100px_1fr] gap-3 sm:gap-4 items-start">
            {/* Retrato — estilo Grimório com anéis */}
            <div className="flex flex-col items-center sm:items-start gap-2">
              <div className="relative w-28 h-28 sm:w-32 sm:h-32 flex-shrink-0">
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
              <div className="space-y-3 sm:pt-2">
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