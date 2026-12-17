"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

import { useAuth } from "@/lib/auth/react";
import { normalizarUsername, validarSenha, validarUsername } from "@/lib/auth/usuario";
import { RunicRain } from "@/components/ui/runic-rain";

export default function LoginPage() {
  const router = useRouter();
  const { entrar, cadastrar, sessao, carregando } = useAuth();

  // Usuário já logado (sessão definitivamente resolvida) não vê o login: volta
  // para /fichas — elimina a corrida de redirecionamento após login (A2).
  useEffect(() => {
    if (!carregando && sessao) {
      router.replace("/fichas");
    }
  }, [carregando, sessao, router]);

  const [modo, setModo] = useState<"entrar" | "cadastrar">("entrar");
  const [username, setUsername] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function aoEnviar(evento: FormEvent) {
    evento.preventDefault();
    setErro(null);

    const usuario = normalizarUsername(username);
    const erroUsuario = validarUsername(usuario);
    if (erroUsuario) return setErro(erroUsuario);

    const erroSenha = validarSenha(senha);
    if (erroSenha) return setErro(erroSenha);

    setEnviando(true);
    try {
      if (modo === "entrar") {
        await entrar(usuario, senha);
      } else {
        await cadastrar(usuario, senha);
      }
      // Login bem-sucedido: redireciona para /fichas com replace para não pôr request no histórico
      router.replace("/fichas");
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Algo deu errado. Tente de novo.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main className="flex min-h-screen flex-1 flex-col items-center justify-center px-4">
      {/* Chuva rúnica decorativa — fixed, pointer-events-none, atrás do conteúdo */}
      <RunicRain />
      <div className="w-full max-w-sm">
        <header className="mb-8 text-center">
          <p className="font-display text-lg italic text-secondary-foreground">
            o que cresce na penumbra
          </p>
          <h1 className="font-display mt-1 text-5xl font-semibold tracking-wide text-foreground">
            Eclipse RPG
          </h1>
          <p className="mt-3 text-sm text-muted">
            Entre com seu nome de usuário — e-mail nunca é pedido.
          </p>
        </header>

        <form
          onSubmit={aoEnviar}
          className="glass-panel rounded-xl p-6"
        >
          {/* Alternância entrar / cadastrar */}
          <div className="mb-6 grid grid-cols-2 gap-1 rounded-md border border-borda p-1">
            {(["entrar", "cadastrar"] as const).map((opcao) => (
              <button
                key={opcao}
                type="button"
                onClick={() => {
                  setModo(opcao);
                  setErro(null);
                }}
                className={`rounded px-3 py-2 text-sm transition-colors ${
                  modo === opcao
                    ? "bg-primary text-primary-foreground"
                    : "text-muted hover:text-foreground"
                }`}
              >
                {opcao === "entrar" ? "Entrar" : "Criar conta"}
              </button>
            ))}
          </div>

          <label className="block text-sm">
            <span className="text-muted">Nome de usuário</span>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              autoFocus
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              placeholder="corvo_da_nevoa"
              className="mt-1 w-full rounded border border-borda bg-background px-3 py-2 text-foreground placeholder:text-muted/50 focus:border-primary focus:outline-none"
            />
          </label>

          <label className="mt-4 block text-sm">
            <span className="text-muted">Senha</span>
            <input
              type="password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              required
              minLength={6}
              autoComplete={
                modo === "entrar" ? "current-password" : "new-password"
              }
              placeholder="••••••"
              className="mt-1 w-full rounded border border-borda bg-background px-3 py-2 text-foreground placeholder:text-muted/50 focus:border-primary focus:outline-none"
            />
          </label>

          {erro && (
            <p
              role="alert"
              className="mt-4 rounded border border-sangue/40 bg-sangue/10 px-3 py-2 text-sm text-sangue"
            >
              {erro}
            </p>
          )}

          <button
            type="submit"
            disabled={enviando}
            className="mt-6 w-full rounded bg-primary px-3 py-2.5 font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-wait disabled:opacity-60"
          >
            {enviando
              ? "Consultando os espíritos…"
              : modo === "entrar"
                ? "Entrar"
                : "Criar conta"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-muted/70">
          Sua conta vive apenas com nome de usuário e senha — nenhum e-mail real
          é necessário ou enviado.
        </p>
      </div>
    </main>
  );
}
