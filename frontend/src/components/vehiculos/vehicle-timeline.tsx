"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Fuel,
  AlertTriangle,
  Bell,
  ChevronDown,
  ChevronUp,
  Plus,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { fetchVehicleHistory } from "@/lib/vehiculos/api";
import { useAuth } from "@/lib/auth/context";
import type { HistorialItem } from "@/lib/vehiculos/types";

// ─── Helpers ───────────────────────────────────────────────────────────

/** Format an ISO datetime for Spanish locale display. */
function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("es-ES", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// ─── Tipo visual config ───────────────────────────────────────────────

const TIPO_CONFIG = {
  combustible: {
    icon: Fuel,
    label: "Combustible",
    badgeClass:
      "bg-cyan-500/15 text-cyan-300 border border-cyan-500/30",
    iconClass: "text-accent-cyan",
    borderClass: "border-l-cyan-500/50",
  },
  averia: {
    icon: AlertTriangle,
    label: "Avería",
    badgeClass:
      "bg-rose-500/15 text-rose-300 border border-rose-500/30",
    iconClass: "text-rose-400",
    borderClass: "border-l-rose-500/50",
  },
  alerta: {
    icon: Bell,
    label: "Alerta",
    badgeClass:
      "bg-amber-500/15 text-amber-300 border border-amber-500/30",
    iconClass: "text-amber-400",
    borderClass: "border-l-amber-500/50",
  },
} as const;

// ─── Type-specific detail renderer ────────────────────────────────────

function DetailContent({ item }: { item: HistorialItem }) {
  switch (item.tipo) {
    case "combustible":
      return (
        <div className="grid grid-cols-2 gap-3 mt-3 pt-3 border-t border-border">
          <div>
            <p className="text-xs text-text-muted">Litros</p>
            <p className="text-sm font-medium text-text-primary">
              {item.detalle.litros_combustible.toFixed(1)} L
            </p>
          </div>
          <div>
            <p className="text-xs text-text-muted">Kilometraje</p>
            <p className="text-sm font-medium text-text-primary">
              {item.detalle.km_lectura.toLocaleString()} km
            </p>
          </div>
        </div>
      );

    case "averia":
      return (
        <div className="space-y-2 mt-3 pt-3 border-t border-border">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`px-2 py-0.5 text-xs font-medium rounded-full ${
                item.detalle.nivel_urgencia === "alta" ||
                item.detalle.nivel_urgencia === "critica"
                  ? "bg-rose-500/15 text-rose-300"
                  : "bg-amber-500/15 text-amber-300"
              }`}
            >
              {item.detalle.nivel_urgencia_display}
            </span>
            <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-gray-500/15 text-gray-300">
              {item.detalle.estado_display}
            </span>
          </div>
          <p className="text-sm text-text-muted leading-relaxed">
            {item.detalle.descripcion}
          </p>
        </div>
      );

    case "alerta":
      return (
        <div className="space-y-2 mt-3 pt-3 border-t border-border">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-amber-500/15 text-amber-300">
              {item.detalle.tipo_alerta_display}
            </span>
            <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-gray-500/15 text-gray-300">
              {item.detalle.estado}
            </span>
          </div>
          <p className="text-sm text-text-muted leading-relaxed">
            {item.detalle.detalle}
          </p>
          <p className="text-xs text-text-dim">
            Programada: {formatDate(item.detalle.fecha_programada)}
          </p>
        </div>
      );
  }
}

// ─── Skeleton loader ──────────────────────────────────────────────────

