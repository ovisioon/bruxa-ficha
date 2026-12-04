"use client";

import Link from "next/link";

import { useAuth } from "@/lib/auth/react";

/**
 * Placeholder da etapa 2 — prova que o circuito de autenticação funciona.
 * A home real (landing + lista de fichas) entra nas próximas etapas.
 */
export default function Home() {
  const { sessao, carregando, sair } = useAuth();

  return (
    <main className="flex min-h-screen flex-1 flex-col items-center justify-center px-4 text-center">
      <h1 className="font-display text-5xl font-semibold tracking-wide text-pergaminho">
        Ficha Bruxaria
      </h1>
      <p className="mt-2 text-sm text-muted">
        Next.js 16 + Supabase · base e acesso prontos
      </p>

      <div className="mt-8 text-sm">
        {carregando ? (
          <p className="text-muted">Acendendo as velas…</p>
        ) : sessao ? (
          <>
            <p>
              Bem-vindo,{" "}
              <span className="font-medium text-musgo-claro">
                @{sessao.username}
              </span>
            </p>
            <button
              onClick={() => void sair()}
              className="mt-4 rounded border border-borda px-4 py-2 text-muted transition-colors hover:border-sangue hover:text-sangue"
            >
              Sair
            </button>
          </>
        ) : (
          <Link
            href="/login"
            className="inline-block rounded bg-musgo px-4 py-2 font-medium text-pergaminho transition-colors hover:bg-musgo-claro hover:text-background"
          >
            Entrar / Criar conta
          </Link>
        )}
      </div>
    </main>
  );
}
