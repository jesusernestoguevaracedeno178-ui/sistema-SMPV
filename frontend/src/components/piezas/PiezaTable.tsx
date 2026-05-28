"use client";

import { useState } from "react";
import {
  Pencil,
  Trash2,
  Plus,
  Minus,
  Package,
} from "lucide-react";
import { useIsMobile } from "@/hooks/use-is-mobile";
import type { Pieza } from "@/lib/piezas/types";

export interface PiezaTableProps {
  piezas: Pieza[];
  loading: boolean;
  canManage: boolean;
  onEdit: (pieza: Pieza) => void;
  onDelete: (pieza: Pieza) => void;
  onStockAdjust: (pieza: Pieza, delta: number) => void | Promise<void>;
  actionLoading: number | null;
  page: number;
  totalPages: number;
  totalCount: number;
  onPageChange: (page: number) => void;
}

function SkeletonRow() {
  return (
    <tr className="border-b border-border-subtle">
      <td className="px-3 py-3">
        <div className="skeleton h-4 w-24 rounded" />
      </td>
      <td className="px-3 py-3">
        <div className="skeleton h-4 w-48 rounded" />
      </td>
      <td className="px-3 py-3">
        <div className="skeleton h-4 w-12 rounded" />
      </td>
      <td className="px-3 py-3">
        <div className="skeleton h-4 w-32 rounded" />
      </td>
      <td className="px-3 py-3">
        <div className="skeleton h-4 w-16 rounded" />
      </td>
    </tr>
  );
}

function SkeletonPiezaCard() {
  return (
    <div className="glass-card p-4">
      <div className="flex items-center gap-3 mb-3">
        <div className="skeleton h-4 w-24" />
        <div className="skeleton h-3 w-32" />
      </div>
      <div className="grid grid-cols-2 gap-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="skeleton h-3 w-full rounded" />
        ))}
      </div>
    </div>
  );
}