function TimelineSkeleton() {
  return (
    <div className="space-y-3" data-testid="timeline-skeleton">
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          className="p-4 rounded-xl bg-bg-elevated border border-border animate-pulse"
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gray-700/50" />
            <div className="flex-1 space-y-2">
              <div className="h-3 w-24 bg-gray-700/50 rounded" />
              <div className="h-4 w-48 bg-gray-700/50 rounded" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Props ────────────────────────────────────────────────────────────

export interface VehicleTimelineProps {
  vehicleId: number;
}

// ─── Main component ───────────────────────────────────────────────────

export function VehicleTimeline({ vehicleId }: VehicleTimelineProps) {
  const { tokens } = useAuth();
  const token = tokens?.access ?? null;

  const [items, setItems] = useState<HistorialItem[]>([]);
  const [count, setCount] = useState(0);
  const [nextPage, setNextPage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  /** Fetch a page of history (page=undefined → first page). */
  const loadPage = useCallback(
    async (page?: number) => {
      if (!token) return;
      if (page && page > 1) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }
      setError(null);

      try {
        const data = await fetchVehicleHistory(token, vehicleId, page);
        if (page && page > 1) {
          setItems((prev) => [...prev, ...data.results]);
        } else {
          setItems(data.results);
        }
        setCount(data.count);
        setNextPage(data.next);
      } catch (err) {
        setError(
          err instanceof Error ? err : new Error("Error desconocido"),
        );
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [token, vehicleId],
  );

  useEffect(() => {
    loadPage();
  }, [loadPage]);

  const handleLoadMore = useCallback(() => {
    if (!nextPage) return;
    const url = new URL(nextPage, "http://localhost");
    const page = Number(url.searchParams.get("page")) || undefined;
    loadPage(page);
  }, [nextPage, loadPage]);

  const toggleExpand = useCallback((id: number) => {
    setExpandedId((prev) => (prev === id ? null : id));
  }, []);

  // ── Loading state ─────────────────────────────────────────────────
  if (loading) {
    return <TimelineSkeleton />;
  }

  // ── Error state ──────────────────────────────────────────────────
  if (error) {
    return (
      <div
        data-testid="error-banner"
        className="p-4 rounded-xl bg-bg-elevated border border-border flex items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-rose-400 flex-shrink-0" />
          <p className="text-sm text-rose-200">{error.message}</p>
        </div>
        <button
          onClick={() => loadPage()}
          className="flex items-center gap-2 px-4 py-2 text-xs font-medium text-rose-200 bg-rose-500/15 rounded-lg hover:bg-rose-500/25 transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Reintentar
        </button>
      </div>
    );
  }

  // ── Empty state ──────────────────────────────────────────────────
  if (items.length === 0) {
    return (
      <div
        data-testid="empty-state"
        className="flex flex-col items-center justify-center py-16 text-center"
      >
        <div className="w-16 h-16 rounded-full bg-bg-elevated flex items-center justify-center mb-4">
          <AlertCircle className="w-8 h-8 text-text-dim" />
        </div>
        <p className="text-lg font-medium text-text-muted">
          Sin historial disponible
        </p>
        <p className="text-sm text-text-dim mt-1">
          Este vehículo no tiene registros de combustible, averías o alertas.
        </p>
      </div>
    );
  }

  // ── Data state ──────────────────────────────────────────────────
  return (
    <div data-testid="timeline-list">
      <div className="space-y-2">
        {items.map((item) => {
          const config = TIPO_CONFIG[item.tipo];
          const Icon = config.icon;
          const isExpanded = expandedId === item.id;

          return (
            <div
              key={`${item.tipo}-${item.id}`}
              data-testid={`timeline-item-${item.tipo}`}
              className={`p-4 rounded-xl bg-bg-elevated border border-border border-l-4 ${config.borderClass} backdrop-blur-sm transition-all duration-200 cursor-pointer hover:bg-bg-hover`}
              onClick={() => toggleExpand(item.id)}
            >
              <div className="flex items-start gap-3">
                {/* Icon */}
                <div
                  className={`w-8 h-8 rounded-lg bg-bg-hover flex items-center justify-center flex-shrink-0 ${config.iconClass}`}
                >
                  <Icon className="w-4 h-4" />
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span
                      className={`px-2 py-0.5 text-xs font-medium rounded-full ${config.badgeClass}`}
                    >
                      {config.label}
                    </span>
                    <span className="text-xs text-text-dim">
                      {formatDate(item.fecha)}
                    </span>
                  </div>
                  <p className="text-sm text-text-primary font-medium">
                    {item.resumen}
                  </p>
                </div>

                {/* Expand toggle */}
                <div className="flex-shrink-0 mt-1">
                  {isExpanded ? (
                    <ChevronUp className="w-4 h-4 text-text-dim" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-text-dim" />
                  )}
                </div>
              </div>

              {/* Expandable detail */}
              {isExpanded && <DetailContent item={item} />}
            </div>
          );
        })}
      </div>

      {/* Pagination — Cargar más */}
      {nextPage && (
        <div className="mt-4 text-center">
          <button
            onClick={handleLoadMore}
            disabled={loadingMore}
            data-testid="load-more-button"
            className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-medium text-text-primary bg-bg-elevated border border-border rounded-xl hover:bg-bg-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loadingMore ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                Cargando...
              </>
            ) : (
              <>
                <Plus className="w-4 h-4" />
                Cargar más ({count - items.length} restantes)
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
