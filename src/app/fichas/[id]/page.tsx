import { Suspense } from "react";
import FichaClient from "./ficha-client";

/** Página da ficha individual — wrapper com Suspense para evitar erro de prerender. */
export default function FichaPage() {
  return (
    <Suspense fallback={
      <main className="flex min-h-screen flex-1 flex-col items-center justify-center px-4">
        <div className="w-full max-w-4xl">
          <div className="flex items-center gap-4 text-muted">
            <div className="w-8 h-8 border-4 border-musgo border-t-transparent rounded-full animate-spin" />
            <span>Carregando ficha…</span>
          </div>
        </div>
      </main>
    }>
      <FichaClient />
    </Suspense>
  );
}