function PiezaCard({
  pieza,
  canManage,
  onEdit,
  onDelete,
  onStockAdjust,
  actionLoading,
}: {
  pieza: Pieza;
  canManage: boolean;
  onEdit: (pieza: Pieza) => void;
  onDelete: (pieza: Pieza) => void;
  onStockAdjust: (pieza: Pieza, delta: number) => void | Promise<void>;
  actionLoading: number | null;
}) {
  return (
    <div className="glass-card p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-bg-elevated">
            <Package className="w-4 h-4 text-text-dim" />
          </div>
          <div>
            <p className="text-sm font-semibold text-text-primary">
              {pieza.codigo}
            </p>
            <p className="text-xs text-text-muted">
              {pieza.descripcion}
            </p>
          </div>
        </div>
        {canManage && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onEdit(pieza)}
              className="p-1.5 rounded-lg hover:bg-bg-hover text-text-muted hover:text-amber-400 transition-all"
              aria-label={`Editar ${pieza.codigo}`}
            >
              <Pencil className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(pieza)}
              disabled={actionLoading === pieza.id}
              className="p-1.5 rounded-lg hover:bg-bg-hover text-text-muted hover:text-rose-400 transition-all disabled:opacity-30"
              aria-label={`Eliminar ${pieza.codigo}`}
            >
              {actionLoading === pieza.id ? (
                <span className="w-4 h-4 text-text-muted text-xs">...</span>
              ) : (
                <Trash2 className="w-4 h-4" />
              )}
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
        <div>
          <span className="text-text-dim">Stock: </span>
          <span
            data-testid="stock-value"
            className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
              pieza.cantidadDisponible <= 0
                ? "bg-red-500/10 text-red-400"
                : pieza.cantidadDisponible < 5
                  ? "bg-amber-500/10 text-amber-400"
                  : "bg-emerald-500/10 text-emerald-400"
            }`}
          >
            {pieza.cantidadDisponible}
          </span>
        </div>
        <div>
          <span className="text-text-dim">Económico: </span>
          <span className="text-text-primary">
            {pieza.economicoNombre}
          </span>
        </div>
      </div>

      {/* Stock adjust */}
      {canManage && (
        <div className="flex items-center gap-2 pt-1 border-t border-border-subtle">
          <button
            type="button"
            onClick={() => onStockAdjust(pieza, 1)}
            disabled={actionLoading === pieza.id}
            className="p-1 rounded-md hover:bg-bg-hover text-text-muted hover:text-emerald-400 transition-all disabled:opacity-30"
            aria-label={`Aumentar stock de ${pieza.codigo}`}
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onStockAdjust(pieza, -1)}
            disabled={actionLoading === pieza.id || pieza.cantidadDisponible <= 0}
            className="p-1 rounded-md hover:bg-bg-hover text-text-muted hover:text-rose-400 transition-all disabled:opacity-30"
            aria-label={`Reducir stock de ${pieza.codigo}`}
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

export function PiezaTable({
  piezas,
  loading,
  canManage,
  onEdit,
  onDelete,
  onStockAdjust,
  actionLoading,
  page,
  totalPages,
  totalCount,
  onPageChange,
}: PiezaTableProps) {
  const isMobile = useIsMobile();
  const [adjustingId, setAdjustingId] = useState<number | null>(null);
  const [adjustValue, setAdjustValue] = useState("1");

  if (loading) {
    return (
      <section className="mb-8">
        {isMobile ? (
          <div
            className="grid grid-cols-1 gap-3"
            data-testid="pieza-table-mobile"
          >
            {Array.from({ length: 3 }).map((_, i) => (
              <SkeletonPiezaCard key={i} />
            ))}
          </div>
        ) : (
          <div
            data-testid="loading-skeleton"
            className="overflow-x-auto rounded-xl border border-border-subtle"
          >
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border-subtle bg-bg-elevated">
                  <th className="px-3 py-3 text-left text-xs font-medium text-text-muted uppercase tracking-wider">
                    Código
                  </th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-text-muted uppercase tracking-wider">
                    Descripción
                  </th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-text-muted uppercase tracking-wider">
                    Stock
                  </th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-text-muted uppercase tracking-wider">
                    Económico
                  </th>
                  {canManage && (
                    <th className="px-3 py-3 text-left text-xs font-medium text-text-muted uppercase tracking-wider">
                      Acciones
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: 5 }).map((_, i) => (
                  <SkeletonRow key={i} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    );
  }

  if (piezas.length === 0) {
    return (
      <div className="glass-card p-12 flex flex-col items-center justify-center text-center">
        <Package className="w-12 h-12 text-text-dim mb-4" />
        <p className="text-lg font-medium text-text-muted">
          No hay piezas registradas
        </p>
        <p className="text-sm text-text-dim mt-1">
          Las piezas aparecerán aquí una vez registradas en el sistema.
        </p>
      </div>
    );
  }

  return (
    <section className="mb-8">
      {/* Desktop Table */}
      {!isMobile && (
        <div className="overflow-x-auto rounded-xl border border-border-subtle">
          <table className="w-full text-sm" data-testid="pieza-table">
            <thead>
              <tr className="border-b border-border-subtle bg-bg-elevated">
                <th className="px-3 py-3 text-left text-xs font-medium text-text-muted uppercase tracking-wider">
                  Código
                </th>
                <th className="px-3 py-3 text-left text-xs font-medium text-text-muted uppercase tracking-wider">
                  Descripción
                </th>
                <th className="px-3 py-3 text-left text-xs font-medium text-text-muted uppercase tracking-wider">
                  Stock
                </th>
                <th className="px-3 py-3 text-left text-xs font-medium text-text-muted uppercase tracking-wider">
                  Económico
                </th>
                {canManage && (
                  <th className="px-3 py-3 text-left text-xs font-medium text-text-muted uppercase tracking-wider">
                    Acciones
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {piezas.map((pieza) => (
                <tr
                  key={pieza.id}
                  className="border-b border-border-subtle hover:bg-bg-elevated transition-colors"
                >
                <td className="px-3 py-3 font-medium text-text-primary">
                  {pieza.codigo}
                </td>
                <td className="px-3 py-3 text-text-primary/70">
                  {pieza.descripcion}
                </td>
                <td className="px-3 py-3">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        pieza.cantidadDisponible <= 0
                          ? "bg-red-500/10 text-red-400"
                          : pieza.cantidadDisponible < 5
                            ? "bg-amber-500/10 text-amber-400"
                            : "bg-emerald-500/10 text-emerald-400"
                      }`}
                    >
                      {pieza.cantidadDisponible}
                    </span>

                    {canManage && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onStockAdjust(pieza, 1)}
                          disabled={actionLoading === pieza.id}
                          className="p-1 rounded-md hover:bg-bg-hover text-text-muted hover:text-emerald-400 transition-all disabled:opacity-30"
                          aria-label={`Aumentar stock de ${pieza.codigo}`}
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onStockAdjust(pieza, -1)}
                          disabled={
                            actionLoading === pieza.id ||
                            pieza.cantidadDisponible <= 0
                          }
                          className="p-1 rounded-md hover:bg-bg-hover text-text-muted hover:text-rose-400 transition-all disabled:opacity-30"
                          aria-label={`Reducir stock de ${pieza.codigo}`}
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>

                        {/* Bulk adjust */}
                        {adjustingId === pieza.id ? (
                          <div className="flex items-center gap-1 ml-2">
                            <input
                              type="number"
                              min="1"
                              value={adjustValue}
                              onChange={(e) => setAdjustValue(e.target.value)}
                              className="w-16 rounded-md bg-bg-hover border border-border text-text-primary px-2 py-1 text-xs
                                focus:ring-1 focus:ring-blue-400/60 focus:outline-none"
                              placeholder="+N"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const delta = parseInt(adjustValue, 10);
                                if (isNaN(delta) || delta <= 0) return;
                                onStockAdjust(pieza, delta);
                                setAdjustingId(null);
                                setAdjustValue("1");
                              }}
                              disabled={actionLoading === pieza.id}
                              className="text-xs text-accent-blue hover:text-blue-300 disabled:opacity-30"
                            >
                              OK
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setAdjustingId(null);
                                setAdjustValue("1");
                              }}
                              className="text-xs text-text-muted hover:text-text-primary/60"
                            >
                              X
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setAdjustingId(pieza.id);
                              setAdjustValue("1");
                            }}
                            className="ml-1 p-1 rounded-md hover:bg-bg-hover text-text-dim hover:text-accent-blue transition-all text-xs"
                            aria-label={`Ajustar stock de ${pieza.codigo}`}
                          >
                            +N
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </td>
                <td className="px-3 py-3 text-text-primary/70">
                  {pieza.economicoNombre}
                </td>
                {canManage && (
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onEdit(pieza)}
                        className="p-1.5 rounded-lg hover:bg-bg-hover text-text-muted hover:text-amber-400 transition-all"
                        aria-label={`Editar ${pieza.codigo}`}
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(pieza)}
                        disabled={actionLoading === pieza.id}
                        className="p-1.5 rounded-lg hover:bg-bg-hover text-text-muted hover:text-rose-400 transition-all disabled:opacity-30"
                        aria-label={`Eliminar ${pieza.codigo}`}
                      >
                        {actionLoading === pieza.id ? (
                          <span className="w-4 h-4 text-text-muted text-xs">
                            ...
                          </span>
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      )}

      {/* Mobile Card Grid */}
      {isMobile && (
        <div
          className="grid grid-cols-1 gap-3"
          data-testid="pieza-table-mobile"
        >
          {piezas.map((pieza) => (
            <PiezaCard
              key={pieza.id}
              pieza={pieza}
              canManage={canManage}
              onEdit={onEdit}
              onDelete={onDelete}
              onStockAdjust={onStockAdjust}
              actionLoading={actionLoading}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-4 px-1">
          <p className="text-sm text-text-muted">
            Página {page} de {totalPages} ({totalCount} piezas)
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onPageChange(Math.max(1, page - 1))}
              disabled={page <= 1}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-text-primary/60
                bg-bg-elevated rounded-lg hover:bg-bg-hover hover:text-text-primary
                disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-bg-elevated disabled:hover:text-text-primary/60
                transition-all"
              aria-label="Anterior"
            >
              Anterior
            </button>
            <button
              type="button"
              onClick={() => onPageChange(Math.min(totalPages, page + 1))}
              disabled={page >= totalPages}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-text-primary/60
                bg-bg-elevated rounded-lg hover:bg-bg-hover hover:text-text-primary
                disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-bg-elevated disabled:hover:text-text-primary/60
                transition-all"
              aria-label="Siguiente"
            >
              Siguiente
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
