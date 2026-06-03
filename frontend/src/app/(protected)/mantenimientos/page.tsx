"use client";

import { useState, useEffect, useCallback } from "react";
import { AlertTriangle, RefreshCw, Plus, Search } from "lucide-react";
import Link from "next/link";
import { Shell } from "@/components/dashboard/shell";
import { useAuth } from "@/lib/auth/context";
import { canManage } from "@/components/auth/route-guard";
import { fetchInformes } from "@/lib/informes/api";
import { InformeTable } from "@/components/informes/informe-table";
import { InformeDetailDrawer } from "@/components/informes/informe-detail-drawer";
import { useDebounce } from "@/lib/hooks/useDebounce";
import type { Informe } from "@/lib/informes/types";
import { navItems } from "@/lib/navigation";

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

export default function MantenimientosPage() {
  const { tokens, user } = useAuth();
  const token = tokens?.access ?? null;

  const [informes, setInformes] = useState<Informe[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const debouncedQuery = useDebounce(searchQuery, 300);
  const searching = searchQuery !== debouncedQuery;

  const selectedInforme = selectedId
    ? informes.find((i) => i.id === selectedId) ?? null
    : null;

  const loadInformes = useCallback(() => {
    if (!token) return;
    setLoading(true);
    setError(null);
    fetchInformes({ token, page, search: debouncedQuery || undefined })
      .then((data) => {
        setInformes(data.informes);
        setTotalCount(data.totalCount);
        setTotalPages(data.totalPages);
        setLoading(false);
      })
      .catch((err: Error) => {
        setError(err);
        setLoading(false);
      });
  }, [token, page, debouncedQuery]);

  useEffect(() => {
    loadInformes();
  }, [loadInformes]);

  useEffect(() => {
    setPage(1);
  }, [debouncedQuery]);

  return (
    <Shell
      navItems={navItems}
      activeItem="/flota/mantenimientos"
      userRol={user?.rol}
    >
      {error && <ErrorBanner message={error.message} onRetry={loadInformes} />}

      <div className="mb-8">
        <div className="flex items-start justify-between">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-text-primary">
              Informes de Mantenimiento
            </h1>
            <p className="text-sm text-text-muted mt-1">
              Gestiona los informes de mantenimiento generados a partir de
              alertas preventivas.
            </p>
          </div>

          {canManage(user?.rol ?? "", ["tecnico", "director"]) && (
            <Link
              href="/mantenimientos/nuevo"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-500/80 hover:bg-blue-500
                px-4 py-2.5 text-sm font-medium text-text-primary transition-all"
            >
              <Plus className="h-4 w-4" />
              Nuevo Informe
            </Link>
          )}
        </div>

        <div className="relative">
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
      </div>

      <InformeTable
        informes={informes}
        loading={(loading && !error) || searching}
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
        selectedId={selectedId}
        onRowSelect={(id) => setSelectedId((prev) => (prev === id ? null : id))}
      />

      <InformeDetailDrawer
        informe={selectedInforme}
        open={selectedId !== null}
        onClose={() => setSelectedId(null)}
        onEstadoChanged={() => {
          loadInformes();
        }}
      />
    </Shell>
  );
}
