"use client";

import { useState, useEffect, useCallback } from "react";
import {
  AlertTriangle,
  RefreshCw,
  Search,
  Pencil,
  Trash2,
  Package,
  Plus,
  Minus,
} from "lucide-react";
import { Shell } from "@/components/dashboard/shell";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useAuth } from "@/lib/auth/context";
import { fetchPiezas, deletePieza, updatePieza } from "@/lib/piezas/api";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { Pieza } from "@/lib/piezas/types";
import type { NavItem } from "@/components/dashboard/sidebar";

const navItems: NavItem[] = [
  { label: "Dashboard", icon: "LayoutDashboard", href: "/" },
  { label: "Vehículos", icon: "Truck", href: "/vehiculos" },
  { label: "Mantenimientos", icon: "Wrench", href: "/mantenimientos" },
  { label: "Reportes de averías", icon: "AlertTriangle", href: "/reportes-averias" },
  { label: "Alertas preventivas", icon: "Bell", href: "/alertas" },
  { label: "Solicitudes de extracción", icon: "FileText", href: "/solicitudes" },
  { label: "Piezas y repuestos", icon: "Package", href: "/piezas" },
  { label: "Usuarios y roles", icon: "Users", href: "/usuarios" },
  { label: "Reportes", icon: "BarChart3", href: "/reportes" },
  { label: "Configuración", icon: "Settings", href: "/configuracion" },
];

const CAN_MANAGE_ROLES = ["economico", "director"];

function canManage(rol: string): boolean {
  return CAN_MANAGE_ROLES.includes(rol.toLowerCase());
}

function ErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div
      data-testid="error-banner"
      className="mb-6 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 backdrop-blur-sm flex items-center justify-between gap-4"
    >
      <div className="flex items-center gap-3">
        <AlertTriangle className="w-5 h-5 text-rose-400 flex-shrink-0" />
        <p className="text-sm text-rose-200">{message}</p>
      </div>
      <button
        onClick={onRetry}
        data-testid="retry-button"
        className="flex items-center gap-2 px-4 py-2 text-xs font-medium text-rose-200 bg-rose-500/15 rounded-lg hover:bg-rose-500/25 transition-colors"
      >
        <RefreshCw className="w-3.5 h-3.5" />
        Reintentar
      </button>
    </div>
  );
}

function SkeletonRow() {
  return (
    <tr className="border-b border-white/5">
      <td className="px-3 py-3"><div className="skeleton h-4 w-24 rounded" /></td>
      <td className="px-3 py-3"><div className="skeleton h-4 w-48 rounded" /></td>
      <td className="px-3 py-3"><div className="skeleton h-4 w-12 rounded" /></td>
      <td className="px-3 py-3"><div className="skeleton h-4 w-32 rounded" /></td>
      <td className="px-3 py-3"><div className="skeleton h-4 w-16 rounded" /></td>
    </tr>
  );
}

