"use client";

import { useState, useEffect } from "react";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Trash2,
} from "lucide-react";
import { UrgenciaBadge } from "./urgencia-badge";
import { EstadoBadge } from "./estado-badge";
import type { Averia, AveriaStatus } from "@/lib/averias/types";

export interface AveriaTableProps {
  averias: Averia[];
  loading: boolean;
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onStatusChange: (averia: Averia, newStatus: AveriaStatus) => void;
  canManage?: boolean;
  onEdit?: (averia: Averia) => void;
  onDelete?: (averia: Averia) => void;
}

interface ColumnDef {
  key: string;
  label: string;
  className?: string;
}

const COLUMNS: ColumnDef[] = [
  { key: "id", label: "ID", className: "w-16" },
  { key: "vehiculo", label: "Vehículo" },
  { key: "urgencia", label: "Urgencia" },
  { key: "estado", label: "Estado" },
  { key: "descripcion", label: "Descripción" },
  { key: "fecha", label: "Fecha Reporte" },
  { key: "reportado_por", label: "Reportado por" },
  { key: "acciones", label: "Acciones", className: "w-32" },
];

const NEXT_STATUS: Record<AveriaStatus, AveriaStatus | null> = {
  reportada: "en_proceso",
  en_proceso: "resuelta",
  resuelta: null,
};

const STATUS_ACTION_LABEL: Record<AveriaStatus, string> = {
  reportada: "Iniciar",
  en_proceso: "Resolver",
  resuelta: "",
};

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("es-AR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "—";
  }
}

function SkeletonRow() {
  return (
    <tr className="border-b border-border-subtle">
      {COLUMNS.map((col) => (
        <td key={col.key} className="px-3 py-3">
          <div className="skeleton h-4 w-full rounded" />
        </td>
      ))}
    </tr>
  );
}

