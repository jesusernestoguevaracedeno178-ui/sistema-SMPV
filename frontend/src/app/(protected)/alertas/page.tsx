"use client";

import { useState, useEffect, useCallback } from "react";
import { AlertTriangle, RefreshCw, Search } from "lucide-react";
import { Shell } from "@/components/dashboard/shell";
import { useAuth } from "@/lib/auth/context";
import { fetchAlertas } from "@/lib/alertas/api";
import { AlertaTable } from "@/components/alertas/alerta-table";
import { useDebounce } from "@/lib/hooks/useDebounce";
import type { Alerta, AlertaStatus } from "@/lib/alertas/types";
import { navItems } from "@/lib/navigation";

const STATUS_OPTIONS: { value: AlertaStatus | "todos"; label: string }[] = [
  { value: "todos", label: "Todos" },
  { value: "pendiente", label: "Pendiente" },
  { value: "en_curso", label: "En Curso" },
  { value: "completada", label: "Completada" },
  { value: "cancelada", label: "Cancelada" },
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

export default function AlertasPage() {
  const { tokens, user } = useAuth();
  const token = tokens?.access ?? null;

  const [alertas, setAlertas] = useState<Alerta[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [statusFilter, setStatusFilter] = useState<AlertaStatus | "todos">(
    "todos",
  );
  const [page, setPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedQuery = useDebounce(searchQuery, 300);
  const searching = searchQuery !== debouncedQuery;

  const loadAlertas = useCallback(() => {
    if (!token) return;
    setLoading(true);
    setError(null);
    fetchAlertas({
      token,
      page,
      estado: statusFilter === "todos" ? undefined : statusFilter,
      search: debouncedQuery || undefined,
    })
      .then((data) => {
        setAlertas(data.alertas);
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
    loadAlertas();
  }, [loadAlertas]);

  useEffect(() => {
    setPage(1);
  }, [statusFilter, debouncedQuery]);

  return (
    <Shell
      navItems={navItems}
      activeItem="/flota/alertas"
      userRol={user?.rol}
    >
      {error && <ErrorBanner message={error.message} onRetry={loadAlertas} />}

      <div className="mb-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-text-primary">
            Alertas Preventivas
          </h1>
          <p className="text-sm text-text-muted mt-1">
            Gestiona las alertas preventivas de la flota, revisa su estado y
            programa los mantenimientos correspondientes.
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
                setStatusFilter(e.target.value as AlertaStatus | "todos")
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

      <AlertaTable
        alertas={alertas}
        loading={(loading && !error) || searching}
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
      />
    </Shell>
  );
}
