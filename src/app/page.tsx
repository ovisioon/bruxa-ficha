"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { useAuth } from "@/lib/auth/react";

/**
 * Home da aplicação.
 *
 * - Se o usuário já estiver logado → redireciona para /fichas.
 * - Se não estiver → redireciona para /login.
 *
 * Mantém-se leve: só existe para entregar a navegação correta.
 */
export default function Home() {
  const { sessao, carregando } = useAuth();
  const router = useRouter();
  const [pronto, setPronto] = useState(false);

  useEffect(() => {
    if (carregando) return;
    if (!pronto) {
      setPronto(true);
      if (sessao) {
        router.replace("/fichas");
      } else {
        router.replace("/login");
      }
    }
  }, [carregando, sessao, pronto, router]);

  return (
    <main className="flex min-h-screen flex-1 flex-col items-center justify-center px-4 text-center">
      <h1 className="font-display text-5xl font-semibold tracking-wide text-pergaminho">
        Ficha Bruxaria
      </h1>
      <p className="mt-2 text-sm text-muted">
        Next.js 16 + Supabase · carregando acesso…
      </p>
    </main>
  );
}
