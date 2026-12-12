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
  SALDO_INICIAL_LT,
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
  const [formAfinidadeElemental, setFormAfinidadeElemental] = useState<AfinidadeElemental | null>(null);
  const [formRetratoUrl, setFormRetratoUrl] = useState("");
  const [formRetratoAlt, setFormRetratoAlt] = useState("");
  const [formRetratoPreview, setFormRetratoPreview] = useState<string | null>(null);
  const [retratoEnviando, setRetratoEnviando] = useState(false);
  const [retratoErroMensagem, setRetratoErroMensagem] = useState<string | null>(null);
  const retratoInputRef = useRef<HTMLInputElement>(null);
  const [formLt, setFormLt] = useState(0);
  const [formAtributos, setFormAtributos] = useState<Atributos>({ corpo: 0, instinto: 0, saber: 0, vontade: 0 });
  const [formVinculoNatural, setFormVinculoNatural] = useState("");
  const [formVinculoNaturalUsado, setFormVinculoNaturalUsado] = useState(false);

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
  const [editandoMaximoPI, setEditandoMaximoPI] = useState(false);
  const [formMaximoPI, setFormMaximoPI] = useState(0);

  // Sobrevivência: modal para adicionar/editar recursos pessoais
  const [editandoRecursoId, setEditandoRecursoId] = useState<string | null>(null);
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
  const [editandoSinalMataId, setEditandoSinalMataId] = useState<string | null>(null);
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
          setFicha(data);
          // Inicializa formulário
          setFormNome(data.nome);
          setFormClasse(data.classe);
          setFormAfinidadeElemental(data.afinidadeElemental);
          setFormRetratoUrl(data.retrato?.url ?? "");
          setFormRetratoAlt(data.retrato?.alt ?? "");
          setFormRetratoPreview(null);
          setFormLt(data.lt ?? data.um ?? SALDO_INICIAL_LT);
          setFormAtributos(data.atributos);
          setFormVinculoNatural(data.vinculoNatural?.descricao ?? "");
          setFormVinculoNaturalUsado(data.vinculoNatural?.usadoNaSessao ?? false);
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
        setFormAfinidadeElemental(ficha.afinidadeElemental);
        setFormRetratoUrl(ficha.retrato?.url ?? "");
        setFormRetratoAlt(ficha.retrato?.alt ?? "");
        setFormRetratoPreview(null);
        setFormLt(ficha.lt ?? ficha.um ?? SALDO_INICIAL_LT);
        setFormAtributos(ficha.atributos);
        setFormVinculoNatural(ficha.vinculoNatural?.descricao ?? "");
        setFormVinculoNaturalUsado(ficha.vinculoNatural?.usadoNaSessao ?? false);
      }
    } else {
      // Saindo da edição sem salvar - reseta para dados salvos
      if (ficha) {
        setFormNome(ficha.nome);
        setFormClasse(ficha.classe);
        setFormAfinidadeElemental(ficha.afinidadeElemental);
        setFormRetratoUrl(ficha.retrato?.url ?? "");
        setFormRetratoAlt(ficha.retrato?.alt ?? "");
        setFormRetratoPreview(null);
        setFormLt(ficha.lt ?? ficha.um ?? SALDO_INICIAL_LT);
        setFormAtributos(ficha.atributos);
        setFormVinculoNatural(ficha.vinculoNatural?.descricao ?? "");
        setFormVinculoNaturalUsado(ficha.vinculoNatural?.usadoNaSessao ?? false);
      }
    }
    setEditando((e) => !e);
  };

  const aoSalvar = async () => {
    if (!ficha) return;
    if (retratoEnviando) {
      setErro("Aguarde o envio da foto terminar antes de salvar.");
      return;
    }
    setSalvando(true);
    setErro(null);
    try {
      const retratoUrl = formRetratoUrl;
      const retratoAlt = formRetratoAlt || formNome;
      const fichaAtualizada: Ficha = {
        ...ficha,
        nome: formNome,
        classe: formClasse,
        afinidadeElemental: formAfinidadeElemental,
        retrato: retratoUrl ? { url: retratoUrl, alt: retratoAlt } : null,
        vinculoNatural: formVinculoNatural.trim() ? { descricao: formVinculoNatural.trim(), usadoNaSessao: formVinculoNaturalUsado } : null,
        lt: formLt,
        atributos: formAtributos,
        // Trocou a classe/tradição? Reinicia os rituais para a nova tradição.
        rituais: formClasse !== ficha.classe
          ? garantirRituais(ficha.rituais, formClasse)
          : ficha.rituais,
        // Recalcula status máximos; mantém atuais se não excedem
        statusAtuais: {
          vitalidade: Math.min(ficha.statusAtuais.vitalidade, statusMaximos.vitalidade),
          seiva: Math.min(ficha.statusAtuais.seiva, statusMaximos.seiva),
          sanidade: Math.min(ficha.statusAtuais.sanidade, statusMaximos.sanidade),
        },
        atualizadaEm: new Date().toISOString(),
      };
      // Atualiza a UI local ANTES de sincronizar e passa o payload explícito
      // para o forcarSync — garante que o Firestore receba o estado novo
      // (incluindo retrato), e não o cache obsoleto do provider.
      setFicha(fichaAtualizada);
      await forcarSync(fichaId, fichaAtualizada);
      setEditando(false);
    } catch (e) {
      console.error("[Salvar ficha] Falha:", e);
      setErro(e instanceof Error && e.message ? e.message : "Erro ao salvar ficha. Verifique sua conexão e tente novamente.");
    } finally {
      setSalvando(false);
    }
  };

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

    // 2) Preview imediato (object URL do arquivo original) enquanto prepara upload
    const previewUrl = URL.createObjectURL(file);
    setFormRetratoPreview(previewUrl);
    setRetratoErroMensagem(null);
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

      // 5) Sucesso: URL segura vira o valor do formulário E é persistida
      // imediatamente no Firestore (não depende de "Salvar alterações").
      const url = resultado.secure_url!;
      const alt = (formRetratoAlt.trim() || formNome.trim() || "Retrato do personagem").trim();
      setFormRetratoUrl(url);
      setFormRetratoAlt(alt);
      // Preview agora mostra a URL do Cloudinary (revoga object URL temporário)
      URL.revokeObjectURL(previewUrl);
      setFormRetratoPreview(url);

      if (ficha) {
        const fichaAtualizada: Ficha = {
          ...ficha,
          retrato: { url, alt },
          atualizadaEm: new Date().toISOString(),
        };
        setFicha(fichaAtualizada);
        try {
          await forcarSync(ficha.id, fichaAtualizada);
        } catch {
          setErro("A foto foi enviada, mas não foi possível salvar o retrato no servidor. Verifique sua conexão e tente novamente.");
        }
      }
    } catch (err) {
      URL.revokeObjectURL(previewUrl);
      setRetratoErroMensagem(err instanceof Error ? err.message : "Erro desconhecido ao enviar a foto.");
      setFormRetratoPreview(null);
    } finally {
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
    setFormRetratoUrl("");
    setFormRetratoAlt("");
    setFormRetratoPreview(null);
    setRetratoErroMensagem(null);
    setRetratoErro(false);
    if (!ficha) return;
    const fichaAtualizada: Ficha = {
      ...ficha,
      retrato: null,
      atualizadaEm: new Date().toISOString(),
    };
    setFicha(fichaAtualizada);
    try {
      await forcarSync(ficha.id, fichaAtualizada);
    } catch {
      setErro("Não foi possível remover o retrato no servidor. Verifique sua conexão e tente novamente.");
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

  /** Saldo em vigor (ficha.lt; já reflete compras/ajustes locais). */
  const saldoEmVigor = ficha?.lt ?? 0;

  /**
   * Ajusta o saldo (compras ou ajuste manual do Mestre/jogador).
   * Sincroniza `ficha.lt` e, se em edição, também `formLt` para não divergir no salvar.
   */
  const aoMudarSaldo = (novoSaldo: number) => {
    const seguro = Math.max(0, novoSaldo);
    if (editando) {
      setFicha((atual) => atual ? { ...atual, lt: seguro } : null);
      setFormLt(seguro);
    } else {
      aoMudarCampo({ lt: seguro });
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
      if (editando) {
        setFicha((atual) => atual ? { ...atual, lt: resultado.saldoLT, equipamentos: resultado.inventario } : null);
        setFormLt(resultado.saldoLT);
      } else {
        aoMudarCampo({ lt: resultado.saldoLT, equipamentos: resultado.inventario });
      }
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

  // ── Sobrevivência: recursos pessoais (modal add/edit) ───────────────────

  /** Abre o modal para adicionar novo recurso. */
  const aoAbrirAdicionarRecurso = () => {
    setRecursoFormNome("");
    setRecursoFormQuantidade(1);
    setRecursoFormUnidade("un");
    setEditandoRecursoId("novo");
  };

  /** Abre o modal para editar recurso existente. */
  const aoAbrirEditarRecurso = (recurso: { id: string; nome: string; quantidade: number; unidade: string }) => {
    setRecursoFormNome(recurso.nome);
    setRecursoFormQuantidade(recurso.quantidade);
    setRecursoFormUnidade(recurso.unidade);
    setEditandoRecursoId(recurso.id);
  };

  /** Fecha o modal e limpa o formulário. */
  const aoFecharModalRecurso = () => {
    setEditandoRecursoId(null);
    setRecursoFormNome("");
    setRecursoFormQuantidade(1);
    setRecursoFormUnidade("un");
  };

  /** Salva o recurso (cria ou atualiza) e fecha o modal. */
  const aoSalvarRecurso = () => {
    if (!ficha || !recursoFormNome.trim()) return;
    const recursos = ficha.sobrevivencia ?? [];

    let recursosAtualizados: typeof recursos;
    if (editandoRecursoId === "novo") {
      // Criar novo
      const novoId = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `rec-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
      recursosAtualizados = [
        ...recursos,
        { id: novoId, nome: recursoFormNome.trim(), quantidade: recursoFormQuantidade, unidade: recursoFormUnidade },
      ];
    } else {
      // Atualizar existente
      recursosAtualizados = recursos.map((r) =>
        r.id === editandoRecursoId ? { ...r, nome: recursoFormNome.trim(), quantidade: recursoFormQuantidade, unidade: recursoFormUnidade } : r
      );
    }

    if (editando) {
      setFicha((atual) => atual ? { ...atual, sobrevivencia: recursosAtualizados } : null);
    } else {
      aoMudarCampo({ sobrevivencia: recursosAtualizados });
    }
    aoFecharModalRecurso();
  };

  /** Remove um recurso pessoal. */
  const aoRemoverRecurso = (recursoId: string) => {
    if (!ficha) return;
    const recursosAtualizados = (ficha.sobrevivencia ?? []).filter((r) => r.id !== recursoId);
    if (editando) {
      setFicha((atual) => atual ? { ...atual, sobrevivencia: recursosAtualizados } : null);
    } else {
      aoMudarCampo({ sobrevivencia: recursosAtualizados });
    }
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
    setEditandoSinalMataId("novo");
  };

  /** Abre o modal para editar Sinal da Mata existente. */
  const aoAbrirEditarSinalMata = (sinal: SinalMata) => {
    setSinalFormTipo(sinal.tipo);
    setSinalFormDescricao(sinal.descricao);
    setSinalFormLocal(sinal.local ?? "");
    setSinalFormNotas(sinal.notas ?? "");
    setEditandoSinalMataId(sinal.id);
  };

  /** Fecha o modal de Sinal da Mata e limpa o formulário. */
  const aoFecharModalSinalMata = () => {
    setEditandoSinalMataId(null);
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
    if (editandoSinalMataId === "novo") {
      const novoSinal = criarSinalMata(sinalFormTipo, sinalFormDescricao.trim(), sinalFormLocal.trim(), sinalFormNotas.trim());
      sinaisAtualizados = adicionarSinalMata(sinais, novoSinal);
    } else {
      sinaisAtualizados = sinais.map((s) =>
        s.id === editandoSinalMataId
          ? { ...s, tipo: sinalFormTipo, descricao: sinalFormDescricao.trim(), local: sinalFormLocal.trim() || undefined, notas: sinalFormNotas.trim() || undefined }
          : s
      );
    }

    if (editando) {
      setFicha((atual) => atual ? { ...atual, sinaisMata: sinaisAtualizados } : null);
    } else {
      aoMudarCampo({ sinaisMata: sinaisAtualizados });
    }
    aoFecharModalSinalMata();
  };

  /** Remove um Sinal da Mata. */
  const aoRemoverSinalMata = (sinalId: string) => {
    if (!ficha) return;
    const sinaisAtualizados = removerSinalMata(ficha.sinaisMata ?? [], sinalId);
    if (editando) {
      setFicha((atual) => atual ? { ...atual, sinaisMata: sinaisAtualizados } : null);
    } else {
      aoMudarCampo({ sinaisMata: sinaisAtualizados });
    }
  };

  /** Limpa todos os Sinais da Mata (nova região, nova investigação). */
  const aoLimparSinaisMata = () => {
    if (!ficha) return;
    const sinaisAtualizados = limparSinaisMata();
    if (editando) {
      setFicha((atual) => atual ? { ...atual, sinaisMata: sinaisAtualizados } : null);
    } else {
      aoMudarCampo({ sinaisMata: sinaisAtualizados });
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
      const fichaAtualizada = {
        ...ficha,
        statusAtuais: { ...ficha.statusAtuais, seiva: resultado.seivaResultante },
      };
      if (editando) {
        setFicha(fichaAtualizada);
      } else {
        aoMudarCampo(fichaAtualizada);
      }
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

  // ── Investigação: PI (Pontos Investigativos) ────────────────────────────

  /** Ganha PI no pool compartilhado. */
  const aoGanharPI = (quantidade: number) => {
    if (!ficha) return;
    const novoEstado = ganharPI(ficha.investigacao, quantidade);
    const fichaAtualizada = { ...ficha, investigacao: novoEstado };
    if (editando) setFicha(fichaAtualizada); else aoMudarCampo(fichaAtualizada);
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
    const fichaAtualizada = { ...ficha, investigacao: estado };
    if (editando) setFicha(fichaAtualizada); else aoMudarCampo(fichaAtualizada);
    setAvisoInvestigacao(`✅ ${ROTULO_HABILIDADE_INVESTIGATIVA[habilidade]} (${CUSTO_PI_HABILIDADE[habilidade]} PI) — pool: ${estado.pool}`);
  };

  /** Inicia nova investigação (reseta pool). */
  const aoIniciarInvestigacao = (maximoRecomendado: number) => {
    if (!ficha) return;
    const novoEstado = iniciarInvestigacao(ficha.investigacao, maximoRecomendado);
    const fichaAtualizada = { ...ficha, investigacao: novoEstado };
    if (editando) setFicha(fichaAtualizada); else aoMudarCampo(fichaAtualizada);
    setAvisoInvestigacao(`Nova investigação iniciada (máx. recomendado: ${maximoRecomendado} PI).`);
    setFormMaximoPI(maximoRecomendado);
    setEditandoMaximoPI(false);
  };

  /** Encerra investigação atual (reseta tudo). */
  const aoEncerrarInvestigacao = () => {
    if (!ficha) return;
    const novoEstado = encerrarInvestigacao(ficha.investigacao);
    const fichaAtualizada = { ...ficha, investigacao: novoEstado };
    if (editando) setFicha(fichaAtualizada); else aoMudarCampo(fichaAtualizada);
    setAvisoInvestigacao("Investigação encerrada — pool de PI resetado.");
    setFormMaximoPI(0);
    setEditandoMaximoPI(false);
  };

  /** Ajusta o máximo recomendado (referência visual). */
  const aoAjustarMaximoPI = (maximoRecomendado: number) => {
    if (!ficha) return;
    const novoEstado = ajustarMaximoPI(ficha.investigacao, maximoRecomendado);
    const fichaAtualizada = { ...ficha, investigacao: novoEstado };
    if (editando) setFicha(fichaAtualizada); else aoMudarCampo(fichaAtualizada);
    setAvisoInvestigacao(`Máximo recomendado ajustado para ${maximoRecomendado} PI.`);
    setEditandoMaximoPI(false);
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
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {([
                { key: "corpo", label: "Corpo", status: "Vitalidade", valorMax: statusMaximos.vitalidade },
                { key: "instinto", label: "Instinto", status: "—", valorMax: null },
                { key: "saber", label: "Saber", status: "Seiva", valorMax: statusMaximos.seiva },
                { key: "vontade", label: "Vontade", status: "Sanidade", valorMax: statusMaximos.sanidade },
              ] as const).map(({ key, label, status, valorMax }) => (
                <div key={key} className="attribute-chip">
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="attribute-chip__label">{label}</span>
                    {editando && (
                      <div className="flex items-center gap-1">
                        <button onClick={() => aoMudarAtributo(key, -1)} disabled={salvando || formAtributos[key] <= 0} aria-label={`Reduzir ${label}`} className="attribute-chip__btn">−</button>
                        <span className="w-6 text-center text-xl font-semibold text-foreground">{formAtributos[key]}</span>
                        <button onClick={() => aoMudarAtributo(key, 1)} disabled={salvando || formAtributos[key] >= 5} aria-label={`Aumentar ${label}`} className="attribute-chip__btn">+</button>
                      </div>
                    )}
                  </div>
                  {!editando && (
                    <span className="attribute-chip__value">{formAtributos[key]}</span>
                  )}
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
                        disabled={salvando || atual <= 0}
                        className="status-bar__btn"
                        aria-label={`Reduzir ${label} em 1`}
                        title={`−1 ${label}`}
                      >
                        −
                      </button>
                      <button
                        type="button"
                        onClick={() => aoMudarStatusAtual(key, 1)}
                        disabled={salvando || atual >= maximo}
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
              {editando ? (
                <div className="space-y-3">
                  <label className="block text-sm">
                    <span className="text-muted">Descrição do vínculo</span>
                    <textarea
                      value={formVinculoNatural}
                      onChange={(e) => setFormVinculoNatural(e.target.value)}
                      rows={3}
                      placeholder="Descreva a conexão do seu personagem com a natureza... (ex: 'Filha da Nevoa Antiga', 'Guardião do Bosque Sussurrante')"
                      className="mt-1 w-full rounded border border-borda bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted/50 focus:border-primary focus:outline-none resize-none"
                    />
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={formVinculoNaturalUsado}
                      onChange={(e) => setFormVinculoNaturalUsado(e.target.checked)}
                      disabled={salvando}
                      className="h-4 w-4 rounded border-borda bg-background text-primary focus:ring-primary focus:ring-2"
                    />
                    <span className="text-secondary-foreground">Usado nesta sessão</span>
                  </label>
                  <p className="text-xs text-muted">
                    O Vínculo Natural pode ser usado uma vez por sessão para recuperar Seiva ou Sanidade
                    (até o máximo). Marque quando utilizar.
                  </p>
                </div>
              ) : (
                <div className="rounded border border-borda bg-superficie/50 p-4">
                  {ficha.vinculoNatural?.descricao ? (
                    <>
                      <p className="text-foreground whitespace-pre-wrap">{ficha.vinculoNatural.descricao}</p>
                      <div className="mt-3 flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={ficha.vinculoNatural.usadoNaSessao}
                          onChange={(e) => aoMudarCampo({ vinculoNatural: { ...ficha.vinculoNatural!, usadoNaSessao: e.target.checked } })}
                          disabled={salvando}
                          className="h-4 w-4 rounded border-borda bg-background text-primary focus:ring-primary focus:ring-2"
                        />
                        <span className="text-secondary-foreground">Usado nesta sessão</span>
                        {ficha.vinculoNatural.usadoNaSessao && (
                          <span className="text-xs text-sangue px-2 py-0.5 rounded border border-sangue/40 bg-sangue/10">
                            Vínculo já utilizado
                          </span>
                        )}
                      </div>
                      <p className="mt-2 text-xs text-muted">
                        O Vínculo Natural pode ser usado uma vez por sessão para recuperar Seiva ou Sanidade
                        (até o máximo).
                      </p>
                    </>
                  ) : (
                    <p className="text-muted text-center py-4">
                      Nenhum vínculo definido. Edite a ficha para adicionar.
                    </p>
                  )}
                </div>
              )}
            </div>
          </section>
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
                const total = totalPericia(atributosEmVigor, p);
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
                      {rotuloCalculoPericia(atributosEmVigor, p)} = {total}
                    </div>
                    <div className="skill-card__footer">
                      <span className="skill-card__total tabular-nums" aria-label={`Total de ${p.nome}: ${total}`}>{total}</span>
                      <div className="skill-card__bonus-controls">
                        <button
                          type="button"
                          onClick={() => aoMudarBonus(p.id, -1)}
                          disabled={!editando || salvando || p.bonus <= 0}
                          title={editando ? "Reduzir treinamento" : "Ative a edição para ajustar"}
                          className="skill-card__btn"
                          aria-label={`Reduzir treinamento de ${p.nome}`}
                        >
                          −
                        </button>
                        <button
                          type="button"
                          onClick={() => aoMudarBonus(p.id, 1)}
                          disabled={!editando || salvando || p.bonus >= BONUS_MAXIMO}
                          title={editando ? "Aumentar treinamento" : "Ative a edição para ajustar"}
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
              {editando && (
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <button onClick={() => aoMudarSaldo(saldoEmVigor - 10)} disabled={salvando || saldoEmVigor < 10} className="rounded border border-borda px-2 py-1 text-secondary-foreground hover:bg-secondary/10 disabled:opacity-30" title="−10 LT">−10</button>
                  <button onClick={() => aoMudarSaldo(saldoEmVigor - 1)} disabled={salvando || saldoEmVigor < 1} className="rounded border border-borda px-2 py-1 text-secondary-foreground hover:bg-secondary/10 disabled:opacity-30" title="−1 LT">−1</button>
                  <button onClick={() => aoMudarSaldo(saldoEmVigor + 1)} disabled={salvando} className="rounded border border-primary px-2 py-1 text-primary hover:bg-primary/10" title="+1 LT">+1</button>
                  <button onClick={() => aoMudarSaldo(saldoEmVigor + 10)} disabled={salvando} className="rounded border border-primary px-2 py-1 text-primary hover:bg-primary/10" title="+10 LT">+10</button>
                  <span className="text-xs text-muted ml-2">Ajuste direto (Mestre/Jogador)</span>
                </div>
              )}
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
                          disabled={!editando || salvando || e.quantidade <= 1}
                          title={editando ? "Reduzir quantidade (em 1 remove o item)" : "Ative a edição para ajustar"}
                          className="rounded border border-borda w-7 h-7 text-sm font-medium text-secondary-foreground hover:bg-secondary/10 disabled:opacity-30 disabled:cursor-not-allowed"
                        >
                          −
                        </button>
                        <span className="w-8 text-center text-sm font-medium text-foreground tabular-nums">{e.quantidade}</span>
                        <button
                          onClick={() => aoMudarQuantidade(e.id, 1)}
                          disabled={!editando || salvando}
                          title={editando ? "Aumentar quantidade" : "Ative a edição para ajustar"}
                          className="rounded border border-borda w-7 h-7 text-sm font-medium text-secondary-foreground hover:bg-secondary/10 disabled:opacity-30 disabled:cursor-not-allowed"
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
                              ? "border-secondary bg-secondary/10 text-secondary-foreground"
                              : "border-borda text-muted hover:border-secondary hover:text-secondary-foreground"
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
                            disabled={salvando}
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

          {/* Item personalizado (modo edição) */}
          {editando && (
            <div className="space-y-2 pt-2 border-t border-borda">
              <h4 className="font-display text-md font-semibold text-foreground border-b border-borda pb-1">Item personalizado (adicionar direto ao inventário)</h4>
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
                  disabled={!customNome.trim() || salvando}
                  className="rounded bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                >
                  Adicionar ao inventário
                </button>
              </div>
            </div>
          )}

          {/* ──────────────────────────────────────────────────────────────
               ALQUIMIA
          ────────────────────────────────────────────────────────────── */}
          <div className="space-y-2 pt-2 border-t border-borda">
            <h4 className="font-display text-md font-semibold text-foreground border-b border-borda pb-1 flex items-center gap-2">
              <span className="text-accent">🧪</span> Alquimia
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
                            disabled={!editando || salvando}
                            className="rounded border border-borda w-7 h-7 text-sm font-medium text-secondary-foreground hover:bg-secondary/10 disabled:opacity-30"
                            title={editando ? "Remover 1" : "Ative a edição para ajustar"}
                          >
                            −
                          </button>
                          <span className="w-8 text-center text-sm font-medium text-foreground tabular-nums">{ing.quantidade}</span>
                          <button
                            onClick={() => {
                              const novo = adicionarIngredientes(ficha.alquimia, [{ ingredienteId: ing.id, quantidade: 1 }]);
                              aoMudarCampo({ alquimia: novo });
                            }}
                            disabled={!editando || salvando}
                            className="rounded border border-borda w-7 h-7 text-sm font-medium text-secondary-foreground hover:bg-secondary/10 disabled:opacity-30"
                            title={editando ? "Adicionar 1" : "Ative a edição para ajustar"}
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
                  disabled={salvando || !formColetaIngredienteId}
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
                  disabled={salvando || !formPreparoReceitaId}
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
              <span className="text-muted">🔧</span> Sucata e Fabricação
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
                            disabled={!editando || salvando}
                            className="rounded border border-borda w-7 h-7 text-sm font-medium text-secondary-foreground hover:bg-secondary/10 disabled:opacity-30"
                            title={editando ? "Remover 1" : "Ative a edição para ajustar"}
                          >
                            −
                          </button>
                          <span className="w-8 text-center text-sm font-medium text-foreground tabular-nums">{mat.quantidade}</span>
                          <button
                            onClick={() => {
                              const novo = adicionarMateriais(ficha.sucata, [{ materialId: mat.id, quantidade: 1 }]);
                              aoMudarCampo({ sucata: novo });
                            }}
                            disabled={!editando || salvando}
                            className="rounded border border-borda w-7 h-7 text-sm font-medium text-secondary-foreground hover:bg-secondary/10 disabled:opacity-30"
                            title={editando ? "Adicionar 1" : "Ative a edição para ajustar"}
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
                  disabled={salvando || !formColetaSucataMaterialId}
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
                  disabled={salvando || !formDesmontagemMaterialId}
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
                  disabled={salvando || !formFabricacaoReceitaId}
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
          {/* Cansaço (individual) */}
          <section className="rounded border border-borda bg-superficie/50 p-4 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h3 className="font-display text-lg font-semibold text-foreground">Cansaço</h3>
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
              aria-label={`Cansaço: ${ficha.cansaco} de ${NIVEL_CANSSACO_MAXIMO}`}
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
                disabled={salvando || ficha.cansaco <= 0}
                title="Reduzir Cansaço (descanso/recuperação)"
                className="rounded border border-borda w-9 h-9 text-lg font-medium text-secondary-foreground hover:bg-secondary/10 disabled:opacity-30 disabled:cursor-not-allowed"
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
                        ? "bg-secondary text-secondary-foreground border-secondary"
                        : "bg-background border-borda text-foreground hover:bg-secondary/10"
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
                        ? "bg-secondary border-secondary text-secondary-foreground"
                        : "border-borda bg-background text-foreground hover:border-secondary hover:text-secondary-foreground"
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
                    {editando && (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => aoAbrirEditarRecurso(r)}
                          disabled={salvando}
                          className="rounded border border-borda w-7 h-7 text-sm font-medium text-foreground hover:bg-secondary/10 disabled:opacity-30"
                          title="Editar recurso"
                        >
                          ✎
                        </button>
                        <button
                          onClick={() => aoRemoverRecurso(r.id)}
                          disabled={salvando}
                          className="rounded border border-sangue/30 w-7 h-7 text-sm font-medium text-sangue hover:bg-sangue/10 disabled:opacity-30"
                          title="Remover recurso"
                        >
                          ✕
                        </button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {/* Cadastrar recurso — ação sempre visível (encontrável sem ativar edição);
                editar/remover continuam exigindo o modo de edição */}
            <button
              className="w-full rounded border border-primary px-3 py-2 text-sm text-primary hover:bg-primary/10 disabled:opacity-50"
              onClick={aoAbrirAdicionarRecurso}
              disabled={salvando}
              aria-label="Cadastrar novo recurso pessoal"
            >
              + Cadastrar recurso
            </button>

            {/* Modal Adicionar/Editar Recurso — glass panel */}
            {editandoRecursoId && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={aoFecharModalRecurso} role="dialog" aria-modal="true" aria-labelledby="modal-recurso-titulo">
                <div className="w-full max-w-md glass-panel rounded-xl p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
                  <h3 id="modal-recurso-titulo" className="font-display text-lg font-semibold text-foreground">
                    {editandoRecursoId === "novo" ? "Adicionar Recurso Pessoal" : "Editar Recurso Pessoal"}
                  </h3>
                  <div className="space-y-3">
                    <label className="block text-sm">
                      <span className="text-muted">Nome *</span>
                      <input
                        value={recursoFormNome}
                        onChange={(e) => setRecursoFormNome(e.target.value)}
                        required
                        maxLength={60}
                        autoFocus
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
                      onClick={aoFecharModalRecurso}
                      className="rounded border border-borda px-3 py-2 text-sm text-foreground hover:bg-background transition-colors"
                    >
                      Cancelar
                    </button>
                    <button
                      onClick={aoSalvarRecurso}
                      disabled={salvando || !recursoFormNome.trim()}
                      className="rounded border border-primary px-3 py-2 text-sm font-medium text-primary hover:bg-primary/10 disabled:opacity-50"
                    >
                      {editandoRecursoId === "novo" ? "Adicionar" : "Salvar"}
                    </button>
                  </div>
                </div>
              </div>
            )}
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
                disabled={salvando}
                className="rounded border border-primary bg-primary/10 px-4 py-2 text-sm font-medium text-primary hover:bg-primary/20 transition-colors"
              >
                Rolar Teste de Viagem (3d6)
              </button>
              {resultadoViagem && (
                <button
                  type="button"
                  onClick={aoLimparResultadoViagem}
                  disabled={salvando}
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
              {editando && (
                <button
                  type="button"
                  onClick={aoAbrirAdicionarSinalMata}
                  disabled={salvando}
                  className="rounded border border-primary px-3 py-1.5 text-xs font-medium text-primary hover:bg-primary/10 transition-colors"
                >
                  + Adicionar Sinal
                </button>
              )}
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
                              {editando && (
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    onClick={() => aoAbrirEditarSinalMata(sinal)}
                                    disabled={salvando}
                                    className="rounded border border-borda w-7 h-7 text-sm font-medium text-foreground hover:bg-secondary/10 disabled:opacity-30"
                                    title="Editar sinal"
                                  >
                                    ✎
                                  </button>
                                  <button
                                    onClick={() => aoRemoverSinalMata(sinal.id)}
                                    disabled={salvando}
                                    className="rounded border border-sangue/30 w-7 h-7 text-sm font-medium text-sangue hover:bg-sangue/10 disabled:opacity-30"
                                    title="Remover sinal"
                                  >
                                    ✕
                                  </button>
                                </div>
                              )}
                            </div>
                            {sinal.local && (
                              <p className="text-xs text-muted">📍 {sinal.local}</p>
                            )}
                            {sinal.notas && (
                              <p className="text-xs text-muted/80 italic">💭 {sinal.notas}</p>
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

            {editando && (ficha.sinaisMata?.length ?? 0) > 0 && (
              <button
                type="button"
                onClick={aoLimparSinaisMata}
                disabled={salvando}
                className="w-full rounded border border-sangue/40 bg-sangue/10 px-3 py-2 text-sm font-medium text-sangue hover:bg-sangue/20 transition-colors"
              >
                Limpar todos os Sinais da Mata
              </button>
            )}

            {/* Modal Adicionar/Editar Sinal da Mata — glass panel */}
            {editandoSinalMataId && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={aoFecharModalSinalMata} role="dialog" aria-modal="true" aria-labelledby="modal-sinal-mata-titulo">
                <div className="w-full max-w-md glass-panel rounded-xl p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
                  <h3 id="modal-sinal-mata-titulo" className="font-display text-lg font-semibold text-foreground">
                    {editandoSinalMataId === "novo" ? "Adicionar Sinal da Mata" : "Editar Sinal da Mata"}
                  </h3>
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
                        autoFocus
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
                      onClick={aoFecharModalSinalMata}
                      className="rounded border border-borda px-3 py-2 text-sm text-foreground hover:bg-background transition-colors"
                    >
                      Cancelar
                    </button>
                    <button
                      onClick={aoSalvarSinalMata}
                      disabled={salvando || !sinalFormDescricao.trim()}
                      className="rounded border border-primary px-3 py-2 text-sm font-medium text-primary hover:bg-primary/10 disabled:opacity-50"
                    >
                      {editandoSinalMataId === "novo" ? "Adicionar" : "Salvar"}
                    </button>
                  </div>
                </div>
              </div>
            )}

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
                          disabled={salvando}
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
                              disabled={salvando}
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
                      {sucesso ? "✅" : "⛔"} {avisoRitual}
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
                            <span className="ritual-card__meta-item ritual-card__meta-item--used">
                              ✓ Usado na cena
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
                          <span>⏱️ {def.tempoConjuracao}</span>
                          <span>📏 {def.alcance}</span>
                          <span>🎯 {def.alvo}</span>
                          <span>⏳ {def.duracao}</span>
                          <span>🎲 {teste.rotulo}</span>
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
                            disabled={salvando || usadoNaCena}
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
                            {usadoNaCena ? "✓ Usado na cena" : `✨ Conjurar (−${def.custoSeiva} Seiva)`}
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

      case "investigacao": {
        const pi = ficha.investigacao;
        return (
          <div className="space-y-4">
            {/* Aviso/feedback de PI */}
            {avisoInvestigacao && (
              (() => {
                const sucesso = avisoInvestigacao.startsWith("✅") || avisoInvestigacao.startsWith("+");
                return (
                  <div
                    className={`flex items-start justify-between gap-2 rounded border px-3 py-2 ${
                      sucesso ? "border-primary/40 bg-primary/10" : "border-sangue/40 bg-sangue/10"
                    }`}
                    role="alert"
                  >
                    <p className={`text-sm ${sucesso ? "text-primary" : "text-sangue"}`}>
                      {sucesso ? "✅" : "⛔"} {avisoInvestigacao}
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
                    onClick={() => { setFormMaximoPI(3); setEditandoMaximoPI(true); }}
                    disabled={salvando}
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
                      disabled={salvando}
                      className="rounded border border-sangue/40 bg-sangue/10 px-3 py-1.5 text-xs font-medium text-sangue hover:bg-sangue/20 transition-colors"
                      title="Encerra a investigação e reseta o pool de PI"
                    >
                      Encerrar Investigação
                    </button>
                    <button
                      type="button"
                      onClick={() => { setFormMaximoPI(pi.maximoRecomendado); setEditandoMaximoPI(true); }}
                      disabled={salvando}
                      className="rounded border border-borda bg-superficie px-3 py-1.5 text-xs font-medium text-muted hover:bg-borda/50 transition-colors"
                      title="Ajusta o máximo recomendado (referência visual)"
                    >
                      Ajustar Máx.
                    </button>
                  </>
                )}
                {editandoMaximoPI && (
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
                      disabled={salvando}
                      className="rounded border border-primary bg-primary/10 px-2 py-1 text-xs text-primary hover:bg-primary/20"
                    >
                      OK
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditandoMaximoPI(false)}
                      disabled={salvando}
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
                disabled={salvando}
                className="rounded border border-primary bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary hover:bg-primary/20 transition-colors"
                title="Ganha 1 PI (pista, conexão, revelação)"
              >
                +1 PI (pista)
              </button>
              <button
                type="button"
                onClick={() => aoGanharPI(2)}
                disabled={salvando}
                className="rounded border border-primary bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary hover:bg-primary/20 transition-colors"
                title="Ganha 2 PI (conexão importante, revelação maior)"
              >
                +2 PI (conexão)
              </button>
              <button
                type="button"
                onClick={() => aoGanharPI(3)}
                disabled={salvando}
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
                        disabled={salvando || pi.pool < CUSTO_PI_HABILIDADE[id]}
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
      {/* Botão voltar + Header — glass panel */}
      <header className="w-full max-w-4xl mx-auto py-4 flex items-start justify-between gap-4 glass-panel rounded-xl p-4">
        <button onClick={aoVoltar} className="flex items-center gap-2 rounded border border-borda px-3 py-2 text-sm text-muted transition-colors hover:border-primary hover:text-primary flex-shrink-0">
          ← Voltar
        </button>
        <div className="flex-1 min-w-0">
          <h1 className="font-display text-3xl font-semibold tracking-wide text-foreground truncate">{ficha.nome}</h1>
          <p className="text-sm text-muted">
            {ficha.classe ? ROTULO_CLASSE[ficha.classe] : "Sem classe"} · UM: <span className="font-medium text-secondary-foreground">{ficha.um}</span>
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
            <span className="flex items-center gap-1.5 text-xs text-secondary-foreground" title="Salvo">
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
        <button onClick={aoAlternarEdicao} disabled={salvando} className="rounded border border-primary px-4 py-2 text-sm font-medium text-primary hover:bg-primary/10 disabled:opacity-50 flex-shrink-0">
          {editando ? "Cancelar" : "Editar"}
        </button>
      </header>

      {/* Cabeçalho/Resumo superior sempre visível — glass panel */}
      <section className="w-full max-w-4xl mx-auto mb-6" aria-label="Resumo do personagem">
        <div className="glass-panel rounded-xl p-4 sm:p-6">
          <div className="grid grid-cols-1 sm:grid-cols-[120px_1fr] gap-4 sm:gap-6 items-start">
            {/* Retrato — estilo Grimório com anéis */}
            <div className="flex justify-center sm:justify-start">
              <div className="relative w-28 h-28 sm:w-32 sm:h-32 flex-shrink-0">
                {/* Anel externo — accent */}
                <span aria-hidden="true" className="absolute -inset-2 rounded-full border border-accent/30" />
                {/* Moldura — primary (cobre-dourado) */}
                <div className="relative size-full overflow-hidden rounded-full border border-primary/70">
                  {isUrlRetratoValida(ficha.retrato?.url) ? (
                    <img
                      src={ficha.retrato!.url}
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
                    <div className="w-full h-full flex items-center justify-center bg-secondary/10 text-secondary-foreground text-3xl sm:text-4xl font-display select-none">
                      {iniciaisRetrato(ficha.nome)}
                    </div>
                  ) : null}
                  {editando && isUrlRetratoValida(ficha.retrato?.url) && !retratoErro && (
                    <button
                      type="button"
                      onClick={aoLimparRetrato}
                      className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-sangue/90 text-foreground text-xs font-bold hover:bg-sangue transition-colors"
                      aria-label="Remover retrato"
                    >
                      ×
                    </button>
                  )}
                </div>
              </div>
            </div>

              {/* Info principal */}
              <div className="space-y-3 sm:pt-2">
                {editando ? (
                  <div className="space-y-3">
                    <label className="block text-sm">
                      <span className="text-muted">Nome *</span>
                      <input value={formNome} onChange={(e) => setFormNome(e.target.value)} required maxLength={40} className="mt-1 w-full rounded border border-borda bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted/50 focus:border-primary focus:outline-none" />
                    </label>
                    <label className="block text-sm">
                      <span className="text-muted">Tradição Mágica (classe)</span>
                      <select value={formClasse ?? ""} onChange={(e) => setFormClasse((e.target.value || null) as Classe | null)} className="mt-1 w-full rounded border border-borda bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none">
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
                    {formClasse && CLASSE_POR_ID[formClasse]?.pedeAfinidade && (
                      <label className="block text-sm">
                        <span className="text-muted">Afinidade Elemental *</span>
                        <select
                          value={formAfinidadeElemental ?? ""}
                          onChange={(e) => setFormAfinidadeElemental((e.target.value || null) as AfinidadeElemental | null)}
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
                      {/* Input oculto — acionado via ref pelos botões */}
                      <input
                        ref={retratoInputRef}
                        type="file"
                        accept="image/*"
                        onChange={aoMudarRetratoFile}
                        disabled={salvando || retratoEnviando}
                        className="sr-only"
                        aria-label="Selecionar arquivo de retrato do dispositivo"
                      />
                      <div className="mt-1 space-y-3">
                        {/* Botões principais — estilo nature/witchcraft/horror */}
                        <div className="flex flex-wrap items-center gap-2">
                          {(!formRetratoUrl && !formRetratoPreview) ? (
                            // Sem retrato: botão principal "Importar"
                            <button
                              type="button"
                              onClick={() => retratoInputRef.current?.click()}
                              disabled={salvando || retratoEnviando}
                              className="rounded border border-primary bg-primary/10 px-4 py-2 text-sm font-medium text-primary hover:bg-primary/20 disabled:opacity-50 transition-colors"
                            >
                              Importar foto do dispositivo
                            </button>
                          ) : (
                            // Com retrato/preview: "Trocar" + "Remover"
                            <>
                              <button
                                type="button"
                                onClick={() => retratoInputRef.current?.click()}
                                disabled={salvando || retratoEnviando}
                                className="rounded border border-borda bg-background px-4 py-2 text-sm font-medium text-foreground hover:bg-secondary/10 disabled:opacity-50 transition-colors"
                              >
                                Trocar foto
                              </button>
                              <button
                                type="button"
                                onClick={aoLimparRetrato}
                                disabled={salvando || retratoEnviando}
                                className="rounded border border-sangue/40 bg-sangue/10 px-4 py-2 text-sm font-medium text-sangue hover:bg-sangue/20 disabled:opacity-50 transition-colors"
                              >
                                Remover foto
                              </button>
                            </>
                          )}
                        </div>

                        {/* Preview durante upload / após seleção */}
                        {formRetratoPreview && (
                          <div className="relative w-24 h-24 rounded-lg overflow-hidden border border-borda bg-background">
                            <img
                              src={formRetratoPreview}
                              alt="Preview do retrato"
                              className="w-full h-full object-cover object-[50%_40%]"
                            />
                            {retratoEnviando && (
                              <div className="absolute inset-0 flex items-center justify-center bg-black/60 text-foreground" role="status" aria-live="polite" aria-busy="true">
                                <div className="flex flex-col items-center gap-2">
                                  <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                                  <span className="text-xs font-medium">Enviando…</span>
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Mensagem de erro de validação/upload */}
                        {retratoErroMensagem && (
                          <p className="text-sm text-sangue" role="alert" aria-live="polite">
                            {retratoErroMensagem}
                          </p>
                        )}

                        <p className="text-xs text-muted">
                          JPG, PNG ou WebP — máx. 5 MB. A imagem será redimensionada para 800px e otimizada.
                        </p>
                      </div>
                    </label>
                    <label className="block text-sm">
                      <span className="text-muted">Alt do retrato</span>
                      <input value={formRetratoAlt} onChange={(e) => setFormRetratoAlt(e.target.value)} placeholder="Descrição da imagem" className="mt-1 w-full rounded border border-borda bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted/50 focus:border-primary focus:outline-none" />
                    </label>
                    <label className="block text-sm">
                      <span className="text-muted">LT (Lótus)</span>
                      <input type="number" value={formLt} onChange={(e) => setFormLt(Number(e.target.value) || 0)} min={0} className="mt-1 w-full rounded border border-borda bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none" />
                    </label>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-3 text-sm">
                      <span className="font-medium text-secondary-foreground">{ficha.classe ? ROTULO_CLASSE[ficha.classe] : "Sem classe"}</span>
                      <span className="text-muted">|</span>
                      <span className="text-muted">LT:</span>
                      <span className="font-medium text-secondary-foreground">{ficha.lt}</span>
                    </div>
                  </div>
                )}

          {/* Habilidades de Classe — sempre visível (também em edição); deriva de CLASSE_POR_ID */}
          {ficha.classe && CLASSE_POR_ID[ficha.classe] && (
            <section aria-label="Habilidades de classe" className="rounded border border-borda bg-superficie/50 p-4 space-y-3">
              <div className="flex flex-wrap items-center gap-2 border-b border-borda pb-2">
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
              </div>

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
            </section>
          )}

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
                          <button onClick={() => aoMudarAtributo(key, -1)} disabled={salvando || (editando ? formAtributos[key] : ficha.atributos[key]) <= 0} className="rounded border border-borda w-7 h-7 text-sm font-medium text-secondary-foreground hover:bg-secondary/10 disabled:opacity-40">−</button>
                          <span className="w-7 text-center text-lg font-semibold text-foreground">{valor}</span>
                          <button onClick={() => aoMudarAtributo(key, 1)} disabled={salvando || (editando ? formAtributos[key] : ficha.atributos[key]) >= 5} className="rounded border border-borda w-7 h-7 text-sm font-medium text-secondary-foreground hover:bg-secondary/10 disabled:opacity-40">+</button>
                        </div>
                      ) : (
                        <div className="text-2xl font-semibold text-foreground mt-1">{valor}</div>
                      )}
                    </div>
                  ))}
                </div>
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

      {/* Navegação por abas — accessible tablist */}
      <nav className="w-full max-w-4xl mx-auto mb-4" aria-label="Abas da ficha">
        <div
          role="tablist"
          className="sheet-tabs__list"
          aria-label="Abas da ficha de personagem"
        >
          {ABAS.map((aba) => (
            <button
              key={aba.id}
              role="tab"
              id={`tab-${aba.id}`}
              aria-controls={`panel-${aba.id}`}
              aria-selected={abaAtiva === aba.id}
              tabIndex={abaAtiva === aba.id ? 0 : -1}
              onClick={() => setAbaAtiva(aba.id)}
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
                  setAbaAtiva(tabs[nextIndex]);
                  // Focus the next tab
                  const nextTab = document.getElementById(`tab-${tabs[nextIndex]}`);
                  nextTab?.focus();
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

      {/* Botões de salvamento fixos no rodapé quando editando — glass panel */}
      {editando && (
        <footer className="fixed bottom-0 left-0 right-0 bg-background/95 backdrop-blur-sm border-t border-borda p-4 z-40">
          <div className="max-w-4xl mx-auto flex items-center justify-end gap-3">
            <span className="text-sm text-muted hidden sm:block">
              Alterações não salvas
            </span>
            <button onClick={aoSalvar} disabled={salvando} className="rounded bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:cursor-wait disabled:opacity-60">
              {salvando ? "Salvando..." : "Salvar alterações"}
            </button>
          </div>
        </footer>
      )}
    </main>
  );
}