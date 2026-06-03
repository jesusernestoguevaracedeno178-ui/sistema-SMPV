"use client";

import { useState, useEffect, useCallback } from "react";
import { AlertTriangle, RefreshCw, Search } from "lucide-react";
import { Shell } from "@/components/dashboard/shell";
import { useAuth } from "@/lib/auth/context";
import { canManage } from "@/components/auth/route-guard";
import { useDebounce } from "@/lib/hooks/useDebounce";
import {
  fetchSolicitudes,
  fetchSolicitud,
  aprobarSolicitud,
  rechazarSolicitud,
  cancelarSolicitud,
  reabrirSolicitud,
  eliminarSolicitud,
} from "@/lib/solicitudes/api";
import { SolicitudTable } from "@/components/solicitudes/solicitud-table";
import { AprobacionDialog } from "@/components/solicitudes/aprobacion-dialog";
import type { SolicitudExtraccion, SolicitudEstado } from "@/lib/solicitudes/types";
import { navItems } from "@/lib/navigation";

const STATUS_OPTIONS: { value: SolicitudEstado | "todos"; label: string }[] = [
  { value: "todos", label: "Todos" },
  { value: "pendiente", label: "Pendiente" },
  { value: "aprobada", label: "Aprobada" },
  { value: "rechazada", label: "Rechazada" },
  { value: "cancelada", label: "Cancelada" },
  { value: "completada", label: "Completada" },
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
      className="mb-6 flex items-center gap-3 rounded-xl border border-border bg-bg-elevated px-4 py-3
        text-sm text-red-400"
    >
      <AlertTriangle className="h-5 w-5 shrink-0" />
      <span className="flex-1">{message}</span>
      <button
        type="button"
        onClick={onRetry}
        className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium
          bg-red-500/20 hover:bg-red-500/30 transition-all"
      >
        <RefreshCw className="h-3.5 w-3.5" />
        Reintentar
      </button>
    </div>
  );
}

