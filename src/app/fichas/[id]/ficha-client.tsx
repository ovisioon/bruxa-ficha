"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth/react";
import { useFichas } from "@/lib/fichas/react";
import { ROTULO_CLASSE } from "@/domain/ficha";
import type { Ficha, Classe, Pericia, Equipamento, RecursoSobrevivencia, Condicao, Ritual } from "@/domain/ficha";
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
  const { fichas, carregando: carregandoLista, obter, salvar } = useFichas();

  const fichaId = params.id as string;
  const [ficha, setFicha] = useState<Ficha | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [abaAtiva, setAbaAtiva] = useState<AbaId>("personagem");
  const [editando, setEditando] = useState(false);

  // Estados de formulário para edição
  const [formNome, setFormNome] = useState("");
  const [formClasse, setFormClasse] = useState<Classe | null>(null);
  const [formRetratoUrl, setFormRetratoUrl] = useState("");
  const [formRetratoAlt, setFormRetratoAlt] = useState("");
  const [formUm, setFormUm] = useState(0);
  const [formAtributos, setFormAtributos] = useState<Atributos>({ corpo: 0, instinto: 0, saber: 0, vontade: 0 });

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
        // Recalcula status máximos; mantém atuais se não excederem
        statusAtuais: {
          vitalidade: Math.min(ficha.statusAtuais.vitalidade, statusMaximos.vitalidade),
          seiva: Math.min(ficha.statusAtuais.seiva, statusMaximos.seiva),
          sanidade: Math.min(ficha.statusAtuais.sanidade, statusMaximos.sanidade),
        },
        atualizadaEm: new Date().toISOString(),
      };
      await salvar(fichaAtualizada);
      setFicha(fichaAtualizada);
      setEditando(false);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao salvar ficha.");
    } finally {
      setSalvando(false);
    }
  };

  const aoMudarAtributo = (atributo: keyof Atributos, delta: number) => {
    setFormAtributos((atual: Atributos) => ({
      ...atual,
      [atributo]: Math.max(0, Math.min(5, atual[atributo] + delta)),
    }));
  };

  const aoMudarStatusAtual = (status: keyof typeof statusAtuais, delta: number) => {
    if (!ficha) return;
    const maximo = status === "vitalidade" ? statusMaximos.vitalidade
      : status === "seiva" ? statusMaximos.seiva
      : statusMaximos.sanidade;
    const novoValor = Math.max(0, Math.min(maximo, (ficha.statusAtuais[status] ?? 0) + delta));
    setFicha((atual) => atual ? {
      ...atual,
      statusAtuais: { ...atual.statusAtuais, [status]: novoValor },
    } : null);
  };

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

      case "pericias": return (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold text-pergaminho">Perícias</h3>
            <button disabled={salvando} className="rounded border border-musgo px-3 py-1.5 text-xs text-musgo-claro hover:bg-musgo/10 disabled:opacity-50">+ Adicionar</button>
          </div>
          {ficha.pericias.length === 0 ? (
            <p className="text-sm text-muted text-center py-8">Nenhuma perícia cadastrada.</p>
          ) : (
            <ul className="space-y-2">
              {ficha.pericias.map((p) => (
                <li key={p.id} className="flex items-center justify-between rounded border border-borda bg-superficie/50 p-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-musgo-claro truncate">{p.nome}</span>
                      <span className="text-xs text-muted px-2 py-0.5 rounded bg-borda">{ROTULO_CLASSE[p.atributoBase as Classe] ?? p.atributoBase}</span>
                      {p.especializacao && <span className="text-xs text-muted">({p.especializacao})</span>}
                    </div>
                    <div className="text-sm text-muted mt-1">Valor: {p.valor} | Atributo base: {p.atributoBase}</div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      );

      case "equipamentos": return (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold text-pergaminho">Equipamentos</h3>
            <button disabled={salvando} className="rounded border border-musgo px-3 py-1.5 text-xs text-musgo-claro hover:bg-musgo/10 disabled:opacity-50">+ Adicionar</button>
          </div>
          {ficha.equipamentos.length === 0 ? (
            <p className="text-sm text-muted text-center py-8">Nenhum equipamento.</p>
          ) : (
            <ul className="space-y-2">
              {ficha.equipamentos.map((e) => (
                <li key={e.id} className="flex items-center justify-between rounded border border-borda bg-superficie/50 p-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-musgo-claro truncate">{e.nome}</span>
                      {e.equipado && <span className="text-xs text-musgo px-2 py-0.5 rounded bg-musgo/10 border border-musgo/30">Equipado</span>}
                      <span className="text-xs text-muted">x{e.quantidade}</span>
                    </div>
                    {e.descricao && <div className="text-sm text-muted mt-1 line-clamp-1">{e.descricao}</div>}
                    {e.peso && <div className="text-xs text-muted">{e.peso} kg</div>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      );

      case "sobrevivencia": return (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold text-pergaminho">Sobrevivência</h3>
            <button disabled={salvando} className="rounded border border-musgo px-3 py-1.5 text-xs text-musgo-claro hover:bg-musgo/10 disabled:opacity-50">+ Adicionar</button>
          </div>
          {ficha.sobrevivencia.length === 0 ? (
            <p className="text-sm text-muted text-center py-8">Nenhum recurso de sobrevivência.</p>
          ) : (
            <ul className="space-y-2">
              {ficha.sobrevivencia.map((r) => (
                <li key={r.id} className="flex items-center justify-between rounded border border-borda bg-superficie/50 p-3">
                  <div>
                    <span className="font-medium text-musgo-claro">{r.nome}</span>
                    <span className="text-sm text-muted ml-2">{r.quantidade} {r.unidade}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      );

      case "condicoes": return (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold text-pergaminho">Condições</h3>
            <button disabled={salvando} className="rounded border border-sangue px-3 py-1.5 text-xs text-sangue hover:bg-sangue/10 disabled:opacity-50">+ Adicionar</button>
          </div>
          {ficha.condicoes.length === 0 ? (
            <p className="text-sm text-muted text-center py-8">Nenhuma condição ativa.</p>
          ) : (
            <ul className="space-y-2">
              {ficha.condicoes.map((c) => (
                <li key={c.id} className="rounded border border-borda bg-superficie/50 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-sangue">{c.nome}</span>
                        <span className={`text-xs px-2 py-0.5 rounded border ${
                          c.severidade === "critica" ? "border-sangue text-sangue bg-sangue/10" :
                          c.severidade === "grave" ? "border-sangue text-sangue bg-sangue/10" :
                          c.severidade === "moderada" ? "border-musgo text-musgo-claro bg-musgo/10" :
                          "border-muted text-muted bg-muted/10"
                        }`}>{c.severidade}</span>
                      </div>
                      <p className="text-sm text-muted mt-1">{c.descricao}</p>
                      {c.fonte && <p className="text-xs text-muted mt-1">Fonte: {c.fonte}</p>}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      );

      case "rituais": return (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold text-pergaminho">Rituais & Magia</h3>
            <button disabled={salvando} className="rounded border border-musgo px-3 py-1.5 text-xs text-musgo-claro hover:bg-musgo/10 disabled:opacity-50">+ Adicionar</button>
          </div>
          {ficha.rituais.length === 0 ? (
            <p className="text-sm text-muted text-center py-8">Nenhum ritual conhecido.</p>
          ) : (
            <ul className="space-y-2">
              {ficha.rituais.map((r) => (
                <li key={r.id} className="rounded border border-borda bg-superficie/50 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-musgo-claro">{r.nome}</span>
                        <span className="text-xs text-muted px-2 py-0.5 rounded bg-borda">{ROTULO_CLASSE[r.classe]}</span>
                        <span className="text-xs text-muted">Nível {r.nivel}</span>
                        <span className="text-xs text-sangue">Seiva: {r.custoSeiva}</span>
                        {r.preparado && <span className="text-xs text-musgo px-2 py-0.5 rounded bg-musgo/10 border border-musgo/30">Preparado</span>}
                      </div>
                      <p className="text-sm text-muted mt-1">{r.descricao}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      );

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
                      <span className="text-muted">Classe</span>
                      <select value={formClasse ?? ""} onChange={(e) => setFormClasse(e.target.value === "bruxarias" ? "bruxarias" : e.target.value === "ciganas" ? "ciganas" : null)} className="mt-1 w-full rounded border border-borda bg-background px-3 py-2 text-sm text-foreground focus:border-musgo focus:outline-none">
                        <option value="">Nenhuma</option>
                        <option value="bruxarias" className="text-musgo-claro">Bruxarias</option>
                        <option value="ciganas" className="text-musgo-claro">Ciganas</option>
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