"use client";

import { useState, useEffect, useCallback } from "react";
import {
  AlertTriangle,
  RefreshCw,
  Search,
  Plus,
} from "lucide-react";
import { Shell } from "@/components/dashboard/shell";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { PiezaTable } from "@/components/piezas/PiezaTable";
import { PiezaCreateEditModal } from "@/components/piezas/PiezaCreateEditModal";
import { useAuth } from "@/lib/auth/context";
import { canManage } from "@/components/auth/route-guard";
import { fetchPiezas, deletePieza, updatePieza } from "@/lib/piezas/api";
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
      className="mb-6 p-4 rounded-xl bg-bg-elevated border border-border backdrop-blur-sm flex items-center justify-between gap-4"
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

export default function PiezasPage() {
  const { tokens, user } = useAuth();
  const token = tokens?.access ?? null;

  const [piezas, setPiezas] = useState<Pieza[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [codigoFilter, setCodigoFilter] = useState("");
  const [stockMinFilter, setStockMinFilter] = useState("");
  const [page, setPage] = useState(1);

  // Stock adjust + delete state
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Pieza | null>(null);

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [editTarget, setEditTarget] = useState<Pieza | null>(null);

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
    }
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
                : "bg-bg-elevated border-border text-rose-200"
            }`}
          >
            <span className="text-sm">{feedback.message}</span>
          </div>
      )}

      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-text-primary">Piezas y Repuestos</h1>
        <p className="text-sm text-text-muted mt-1">
          Gestioná el inventario de piezas y repuestos del taller.
        </p>
      </div>

      {/* Actions + Filter controls */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center flex-1">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-dim" />
          <input
            type="text"
            placeholder="Buscar por código..."
            value={codigoFilter}
            onChange={(e) => setCodigoFilter(e.target.value)}
            className="w-full rounded-xl bg-bg-elevated backdrop-blur-xl border border-border text-text-primary pl-10 pr-4 py-3 text-sm
              focus:ring-2 focus:ring-blue-400/60 focus:border-blue-500/30 focus:outline-none
              hover:border-border transition-all duration-300 placeholder:text-text-dim"
            aria-label="Filtrar por código"
          />
        </div>
        <input
          type="number"
          min="0"
          placeholder="Stock mínimo"
          value={stockMinFilter}
          onChange={(e) => setStockMinFilter(e.target.value)}
          className="w-full sm:w-40 rounded-xl bg-bg-elevated backdrop-blur-xl border border-border text-text-primary px-4 py-3 text-sm
            focus:ring-2 focus:ring-blue-400/60 focus:border-blue-500/30 focus:outline-none
            hover:border-border transition-all duration-300 placeholder:text-text-dim"
          aria-label="Filtrar por stock mínimo"
        />
      </div>

      {/* Registrar button */}
      {canManage(userRol, ["economico", "director"]) && (
        <Button
          variant="gradient"
          onClick={() => {
            setEditTarget(null);
            setShowModal(true);
          }}
          className="whitespace-nowrap"
          data-testid="btn-registrar-pieza"
        >
          <Plus className="w-4 h-4" />
          Registrar Pieza
        </Button>
      )}
      </div>

      {/* Pieza Table — handles loading, empty, data states internally */}
      {!error && (
        <PiezaTable
          piezas={piezas}
          loading={loading}
          canManage={canManage(userRol, ["economico", "director"])}
          onEdit={(pieza) => {
            setEditTarget(pieza);
            setShowModal(true);
          }}
          onDelete={handleDelete}
          onStockAdjust={handleAjustarStock}
          actionLoading={actionLoading}
          page={page}
          totalPages={totalPages}
          totalCount={totalCount}
          onPageChange={setPage}
        />
      )}

      {/* Create/Edit Modal */}
      <PiezaCreateEditModal
        open={showModal}
        mode={editTarget ? "edit" : "create"}
        token={token!}
        initialData={
          editTarget
            ? {
                codigo: editTarget.codigo,
                descripcion: editTarget.descripcion,
                cantidad_disponible: editTarget.cantidadDisponible,
                economico: editTarget.economicoId,
              }
            : undefined
        }
        piezaId={editTarget?.id}
        onClose={() => setShowModal(false)}
        onSave={() => {
          loadPiezas();
        }}
      />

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
