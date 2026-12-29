"use client";

import {
  CATEGORIAS_DO_CATALOGO,
  CATALOGO_SISTEMA,
  PENALIDADE_SOBRECARGA,
  ROTULO_CATEGORIA,
  bonusDefesaAtivo,
  estadoCarga,
  itensPorCategoria,
  rotuloCarga,
  type ItemCatalogo,
} from "@/domain/equipamentos";
import type { Ficha } from "@/domain/ficha";

type AbaEquipamentosProps = {
  ficha: Ficha;
  aoMudarSaldo: (novoSaldo: number) => void;
  aoMudarQuantidade: (itemId: string, delta: number) => void;
  aoAlternarEquipado: (itemId: string) => void;
  aoRemoverItem: (itemId: string) => void;
  aoComprarDoCatalogo: (item: ItemCatalogo) => void;
  aoAdicionarPersonalizado: () => void;
};

export default function AbaEquipamentos({
  ficha,
  aoMudarSaldo,
  aoMudarQuantidade,
  aoAlternarEquipado,
  aoRemoverItem,
  aoComprarDoCatalogo,
  aoAdicionarPersonalizado,
}: AbaEquipamentosProps) {
  const carga = estadoCarga(ficha.equipamentos);
  const defesaBonus = bonusDefesaAtivo(ficha.equipamentos);

  return (
    <div className="space-y-6">
      {/* Saldo & Carga */}
      <section className="rounded border border-borda bg-superficie/50 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h3 className="font-display text-lg font-semibold text-foreground">
              Saldo &amp; Carga
            </h3>
            <span className="text-xs text-muted">Defesa ativa: +{defesaBonus}</span>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <span className="text-muted">LT</span>
            <input
              type="number"
              min={0}
              value={ficha.lt}
              onChange={(e) => aoMudarSaldo(Math.max(0, Number(e.target.value) || 0))}
              className="w-24 rounded border border-borda bg-background px-2 py-1 text-sm text-foreground tabular-nums"
            />
          </label>
        </div>

        <div className="space-y-1">
          <div className="flex justify-between text-xs text-muted">
            <span>{rotuloCarga(carga)}</span>
            <span className="tabular-nums">
              {carga.slotsUsados} / {carga.capacidade} slots
            </span>
          </div>
          {carga.sobrecarregado && (
            <p className="text-xs text-sangue">
              Sobrecarga ativa: {PENALIDADE_SOBRECARGA}
            </p>
          )}
        </div>
      </section>

      {/* Inventário */}
      <section className="space-y-3">
        <h3 className="font-display text-lg font-semibold text-foreground">
          Inventário
        </h3>
        {ficha.equipamentos.length === 0 ? (
          <p className="text-sm text-muted">Nenhum item no inventário.</p>
        ) : (
          <ul className="space-y-2">
            {ficha.equipamentos.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded border border-borda bg-background p-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-foreground">{item.nome}</span>
                    <span className="text-xs rounded bg-borda px-2 py-0.5 text-muted">
                      {ROTULO_CATEGORIA[item.categoria]}
                    </span>
                    <span className="text-xs text-muted">
                      x{item.quantidade} · {item.slots} slot(s)
                    </span>
                  </div>
                  {item.descricao && (
                    <p className="text-xs text-muted mt-0.5">{item.descricao}</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-1 text-xs text-muted">
                    <input
                      type="checkbox"
                      checked={item.equipado}
                      onChange={() => aoAlternarEquipado(item.id)}
                    />
                    Equipado
                  </label>
                  <button
                    type="button"
                    onClick={() => aoMudarQuantidade(item.id, -1)}
                    disabled={item.quantidade <= 1}
                    className="rounded border border-borda w-7 h-7 text-sm disabled:opacity-30"
                  >
                    −
                  </button>
                  <span className="w-6 text-center text-sm tabular-nums">
                    {item.quantidade}
                  </span>
                  <button
                    type="button"
                    onClick={() => aoMudarQuantidade(item.id, 1)}
                    className="rounded border border-borda w-7 h-7 text-sm"
                  >
                    +
                  </button>
                  <button
                    type="button"
                    onClick={() => aoRemoverItem(item.id)}
                    className="rounded border border-sangue/40 px-2 py-1 text-xs text-sangue hover:bg-sangue/10"
                  >
                    Remover
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Catálogo rápido */}
      <details className="rounded border border-borda bg-superficie/50 p-3">
        <summary className="cursor-pointer font-medium text-foreground">
          Catálogo de equipamentos ({CATALOGO_SISTEMA.length})
        </summary>
        <div className="mt-3 space-y-3">
          {CATEGORIAS_DO_CATALOGO.map((cat) => (
            <div key={cat} className="space-y-1.5">
              <h4 className="text-xs font-semibold uppercase text-muted">
                {ROTULO_CATEGORIA[cat]}
              </h4>
              <ul className="space-y-1">
                {itensPorCategoria(cat).map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded border border-borda bg-background px-3 py-2 text-sm"
                  >
                    <span>
                      {item.nome}
                      <span className="text-xs text-muted ml-1">
                        ({item.custoLT} LT · {item.slots} slot)
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => aoComprarDoCatalogo(item)}
                      className="rounded border border-primary px-2.5 py-1 text-xs text-primary hover:bg-primary/10"
                    >
                      Comprar
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </details>

      <button
        type="button"
        onClick={aoAdicionarPersonalizado}
        className="w-full rounded border border-borda px-3 py-2 text-sm text-secondary-foreground hover:bg-secondary/10"
      >
        + Adicionar item personalizado
      </button>
    </div>
  );
}
