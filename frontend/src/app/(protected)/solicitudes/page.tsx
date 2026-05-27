"use client";

import { useState, useEffect, useCallback } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Shell } from "@/components/dashboard/shell";
import { useAuth } from "@/lib/auth/context";
import { canManage } from "@/components/auth/route-guard";
import {
  fetchSolicitudes,
  aprobarSolicitud,
  rechazarSolicitud,
} from "@/lib/solicitudes/api";
import { SolicitudTable } from "@/components/solicitudes/solicitud-table";
import { AprobacionDialog } from "@/components/solicitudes/aprobacion-dialog";
import type { SolicitudExtraccion, SolicitudEstado } from "@/lib/solicitudes/types";
import type { NavItem } from "@/components/dashboard/sidebar";

const navItems: NavItem[] = [
  { label: "Dashboard", icon: "LayoutDashboard", href: "/" },
  { label: "Vehículos", icon: "Truck", href: "/vehiculos" },
  { label: "Mantenimientos", icon: "Wrench", href: "/mantenimientos" },
  {
    label: "Reportes de averías",
    icon: "AlertTriangle",
    href: "/reportes-averias",
  },
  { label: "Alertas preventivas", icon: "Bell", href: "/alertas" },
  {
    label: "Solicitudes de extracción",
    icon: "FileText",
    href: "/solicitudes",
  },
  { label: "Piezas y repuestos", icon: "Package", href: "/piezas" },
  { label: "Usuarios y roles", icon: "Users", href: "/usuarios" },
  { label: "Reportes", icon: "BarChart3", href: "/reportes" },
  { label: "Configuración", icon: "Settings", href: "/configuracion" },
];

const STATUS_OPTIONS: { value: SolicitudEstado | "todos"; label: string }[] = [
  { value: "todos", label: "Todos" },
  { value: "pendiente", label: "Pendiente" },
  { value: "aprobada", label: "Aprobada" },
  { value: "rechazada", label: "Rechazada" },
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
  }, [token, page, statusFilter]);

  useEffect(() => {
    loadSolicitudes();
  }, [loadSolicitudes]);

  useEffect(() => {
    setPage(1);
  }, [statusFilter]);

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

  const handleSelectSolicitud = useCallback(
    (solicitud: SolicitudExtraccion) => {
      // Only open dialog for pendiente solicitudes if user is director
      if (isDirector && solicitud.estado === "pendiente") {
        setSelectedSolicitud(solicitud);
      }
    },
    [isDirector],
  );

  return (
    <Shell
      navItems={navItems}
      activeItem="/solicitudes"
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
        loading={loading && !error}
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
        onClose={() => setSelectedSolicitud(null)}
      />
    </Shell>
  );
}
