"use client";

import { AlertTriangle, ChevronLeft, ChevronRight } from "lucide-react";
import { TipoAlertaBadge } from "./tipo-alerta-badge";
import { EstadoBadge } from "./estado-badge";
import type { Alerta } from "@/lib/alertas/types";

export interface AlertaTableProps {
  alertas: Alerta[];
  loading: boolean;
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

interface ColumnDef {
  key: string;
  label: string;
  className?: string;
}

const COLUMNS: ColumnDef[] = [
  { key: "id", label: "ID", className: "w-16" },
  { key: "vehiculo", label: "Vehículo" },
  { key: "tipo", label: "Tipo" },
  { key: "estado", label: "Estado" },
  { key: "detalle", label: "Detalle" },
];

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

export function AlertaTable({
  alertas,
  loading,
  page,
  totalPages,
  onPageChange,
}: AlertaTableProps) {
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
                    className={`px-3 py-3 text-left text-xs font-medium text-text-muted uppercase tracking-wider ${col.className || ""}`}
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

  if (alertas.length === 0) {
    return (
      <section className="mb-8">
        <div className="glass-card p-12 flex flex-col items-center justify-center text-center">
          <AlertTriangle className="w-12 h-12 text-text-dim mb-4" />
          <p className="text-lg font-medium text-text-muted">
            No hay alertas preventivas
          </p>
          <p className="text-sm text-text-dim mt-1">
            Las alertas preventivas aparecerán aquí una vez que sean generadas.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="mb-8">
      <div className="overflow-x-auto rounded-xl border border-border-subtle">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border-subtle bg-bg-elevated">
              {COLUMNS.map((col) => (
                <th
                  key={col.key}
                  className={`px-3 py-3 text-left text-xs font-medium text-text-muted uppercase tracking-wider ${col.className || ""}`}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {alertas.map((alerta) => (
              <tr
                key={alerta.id}
                className="border-b border-border-subtle hover:bg-bg-elevated transition-colors"
              >
                <td className="px-3 py-3 text-text-primary/60">{alerta.id}</td>
                <td className="px-3 py-3">
                  <div className="font-medium text-text-primary">
                    {alerta.vehiculo_matricula}
                  </div>
                  <div className="text-xs text-text-muted">
                    {alerta.vehiculo_modelo}
                  </div>
                </td>
                <td className="px-3 py-3">
                  <TipoAlertaBadge tipo={alerta.tipo_alerta} />
                </td>
                <td className="px-3 py-3">
                  <EstadoBadge estado={alerta.estado} />
                </td>
                <td className="px-3 py-3 text-text-primary/70 max-w-xs truncate">
                  {alerta.detalle || "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between mt-4 px-1">
        <p className="text-sm text-text-muted">
          Página {page} de {totalPages}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-text-primary/60
              bg-bg-elevated rounded-lg hover:bg-bg-hover hover:text-text-primary
              disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-bg-elevated disabled:hover:text-text-primary/60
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
            className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-text-primary/60
              bg-bg-elevated rounded-lg hover:bg-bg-hover hover:text-text-primary
              disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-bg-elevated disabled:hover:text-text-primary/60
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
