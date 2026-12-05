"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth/react";

export default function FichasPage() {
  const { sessao, sair } = useAuth();

  return (
    <main className="flex min-h-screen flex-1 flex-col items-center justify-center px-4 text-center">
      <h1 className="font-display text-5xl font-semibold tracking-wide text-pergaminho">
        Ficha de Personagem
      </h1>
      <p className="mt-2 text-sm text-muted">
        Conectado como <span className="font-medium text-musgo-claro">@{sessao?.username}</span>
      </p>
      <div className="mt-8">
        <button
          onClick={() => void sair()}
          className="rounded border border-borda px-4 py-2 text-muted transition-colors hover:border-sangue hover:text-sangue"
        >
          Sair
        </button>
        <Link
          href="/login"
          className="ml-4 rounded border border-borda px-4 py-2 text-muted transition-colors hover:border-musgo hover:text-musgo"
        >
          Voltar ao login
        </Link>
      </div>
    </main>
  );
}