export function AveriaTable({
  averias,
  loading,
  page,
  totalPages,
  onPageChange,
  onStatusChange,
  canManage = false,
  onEdit,
  onDelete,
}: AveriaTableProps) {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mql = window.matchMedia("(max-width: 767px)");
    setIsMobile(mql.matches);
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mql.addEventListener("change", handler);
    return () => mql.removeEventListener("change", handler);
  }, []);

  if (loading) {
    return (
      <section className="mb-8">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border-subtle">
                {COLUMNS.map((col) => (
                  <th
                    key={col.key}
                    className={`px-3 py-3 text-left text-xs font-medium text-text-dim uppercase tracking-wider ${col.className || ""}`}
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: 5 }).map((_, i) => (
                <SkeletonRow key={i} />
              ))}
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  if (averias.length === 0) {
    return (
      <section className="mb-8">
        <div className="glass-card p-12 flex flex-col items-center justify-center text-center">
          <AlertTriangle className="w-12 h-12 text-text-dim mb-4" />
          <p className="text-lg font-medium text-text-muted">
            No hay reportes de avería
          </p>
          <p className="text-sm text-text-dim mt-1">
            Los reportes de avería aparecerán aquí una vez que sean
            registrados.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="mb-8">
      {!isMobile && (
        <div className="overflow-x-auto rounded-xl border border-border-subtle">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border-subtle bg-bg-elevated">
                {COLUMNS.map((col) => (
                  <th
                    key={col.key}
                    className={`px-3 py-3 text-left text-xs font-medium text-text-dim uppercase tracking-wider ${col.className || ""}`}
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {averias.map((averia) => {
                const nextStatus = NEXT_STATUS[averia.estado];
                return (
                  <tr
                    key={averia.id}
                    className="border-b border-border-subtle hover:bg-bg-elevated transition-colors"
                  >
                    <td className="px-3 py-3 text-text-muted">{averia.id}</td>
                    <td className="px-3 py-3">
                      <div className="font-medium text-text-primary">
                        {averia.vehiculo_matricula}
                      </div>
                      <div className="text-xs text-text-dim">
                        {averia.vehiculo_modelo}
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <UrgenciaBadge nivel={averia.nivel_urgencia} />
                    </td>
                    <td className="px-3 py-3">
                      <EstadoBadge estado={averia.estado} />
                    </td>
                    <td className="px-3 py-3 text-text-primary max-w-xs truncate">
                      {averia.descripcion || "—"}
                    </td>
                    <td className="px-3 py-3 text-text-muted text-xs whitespace-nowrap">
                      {formatDate(averia.fecha_reporte)}
                    </td>
                    <td className="px-3 py-3 text-text-muted">
                      {averia.creado_por_nombre || "—"}
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-1.5">
                        {nextStatus && (
                          <button
                            type="button"
                            onClick={() => onStatusChange(averia, nextStatus)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium
                              bg-accent-blue/10 text-accent-blue rounded-lg hover:bg-accent-blue/20
                              transition-all"
                          >
                            {STATUS_ACTION_LABEL[averia.estado]}
                          </button>
                        )}
                        {canManage && (
                          <>
                            <button
                              type="button"
                              onClick={() => onEdit?.(averia)}
                              className="inline-flex items-center justify-center w-7 h-7 rounded-lg
                                text-text-dim hover:text-accent-blue hover:bg-accent-blue/10 transition-all"
                              aria-label={`Editar avería ${averia.id}`}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDelete?.(averia)}
                              className="inline-flex items-center justify-center w-7 h-7 rounded-lg
                                text-text-dim hover:text-rose-400 hover:bg-rose-500/10 transition-all"
                              aria-label={`Eliminar avería ${averia.id}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {isMobile && (
        <div className="grid grid-cols-1 gap-3">
          {averias.map((averia) => {
            const nextStatus = NEXT_STATUS[averia.estado];
            return (
              <div key={averia.id} className="glass-card p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-bg-elevated">
                      <AlertTriangle className="w-5 h-5 text-text-dim" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-text-primary">
                        {averia.vehiculo_matricula}
                      </p>
                      <p className="text-xs text-text-muted">
                        {averia.vehiculo_modelo}
                      </p>
                    </div>
                  </div>
                  {nextStatus && (
                    <button
                      type="button"
                      onClick={() => onStatusChange(averia, nextStatus)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium
                        bg-accent-blue/10 text-accent-blue rounded-lg hover:bg-accent-blue/20
                        transition-all"
                    >
                      {STATUS_ACTION_LABEL[averia.estado]}
                    </button>
                  )}
                  {canManage && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onEdit?.(averia)}
                        className="inline-flex items-center justify-center w-7 h-7 rounded-lg
                          text-text-dim hover:text-accent-blue hover:bg-accent-blue/10 transition-all"
                        aria-label={`Editar avería ${averia.id}`}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete?.(averia)}
                        className="inline-flex items-center justify-center w-7 h-7 rounded-lg
                          text-text-dim hover:text-rose-400 hover:bg-rose-500/10 transition-all"
                        aria-label={`Eliminar avería ${averia.id}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <UrgenciaBadge nivel={averia.nivel_urgencia} />
                  <EstadoBadge estado={averia.estado} />
                </div>

                <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                  <div>
                    <span className="text-text-dim">ID: </span>
                    <span className="text-text-primary">{averia.id}</span>
                  </div>
                  <div>
                    <span className="text-text-dim">Reportó: </span>
                    <span className="text-text-primary">
                      {averia.creado_por_nombre || "—"}
                    </span>
                  </div>
                  <div className="col-span-2">
                    <span className="text-text-dim">Fecha: </span>
                    <span className="text-text-primary">
                      {formatDate(averia.fecha_reporte)}
                    </span>
                  </div>
                  {averia.descripcion && (
                    <div className="col-span-2">
                      <span className="text-text-dim">Descripción: </span>
                      <span className="text-text-primary">
                        {averia.descripcion}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="flex items-center justify-between mt-4 px-1">
        <p className="text-sm text-text-dim">
          Página {page} de {totalPages}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-text-muted
              bg-bg-elevated rounded-lg hover:bg-bg-hover hover:text-text-primary
              disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-bg-elevated disabled:hover:text-text-muted
              transition-all"
            aria-label="Anterior"
          >
            <ChevronLeft className="w-4 h-4" />
            Anterior
          </button>
          <button
            type="button"
            onClick={() => onPageChange(page + 1)}
            disabled={page >= totalPages}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-text-muted
              bg-bg-elevated rounded-lg hover:bg-bg-hover hover:text-text-primary
              disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-bg-elevated disabled:hover:text-text-muted
              transition-all"
            aria-label="Siguiente"
          >
            Siguiente
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
}