export default function PiezasPage() {
  const { tokens, user } = useAuth();
  const token = tokens?.access ?? null;
  const router = useRouter();

  const [piezas, setPiezas] = useState<Pieza[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [codigoFilter, setCodigoFilter] = useState("");
  const [stockMinFilter, setStockMinFilter] = useState("");
  const [page, setPage] = useState(1);

  // Stock adjust state
  const [adjustingId, setAdjustingId] = useState<number | null>(null);
  const [adjustValue, setAdjustValue] = useState("1");
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Pieza | null>(null);

  const userRol = user?.rol ?? "";

  const loadPiezas = useCallback(() => {
    if (!token) return;
    setLoading(true);
    setError(null);

    fetchPiezas({
      token,
      page,
      codigo: codigoFilter || undefined,
      stockMin: stockMinFilter ? Number(stockMinFilter) : undefined,
    })
      .then((data) => {
        setPiezas(data.piezas);
        setTotalCount(data.totalCount);
        setTotalPages(data.totalPages);
        setLoading(false);
      })
      .catch((err: Error) => {
        setError(err);
        setLoading(false);
      });
  }, [token, page, codigoFilter, stockMinFilter]);

  useEffect(() => {
    loadPiezas();
  }, [loadPiezas]);

  // Reset to page 1 when filters change
  useEffect(() => {
    setPage(1);
  }, [codigoFilter, stockMinFilter]);

  const showFeedback = (type: "success" | "error", message: string) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 3000);
  };

  const handleDelete = (pieza: Pieza) => {
    setDeleteTarget(pieza);
  };

  const handleAjustarStock = async (pieza: Pieza, delta: number) => {
    if (!token) return;

    const newCantidad = pieza.cantidadDisponible + delta;
    if (newCantidad < 0) {
      showFeedback("error", "El stock no puede ser negativo");
      return;
    }

    setActionLoading(pieza.id);
    try {
      await updatePieza(pieza.id, { cantidad_disponible: newCantidad }, token);
      showFeedback("success", `Stock de "${pieza.codigo}" actualizado: ${pieza.cantidadDisponible} → ${newCantidad}`);
      loadPiezas();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Error al ajustar stock";
      showFeedback("error", message);
    } finally {
      setActionLoading(null);
      setAdjustingId(null);
      setAdjustValue("1");
    }
  };

  const handleBulkAdjust = async (pieza: Pieza) => {
    const delta = parseInt(adjustValue, 10);
    if (isNaN(delta) || delta <= 0) {
      showFeedback("error", "Ingresá un valor válido mayor a 0");
      return;
    }
    await handleAjustarStock(pieza, delta);
  };

  return (
    <Shell
      navItems={navItems}
      activeItem="/piezas"
      userRol={user?.rol}
    >
      {error && (
        <ErrorBanner message={error.message} onRetry={loadPiezas} />
      )}

      {/* Feedback toast */}
      {feedback && (
        <div
          className={`mb-4 p-3 rounded-xl border backdrop-blur-sm flex items-center gap-3 transition-all ${
            feedback.type === "success"
              ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-200"
              : "bg-rose-500/10 border-rose-500/20 text-rose-200"
          }`}
        >
          <span className="text-sm">{feedback.message}</span>
        </div>
      )}

      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Piezas y Repuestos</h1>
        <p className="text-sm text-white/50 mt-1">
          Gestioná el inventario de piezas y repuestos del taller.
        </p>
      </div>

      {/* Actions + Filter controls */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center flex-1">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
          <input
            type="text"
            placeholder="Buscar por código..."
            value={codigoFilter}
            onChange={(e) => setCodigoFilter(e.target.value)}
            className="w-full rounded-xl bg-white/5 backdrop-blur-xl border border-white/10 text-white pl-10 pr-4 py-3 text-sm
              focus:ring-2 focus:ring-blue-400/60 focus:border-blue-500/30 focus:outline-none
              hover:border-white/20 transition-all duration-300 placeholder:text-white/30"
            aria-label="Filtrar por código"
          />
        </div>
        <input
          type="number"
          min="0"
          placeholder="Stock mínimo"
          value={stockMinFilter}
          onChange={(e) => setStockMinFilter(e.target.value)}
          className="w-full sm:w-40 rounded-xl bg-white/5 backdrop-blur-xl border border-white/10 text-white px-4 py-3 text-sm
            focus:ring-2 focus:ring-blue-400/60 focus:border-blue-500/30 focus:outline-none
            hover:border-white/20 transition-all duration-300 placeholder:text-white/30"
          aria-label="Filtrar por stock mínimo"
        />
      </div>

      {/* Registrar button */}
      {canManage(userRol) && (
        <Button
          variant="gradient"
          onClick={() => router.push("/piezas/nuevo")}
          className="whitespace-nowrap"
          data-testid="btn-registrar-pieza"
        >
          <Plus className="w-4 h-4" />
          Registrar Pieza
        </Button>
      )}
      </div>

      {/* Loading skeleton */}
      {loading && !error && (
        <div data-testid="loading-skeleton" className="overflow-x-auto rounded-xl border border-white/5">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/5 bg-white/[0.02]">
                <th className="px-3 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">Código</th>
                <th className="px-3 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">Descripción</th>
                <th className="px-3 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">Stock</th>
                <th className="px-3 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">Económico</th>
                {canManage(userRol) && (
                  <th className="px-3 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">Acciones</th>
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

      {/* Empty state */}
      {!loading && !error && piezas.length === 0 && (
        <div className="glass-card p-12 flex flex-col items-center justify-center text-center">
          <Package className="w-12 h-12 text-white/10 mb-4" />
          <p className="text-lg font-medium text-white/50">
            No hay piezas registradas
          </p>
          <p className="text-sm text-white/30 mt-1">
            Las piezas aparecerán aquí una vez registradas en el sistema.
          </p>
        </div>
      )}

      {/* Table */}
      {!loading && !error && piezas.length > 0 && (
        <section className="mb-8">
          <div className="overflow-x-auto rounded-xl border border-white/5">
            <table className="w-full text-sm" data-testid="pieza-table">
              <thead>
                <tr className="border-b border-white/5 bg-white/[0.02]">
                  <th className="px-3 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">Código</th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">Descripción</th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">Stock</th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">Económico</th>
                  {canManage(userRol) && (
                    <th className="px-3 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">Acciones</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {piezas.map((pieza) => (
                  <tr
                    key={pieza.id}
                    className="border-b border-white/5 hover:bg-white/[0.02] transition-colors"
                  >
                    <td className="px-3 py-3 font-medium text-white">
                      {pieza.codigo}
                    </td>
                    <td className="px-3 py-3 text-white/70">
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

                        {/* Inline stock adjust buttons */}
                        {canManage(userRol) && (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleAjustarStock(pieza, 1)}
                              disabled={actionLoading === pieza.id}
                              className="p-1 rounded-md hover:bg-white/10 text-white/40 hover:text-emerald-400 transition-all disabled:opacity-30"
                              aria-label={`Aumentar stock de ${pieza.codigo}`}
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleAjustarStock(pieza, -1)}
                              disabled={actionLoading === pieza.id || pieza.cantidadDisponible <= 0}
                              className="p-1 rounded-md hover:bg-white/10 text-white/40 hover:text-rose-400 transition-all disabled:opacity-30"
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
                                  className="w-16 rounded-md bg-white/10 border border-white/20 text-white px-2 py-1 text-xs
                                    focus:ring-1 focus:ring-blue-400/60 focus:outline-none"
                                  placeholder="+N"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleBulkAdjust(pieza)}
                                  disabled={actionLoading === pieza.id}
                                  className="text-xs text-blue-400 hover:text-blue-300 disabled:opacity-30"
                                >
                                  OK
                                </button>
                                <button
                                  type="button"
                                  onClick={() => { setAdjustingId(null); setAdjustValue("1"); }}
                                  className="text-xs text-white/40 hover:text-white/60"
                                >
                                  X
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => { setAdjustingId(pieza.id); setAdjustValue("1"); }}
                                className="ml-1 p-1 rounded-md hover:bg-white/10 text-white/30 hover:text-blue-400 transition-all text-xs"
                                aria-label={`Ajustar stock de ${pieza.codigo}`}
                              >
                                +N
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-white/70">
                      {pieza.economicoNombre}
                    </td>
                    {canManage(userRol) && (
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            className="p-1.5 rounded-lg hover:bg-white/10 text-white/40 hover:text-amber-400 transition-all"
                            aria-label={`Editar ${pieza.codigo}`}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(pieza)}
                            disabled={actionLoading === pieza.id}
                            className="p-1.5 rounded-lg hover:bg-white/10 text-white/40 hover:text-rose-400 transition-all disabled:opacity-30"
                            aria-label={`Eliminar ${pieza.codigo}`}
                          >
                            {actionLoading === pieza.id
                              ? <span className="w-4 h-4 text-white/40 text-xs">...</span>
                              : <Trash2 className="w-4 h-4" />
                            }
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-4 px-1">
              <p className="text-sm text-white/40">
                Página {page} de {totalPages} ({totalCount} piezas)
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-white/60
                    bg-white/5 rounded-lg hover:bg-white/10 hover:text-white
                    disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-white/5 disabled:hover:text-white/60
                    transition-all"
                  aria-label="Anterior"
                >
                  Anterior
                </button>
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-white/60
                    bg-white/5 rounded-lg hover:bg-white/10 hover:text-white
                    disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-white/5 disabled:hover:text-white/60
                    transition-all"
                  aria-label="Siguiente"
                >
                  Siguiente
                </button>
              </div>
            </div>
          )}
        </section>
      )}
      {/* Delete confirmation */}
      <ConfirmDialog
        open={deleteTarget !== null}
        title="Eliminar pieza"
        message={
          deleteTarget
            ? `¿Estás seguro de eliminar la pieza "${deleteTarget.codigo}"?`
            : ""
        }
        confirmLabel="Eliminar"
        cancelLabel="Cancelar"
        variant="danger"
        loading={actionLoading !== null}
        onConfirm={async () => {
          if (!deleteTarget || !token) return;
          const target = deleteTarget;
          setActionLoading(target.id);
          try {
            await deletePieza(target.id, token);
            setDeleteTarget(null);
            showFeedback("success", `Pieza "${target.codigo}" eliminada`);
            loadPiezas();
          } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Error al eliminar la pieza";
            showFeedback("error", message);
            setDeleteTarget(null);
          } finally {
            setActionLoading(null);
          }
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </Shell>
  );
}