export default function SolicitudesPage() {
  const { tokens, user } = useAuth();
  const token = tokens?.access ?? null;
  const isDirector = canManage(user?.rol ?? "", ["director"]);

  const [solicitudes, setSolicitudes] = useState<SolicitudExtraccion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [statusFilter, setStatusFilter] = useState<
    SolicitudEstado | "todos"
  >("todos");
  const [page, setPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedQuery = useDebounce(searchQuery, 300);
  const searching = searchQuery !== debouncedQuery;

  // Dialog state
  const [selectedSolicitud, setSelectedSolicitud] =
    useState<SolicitudExtraccion | null>(null);
  const [dialogLoading, setDialogLoading] = useState(false);

  const loadSolicitudes = useCallback(() => {
    if (!token) return;
    setLoading(true);
    setError(null);
    fetchSolicitudes(
      token,
      page,
      statusFilter === "todos" ? undefined : statusFilter,
      debouncedQuery || undefined,
    )
      .then((data) => {
        setSolicitudes(data.solicitudes);
        setTotalCount(data.totalCount);
        setTotalPages(data.totalPages);
        setLoading(false);
      })
      .catch((err: Error) => {
        setError(err);
        setLoading(false);
      });
  }, [token, page, statusFilter, debouncedQuery]);

  useEffect(() => {
    loadSolicitudes();
  }, [loadSolicitudes]);

  useEffect(() => {
    setPage(1);
  }, [statusFilter, debouncedQuery]);

  const handleApprove = useCallback(
    async (observaciones: string, documento?: File) => {
      if (!selectedSolicitud || !token) return;
      setDialogLoading(true);
      try {
        const updated = await aprobarSolicitud(
          selectedSolicitud.id,
          token,
          observaciones,
          documento,
        );
        setSolicitudes((prev) =>
          prev.map((s) => (s.id === updated.id ? updated : s)),
        );
        setSelectedSolicitud(null);
      } catch (err) {
        setError(err instanceof Error ? err : new Error("Error al aprobar"));
      } finally {
        setDialogLoading(false);
      }
    },
    [selectedSolicitud, token],
  );

  const handleReject = useCallback(
    async (observaciones: string) => {
      if (!selectedSolicitud || !token) return;
      setDialogLoading(true);
      try {
        const updated = await rechazarSolicitud(
          selectedSolicitud.id,
          token,
          observaciones,
        );
        setSolicitudes((prev) =>
          prev.map((s) => (s.id === updated.id ? updated : s)),
        );
        setSelectedSolicitud(null);
      } catch (err) {
        setError(err instanceof Error ? err : new Error("Error al rechazar"));
      } finally {
        setDialogLoading(false);
      }
    },
    [selectedSolicitud, token],
  );

  const handleCancel = useCallback(
    async (id: number) => {
      if (!token) return;
      setDialogLoading(true);
      try {
        const updated = await cancelarSolicitud(id, token);
        setSolicitudes((prev) =>
          prev.map((s) => (s.id === updated.id ? updated : s)),
        );
        setSelectedSolicitud(null);
      } catch (err) {
        setError(
          err instanceof Error ? err : new Error("Error al cancelar"),
        );
      } finally {
        setDialogLoading(false);
      }
    },
    [token],
  );

  const handleReopen = useCallback(
    async (id: number) => {
      if (!token) return;
      setDialogLoading(true);
      try {
        const updated = await reabrirSolicitud(id, token);
        setSolicitudes((prev) =>
          prev.map((s) => (s.id === updated.id ? updated : s)),
        );
        setSelectedSolicitud(null);
      } catch (err) {
        setError(
          err instanceof Error ? err : new Error("Error al reabrir"),
        );
      } finally {
        setDialogLoading(false);
      }
    },
    [token],
  );

  const handleDelete = useCallback(
    async (id: number) => {
      if (!token) return;
      setDialogLoading(true);
      try {
        await eliminarSolicitud(id, token);
        setSolicitudes((prev) => prev.filter((s) => s.id !== id));
        setSelectedSolicitud(null);
      } catch (err) {
        setError(
          err instanceof Error ? err : new Error("Error al eliminar"),
        );
      } finally {
        setDialogLoading(false);
      }
    },
    [token],
  );

  const handleSelectSolicitud = useCallback(
    async (solicitud: SolicitudExtraccion) => {
      // Open dialog for pendiente (approve/reject), aprobada (cancel), or cancelada (reopen/delete)
      if (!isDirector || !token) return;
      if (
        solicitud.estado !== "pendiente" &&
        solicitud.estado !== "aprobada" &&
        solicitud.estado !== "cancelada"
      ) return;

      setDialogLoading(true);
      try {
        const detail = await fetchSolicitud(solicitud.id, token);
        setSelectedSolicitud(detail);
      } catch (err) {
        setError(
          err instanceof Error
            ? err
            : new Error("Error al obtener detalle de la solicitud"),
        );
      } finally {
        setDialogLoading(false);
      }
    },
    [isDirector, token],
  );

  return (
    <Shell
      navItems={navItems}
      activeItem="/flota/solicitudes"
      userRol={user?.rol}
    >
      {error && (
        <ErrorBanner message={error.message} onRetry={loadSolicitudes} />
      )}

      <div className="mb-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-text-primary">
            Solicitudes de Extracción
          </h1>
          <p className="text-sm text-text-muted mt-1">
            Gestiona las solicitudes de extracción de piezas, revisa su estado y
            aprueba o rechaza las solicitudes pendientes.
          </p>
        </div>

        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center flex-1 max-w-2xl">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
              <input
                type="text"
                placeholder="Buscar..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-xl bg-bg-elevated backdrop-blur-xl border border-border text-text-primary pl-10 pr-4 py-3 text-sm
                  focus:ring-2 focus:ring-blue-400/60 focus:border-blue-500/30 focus:outline-none
                  hover:border-border transition-all duration-300
                  placeholder:text-text-muted/60"
              />
            </div>
            <select
              aria-label="Estado"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(
                  e.target.value as SolicitudEstado | "todos",
                )
              }
              className="rounded-xl bg-bg-elevated backdrop-blur-xl border border-border text-text-primary px-4 py-3 text-sm
                focus:ring-2 focus:ring-blue-400/60 focus:border-blue-500/30 focus:outline-none
                hover:border-border transition-all duration-300
                [&>option]:bg-[#0d111f] [&>option]:text-text-primary"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <SolicitudTable
        solicitudes={solicitudes}
        loading={(loading && !error) || searching}
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
        onSelectSolicitud={handleSelectSolicitud}
      />

      <AprobacionDialog
        solicitud={selectedSolicitud}
        loading={dialogLoading}
        onApprove={handleApprove}
        onReject={handleReject}
        onCancel={handleCancel}
        onReopen={handleReopen}
        onDelete={handleDelete}
        onClose={() => setSelectedSolicitud(null)}
      />
    </Shell>
  );
}
