"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Shell } from "@/components/dashboard/shell";
import { useAuth } from "@/lib/auth/context";
import { canManage } from "@/components/auth/route-guard";
import { fetchAverias, updateAveriaStatus } from "@/lib/averias/api";
import { AveriaHeader } from "@/components/averias/averia-header";
import { AveriaTable } from "@/components/averias/averia-table";
import { AveriaCreateModal } from "@/components/averias/AveriaCreateModal";
import { useDebounce } from "@/lib/hooks/useDebounce";
import type { Averia, AveriaStatus, NivelUrgencia } from "@/lib/averias/types";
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

export default function ReportesAveriasPage() {
  const { tokens, user } = useAuth();
  const token = tokens?.access ?? null;

  const [averias, setAverias] = useState<Averia[]>([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const initialLoadDone = useRef(false);

  const [creating, setCreating] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<AveriaStatus | "todos">(
    "todos",
  );
  const [urgenciaFilter, setUrgenciaFilter] = useState<NivelUrgencia | "todos">(
    "todos",
  );
  const [page, setPage] = useState(1);

  const debouncedQuery = useDebounce(searchQuery, 300);

  const loadAverias = useCallback(() => {
    if (!token) return;

    if (!initialLoadDone.current) {
      setInitialLoading(true);
    }
    setError(null);

    fetchAverias({
      token,
      page,
      search: debouncedQuery || undefined,
      estado: statusFilter === "todos" ? undefined : statusFilter,
      nivel_urgencia: urgenciaFilter === "todos" ? undefined : urgenciaFilter,
    })
      .then((data) => {
        setAverias(data.averias);
        setTotalCount(data.totalCount);
        setTotalPages(data.totalPages);
        initialLoadDone.current = true;
        setInitialLoading(false);
      })
      .catch((err: Error) => {
        setError(err);
        initialLoadDone.current = true;
        setInitialLoading(false);
      });
  }, [token, page, debouncedQuery, statusFilter, urgenciaFilter]);

  useEffect(() => {
    loadAverias();
  }, [loadAverias]);

  useEffect(() => {
    setPage(1);
  }, [searchQuery, statusFilter, urgenciaFilter]);

  const canChangeStatus =
    canManage(user?.rol ?? "", ["tecnico", "director"]);

  const handleStatusChange = useCallback(
    async (averia: Averia, newStatus: AveriaStatus) => {
      if (!token || !canChangeStatus) return;
      try {
        const updated = await updateAveriaStatus(averia.id, newStatus, token);
        setAverias((prev) =>
          prev.map((a) => (a.id === updated.id ? updated : a)),
        );
      } catch (err) {
        setError(err instanceof Error ? err : new Error("Error al cambiar estado"));
        loadAverias();
      }
    },
    [token, canChangeStatus, loadAverias],
  );

  return (
    <Shell
      navItems={navItems}
      activeItem="/reportes-averias"
      userRol={user?.rol}
    >
      {error && <ErrorBanner message={error.message} onRetry={loadAverias} />}

      <AveriaHeader
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        urgenciaFilter={urgenciaFilter}
        onUrgenciaFilterChange={setUrgenciaFilter}
        onCreate={() => setCreating(true)}
      />

      <AveriaCreateModal
        open={creating}
        token={token ?? ""}
        onClose={() => setCreating(false)}
        onSave={loadAverias}
      />

      <AveriaTable
        averias={averias}
        loading={initialLoading && !error}
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
        onStatusChange={canChangeStatus ? handleStatusChange : () => {}}
      />
    </Shell>
  );
}
