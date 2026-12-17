"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth/react";
import { useFichas } from "@/lib/fichas/react";
import { ROTULO_CLASSE, CLASSES, type Classe } from "@/domain/ficha";
import { isUrlRetratoValida, iniciaisRetrato } from "@/domain/retrato";
import { RunicRain } from "@/components/ui/runic-rain";

/**
 * Página principal de fichas.
 *
 * - Lista as fichas do usuário logado.
 * - Formulário para criar nova ficha (nome obrigatório, classe opcional).
 * - Formulário oculto até o usuário clicar "Criar nova ficha".
 * - Clicar numa ficha navega para /fichas/[id].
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
  } = useFichas();
  const router = useRouter();

  const [nome, setNome] = useState<string>("");
  const [classe, setClasse] = useState<Classe | null>(null);
  const [modoCriar, setModoCriar] = useState(false);

  // Redireciona só quando a sessão for definitivamente vazia (logado=false)
  useEffect(() => {
    if (!carregando && !sessao) {
      router.replace("/login");
    }
  }, [sessao, carregando, router]);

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
        // Sucesso: limpa e fecha. Falha: o formulário permanece aberto com os
        // valores digitados e o erro aparece no alerta acima (A7).
        setNome("");
        setClasse(null);
        limparErro();
        setModoCriar(false);
      }
    } else {
      limparErro();
    }
  };

  const aoCancelar = () => setModoCriar(false);

  const aoLogar = () => {
    sair();
    router.replace("/login");
  };

  // Agrupa classes por grupo mágico para o select
  const classesBruxarias = CLASSES.filter((c) => c.startsWith("bruxaria-"));
  const classesCiganas = CLASSES.filter((c) => c.startsWith("cigana-"));

  return (
    <main className="flex min-h-screen flex-1 flex-col items-center justify-center px-4">
      {/* Chuva rúnica decorativa — fixed, pointer-events-none, atrás do conteúdo */}
      <RunicRain />
      <h1 className="font-display text-5xl font-semibold tracking-wide text-foreground">
        Eclipse RPG
      </h1>
      <p className="mt-2 text-sm text-muted">Minhas Fichas</p>

      <div className="w-full max-w-sm space-y-8">
        {/* Alerta de erro do provider — dispensável (A7). Visível fora do form:
            cobre falhas de listagem/remoção/criação. */}
        {erro && (
          <div
            role="alert"
            className="flex items-start justify-between gap-3 rounded border border-sangue/40 bg-sangue/10 px-3 py-2 text-sm text-sangue"
          >
            <p className="min-w-0">{erro}</p>
            <button
              type="button"
              onClick={limparErro}
              aria-label="Dispensar mensagem de erro"
              className="flex-shrink-0 rounded border border-sangue/40 px-2 py-1 text-xs text-sangue transition-colors hover:bg-sangue/20"
            >
              Fechar
            </button>
          </div>
        )}

        {/* Header — glass panel */}
        <div className="glass-panel rounded-xl p-4 border-b border-borda">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted">
              Conectado como <span className="font-medium text-secondary-foreground">@{sessao?.username}</span>
            </span>
            <button
              onClick={aoLogar}
              className="rounded border border-borda px-3 py-1.5 text-xs text-muted transition-colors hover:border-secondary hover:text-secondary-foreground"
            >
              Sair
            </button>
          </div>
        </div>

        {/* Lista de fichas */}
        <div className="glass-panel rounded-xl p-4 space-y-4">
          <h2 className="text-lg font-semibold text-foreground">Fichas criadas</h2>
          {carregando ? (
            <p className="text-sm text-muted">Carregando fichas…</p>
          ) : fichas.length > 0 ? (
            <ul className="space-y-3">
              {fichas.map((f) => (
                <li
                  key={f.id}
                  className="flex items-center gap-3 rounded border border-borda bg-background p-3 shadow-sm shadow-black/10 transition-colors hover:border-secondary/50"
                >
                  {/* Card inteiro é um Link real: teclado (Enter), botão do meio
                      e "abrir em nova aba" funcionam nativamente (A7). */}
                  <Link
                    href={`/fichas/${f.id}`}
                    className="flex flex-1 items-center gap-3 min-w-0 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    aria-label={`Abrir ficha de ${f.nome}`}
                  >
                    {/* Miniatura do retrato — object-cover, com fallback de iniciais */}
                    <div className="relative h-14 w-14 sm:h-16 sm:w-16 flex-shrink-0 overflow-hidden rounded-lg border border-borda bg-secondary/10">
                      <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center font-display text-lg text-muted select-none">
                        {iniciaisRetrato(f.nome)}
                      </span>
                      {isUrlRetratoValida(f.retrato?.url) && (
                        <img
                          src={f.retrato!.url}
                          alt={f.retrato?.alt ?? `Retrato de ${f.nome}`}
                          loading="lazy"
                          className="absolute inset-0 h-full w-full object-cover"
                          onError={(e) => {
                            // URL quebrou: esconde a imagem e revela o fallback de iniciais
                            e.currentTarget.style.display = "none";
                          }}
                        />
                      )}
                    </div>
                    <div className="flex flex-col gap-1 min-w-0">
                      <span className="font-semibold text-secondary-foreground truncate">{f.nome}</span>
                      <span className="text-xs text-muted">
                        {(f.classe ? ROTULO_CLASSE[f.classe] : "Sem classe")} · 
                        Vitalidade: {f.statusAtuais?.vitalidade ?? 0} · 
                        Seiva: {f.statusAtuais?.seiva ?? 0} · 
                        Sanidade: {f.statusAtuais?.sanidade ?? 0}
                      </span>
                    </div>
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm(`Excluir a ficha "${f.nome}"?`)) {
                        remover(f.id);
                      }
                    }}
                    disabled={salvando}
                    aria-label={`Excluir a ficha "${f.nome}"`}
                    className="rounded border border-borda px-2 py-1 text-xs text-sangue transition-colors hover:border-sangue hover:text-sangue disabled:opacity-60 flex-shrink-0"
                  >
                    Excluir
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">Nenhuma ficha. Crie a sua abaixo.</p>
          )}
        </div>

        {/* Formulário de criação — glass panel */}
        <form onSubmit={aoCriar} className="glass-panel rounded-xl p-4">
          <button
            type="button"
            onClick={() => setModoCriar((aberto) => !aberto)}
            className={`mb-4 w-full text-left text-sm text-secondary-foreground hover:underline ${modoCriar ? "hidden" : ""}`}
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
                  className="mt-1 w-full rounded border border-borda bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted/50 focus:border-primary focus:outline-none"
                />
              </label>

              <label className="block text-sm">
                <span className="text-muted">Tradição Mágica</span>
                <select
                  value={classe ?? ""}
                  onChange={(e) => setClasse((e.target.value || null) as Classe | null)}
                  disabled={carregando || salvando}
                  className="mt-1 w-full rounded border border-borda bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
                >
                  <option value="">Nenhuma</option>
                  <optgroup label="Bruxarias">
                    {classesBruxarias.map((c) => (
                      <option key={c} value={c} className="text-secondary-foreground">
                        {ROTULO_CLASSE[c]}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Ciganas">
                    {classesCiganas.map((c) => (
                      <option key={c} value={c} className="text-secondary-foreground">
                        {ROTULO_CLASSE[c]}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </label>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="submit"
                  disabled={carregando || salvando}
                  className="rounded bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-wait disabled:opacity-60"
                >
                  {salvando ? "Criando..." : "Criar ficha"}
                </button>
                <button
                  type="button"
                  onClick={aoCancelar}
                  disabled={carregando || salvando}
                  className="rounded border border-borda px-3 py-2 text-xs text-muted transition-colors hover:border-secondary hover:text-secondary-foreground disabled:opacity-60"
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
      </div>
    </main>
  );
}