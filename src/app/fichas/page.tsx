"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth/react";
import { useFichas } from "@/lib/fichas/react";
import { ROTULO_CLASSE } from "@/domain/ficha";
import type { Ficha, Classe } from "@/domain/ficha";
import type { Atributos } from "@/domain/atributos";

/**
 * Página principal de fichas.
 *
 * - Lista as fichas do usuário logado.
 * - Formulário para criar nova ficha (nome obrigatório, classe opcional).
 * - Formulário oculto até o usuário clicar "Criar nova ficha".
 * - Ações por ficha: Abrir/Editar, Renomear, Excluir.
 */
export default function FichasPage() {
  const { sessao, sair } = useAuth();
  const {
    fichas,
    carregando,
    salvando,
    erro,
    limparErro,
    criar,
    remover,
    carregar,
    obter,
    salvar,
  } = useFichas();
  const router = useRouter();

  const [nome, setNome] = useState<string>("");
  const [classe, setClasse] = useState<"bruxarias" | "ciganas" | null>(null);
  const [modoCriar, setModoCriar] = useState(false);

  // Estado para edição de ficha
  const [editandoFicha, setEditandoFicha] = useState<Ficha | null>(null);
  const [editNome, setEditNome] = useState<string>("");
  const [editClasse, setEditClasse] = useState<"bruxarias" | "ciganas" | null>(null);
  const [editAtributos, setEditAtributos] = useState<Atributos>({
    corpo: 0,
    instinto: 0,
    saber: 0,
    vontade: 0,
  });

  // Redireciona se não estiver logado
  useEffect(() => {
    if (!sessao) {
      router.replace("/login");
    }
  }, [sessao, router]);

  // Carrega fichas quando a sessão mudar
  useEffect(() => {
    if (sessao) {
      limparErro();
      carregar();
    }
  }, [sessao, limparErro, carregar]);

  const aoCriar = async (evento: React.FormEvent) => {
    evento.preventDefault();
    if (modoCriar) {
      const novo = await criar({ nome, classe });
      if (novo) {
        setNome("");
        setClasse(null);
        limparErro();
      }
      setModoCriar(false);
    } else {
      limparErro();
    }
  };

  const aoCancelar = () => setModoCriar(false);

  const aoLogar = () => {
    sair();
    router.replace("/login");
  };

  // Abre modal de edição
  const aoAbrir = async (fichaId: string) => {
    limparErro();
    const ficha = await obter(fichaId);
    if (ficha) {
      setEditandoFicha(ficha);
      setEditNome(ficha.nome);
      setEditClasse(ficha.classe);
      setEditAtributos(ficha.atributos);
    }
  };

  // Salva alterações da ficha aberta
  const aoSalvarEdicao = async () => {
    if (!editandoFicha) return;
    const fichaAtualizada: Ficha = {
      ...editandoFicha,
      nome: editNome,
      classe: editClasse,
      atributos: editAtributos,
      // Recalcula status derivados baseado nos atributos
      statusAtuais: {
        vitalidade: 8 * editAtributos.corpo,
        seiva: 3 + editAtributos.saber + editAtributos.vontade,
        sanidade: 8 * editAtributos.vontade,
      },
    };
    await salvar(fichaAtualizada);
    setEditandoFicha(null);
  };

  const aoFecharEdicao = () => {
    setEditandoFicha(null);
    setEditNome("");
    setEditClasse(null);
    setEditAtributos({ corpo: 0, instinto: 0, saber: 0, vontade: 0 });
  };

  // Renomeia inline (simplificado - usa o modal de edição)
  const aoRenomear = async (ficha: Ficha) => {
    const novoNome = prompt("Novo nome:", ficha.nome);
    if (novoNome && novoNome.trim() !== ficha.nome) {
      const fichaAtualizada: Ficha = { ...ficha, nome: novoNome.trim() };
      await salvar(fichaAtualizada);
    }
  };

  // Manipuladores de atributos
  const aoMudarAtributo = (atributo: keyof Atributos, delta: number) => {
    setEditAtributos((atual: Atributos) => ({
      ...atual,
      [atributo]: Math.max(0, Math.min(5, atual[atributo] + delta)),
    }));
  };

  return (
    <main className="flex min-h-screen flex-1 flex-col items-center justify-center px-4">
      <h1 className="font-display text-5xl font-semibold tracking-wide text-pergaminho">
        Minhas Fichas
      </h1>

      <div className="w-full max-w-sm space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-borda pb-4">
          <span className="text-sm text-muted">
            Conectado como <span className="font-medium text-musgo-claro">@{sessao?.username}</span>
          </span>
          <button
            onClick={aoLogar}
            className="rounded border border-borda px-3 py-1.5 text-xs text-muted transition-colors hover:border-musgo hover:text-musgo"
          >
            Sair
          </button>
        </div>

        {/* Lista de fichas */}
        <div>
          <h2 className="text-lg font-semibold mb-4">Fichas criadas</h2>
          {carregando ? (
            <p className="text-sm text-muted">Carregando fichas…</p>
          ) : fichas.length > 0 ? (
            <ul className="space-y-3">
              {fichas.map((f) => (
                <li
                  key={f.id}
                  className="flex flex-col gap-3 rounded border border-borda bg-superficie p-3 shadow-sm shadow-black/10"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-col gap-1 flex-1 min-w-0">
                      <span className="font-semibold text-musgo-claro truncate">{f.nome}</span>
                      <span className="text-xs text-muted">
                        {(f.classe ? ROTULO_CLASSE[f.classe] : "Sem classe")} · 
                        Vitalidade: {f.statusAtuais?.vitalidade ?? 0} · 
                        Seiva: {f.statusAtuais?.seiva ?? 0} · 
                        Sanidade: {f.statusAtuais?.sanidade ?? 0}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <button
                        onClick={() => aoAbrir(f.id)}
                        disabled={salvando}
                        className="rounded border border-borda px-2 py-1 text-xs text-musgo-claro transition-colors hover:border-musgo hover:bg-musgo/10 disabled:opacity-60"
                        title="Abrir/Editar ficha"
                      >
                        Abrir
                      </button>
                      <button
                        onClick={() => aoRenomear(f)}
                        disabled={salvando}
                        className="rounded border border-borda px-2 py-1 text-xs text-muted transition-colors hover:border-musgo hover:text-musgo disabled:opacity-60"
                        title="Renomear"
                      >
                        Renomear
                      </button>
                      <button
                        onClick={() => {
                          if (confirm(`Excluir a ficha "${f.nome}"?`)) {
                            remover(f.id);
                          }
                        }}
                        disabled={salvando}
                        className="rounded border border-borda px-2 py-1 text-xs text-sangue transition-colors hover:border-sangue hover:text-sangue disabled:opacity-60"
                        title="Excluir"
                      >
                        Excluir
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">Nenhuma ficha. Crie a sua abaixo.</p>
          )}
        </div>

        {/* Formulário de criação */}
        <form onSubmit={aoCriar} className="rounded-lg border border-borda bg-superficie p-4 shadow-lg shadow-black/20">
          <button
            type="button"
            onClick={() => setModoCriar((aberto) => !aberto)}
            className={`mb-4 w-full text-left text-sm text-musgo-claro hover:underline ${modoCriar ? "hidden" : ""}`}
          >
            + Criar nova ficha
          </button>

          {modoCriar && (
            <div className="space-y-3">
              <label className="block text-sm">
                <span className="text-muted">Nome do personagem *</span>
                <input
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  required
                  maxLength={40}
                  placeholder="Corvo da Nevoa"
                  className="mt-1 w-full rounded border border-borda bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted/50 focus:border-musgo focus:outline-none"
                />
              </label>

              <label className="block text-sm">
                <span className="text-muted">Classe</span>
                <select
                  value={classe ?? ""}
                  onChange={(e) =>
                    setClasse((e.target.value === "bruxarias" ? "bruxarias" : e.target.value === "ciganas" ? "ciganas" : null) as any)
                  }
                  disabled={carregando || salvando}
                  className="mt-1 w-full rounded border border-borda bg-background px-3 py-2 text-sm text-foreground focus:border-musgo focus:outline-none"
                >
                  <option value="">Nenhuma</option>
                  <option value="bruxarias" className="text-musgo-claro">
                    Bruxarias
                  </option>
                  <option value="ciganas" className="text-musgo-claro">
                    Ciganas
                  </option>
                </select>
              </label>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="submit"
                  disabled={carregando || salvando}
                  className="rounded bg-musgo px-4 py-2 text-sm font-medium text-pergamino transition-colors hover:bg-musgo-claro hover:text-background disabled:cursor-wait disabled:opacity-60"
                >
                  {salvando ? "Criando..." : "Criar ficha"}
                </button>
                <button
                  type="button"
                  onClick={aoCancelar}
                  disabled={carregando || salvando}
                  className="rounded border border-borda px-3 py-2 text-xs text-muted transition-colors hover:border-musgo hover:text-musgo disabled:opacity-60"
                >
                  Cancelar
                </button>
              </div>

              {erro && (
                <p className="mt-2 text-xs rounded border border-sangue/30 bg-sangue/10 px-2 py-1 text-sangue">
                  {erro}
                </p>
              )}
            </div>
          )}
        </form>

        {/* Modal de edição */}
        {editandoFicha && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-md rounded-lg border border-borda bg-superficie p-6 shadow-xl shadow-black/30">
              <h3 className="font-display text-2xl font-semibold text-pergaminho mb-4">
                Editar: {editNome || editandoFicha.nome}
              </h3>

              <div className="space-y-4">
                <label className="block text-sm">
                  <span className="text-muted">Nome do personagem *</span>
                  <input
                    value={editNome}
                    onChange={(e) => setEditNome(e.target.value)}
                    required
                    maxLength={40}
                    className="mt-1 w-full rounded border border-borda bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted/50 focus:border-musgo focus:outline-none"
                  />
                </label>

                <label className="block text-sm">
                  <span className="text-muted">Classe</span>
                  <select
                    value={editClasse ?? ""}
                    onChange={(e) =>
                      setEditClasse(
                        e.target.value === "bruxarias"
                          ? "bruxarias"
                          : e.target.value === "ciganas"
                          ? "ciganas"
                          : null,
                      )
                    }
                    disabled={salvando}
                    className="mt-1 w-full rounded border border-borda bg-background px-3 py-2 text-sm text-foreground focus:border-musgo focus:outline-none"
                  >
                    <option value="">Nenhuma</option>
                    <option value="bruxarias" className="text-musgo-claro">
                      Bruxarias
                    </option>
                    <option value="ciganas" className="text-musgo-claro">
                      Ciganas
                    </option>
                  </select>
                </label>

                <div className="border-t border-borda pt-4">
                  <h4 className="font-medium text-sm text-musgo-claro mb-3">Atributos (0-5)</h4>
                  <div className="grid grid-cols-2 gap-3">
                    {([
                      { key: "corpo", label: "Corpo" },
                      { key: "instinto", label: "Instinto" },
                      { key: "saber", label: "Saber" },
                      { key: "vontade", label: "Vontade" },
                    ] as const).map(({ key, label }) => (
                      <div key={key} className="flex items-center justify-between gap-2">
                        <span className="text-sm text-muted w-24">{label}</span>
                        <div className="flex items-center gap-2 flex-1">
                          <button
                            type="button"
                            onClick={() => aoMudarAtributo(key, -1)}
                            disabled={salvando || editAtributos[key] <= 0}
                            className="rounded border border-borda w-8 h-8 text-sm font-medium text-musgo-claro transition-colors hover:bg-musgo/10 disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            −
                          </button>
                          <span className="w-8 text-center text-lg font-semibold text-pergaminho">
                            {editAtributos[key]}
                          </span>
                          <button
                            type="button"
                            onClick={() => aoMudarAtributo(key, 1)}
                            disabled={salvando || editAtributos[key] >= 5}
                            className="rounded border border-borda w-8 h-8 text-sm font-medium text-musgo-claro transition-colors hover:bg-musgo/10 disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            +
                          </button>
                          <div className="text-xs text-muted flex-1">
                            {key === "corpo" && `Vit: ${8 * editAtributos.corpo}`}
                            {key === "instinto" && `—`}
                            {key === "saber" && `Seiva: ${3 + editAtributos.saber + editAtributos.vontade}`}
                            {key === "vontade" && `San: ${8 * editAtributos.vontade}`}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={aoSalvarEdicao}
                    disabled={salvando}
                    className="rounded bg-musgo px-4 py-2 text-sm font-medium text-pergamino transition-colors hover:bg-musgo-claro hover:text-background disabled:cursor-wait disabled:opacity-60 flex-1"
                  >
                    {salvando ? "Salvando..." : "Salvar alterações"}
                  </button>
                  <button
                    type="button"
                    onClick={aoFecharEdicao}
                    disabled={salvando}
                    className="rounded border border-borda px-3 py-2 text-xs text-muted transition-colors hover:border-musgo hover:text-musgo disabled:opacity-60"
                  >
                    Cancelar
                  </button>
                </div>

                {erro && (
                  <p className="mt-2 text-xs rounded border border-sangue/30 bg-sangue/10 px-2 py-1 text-sangue">
                    {erro}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}