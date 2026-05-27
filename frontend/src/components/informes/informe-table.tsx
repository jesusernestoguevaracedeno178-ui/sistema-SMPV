"use client";

import { FileText, ChevronLeft, ChevronRight } from "lucide-react";
import type { Informe } from "@/lib/informes/types";
import type { SolicitudEstado } from "@/lib/solicitudes/types";
import { ESTADO_COLORS, ESTADO_LABELS } from "@/lib/solicitudes/types";

export interface InformeTableProps {
  informes: Informe[];
  loading: boolean;
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  selectedId?: number | null;
  onRowSelect?: (id: number) => void;
}

interface ColumnDef {
  key: string;
  label: string;
  className?: string;
}

const COLUMNS: ColumnDef[] = [
  { key: "id", label: "ID", className: "w-16" },
  { key: "vehiculo", label: "Vehículo" },
  { key: "alerta", label: "Alerta" },
  { key: "observaciones", label: "Observaciones" },
  { key: "fecha", label: "Fecha Mantenimiento" },
  { key: "solicitud", label: "Solicitud" },
  { key: "tecnico", label: "Técnico" },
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

export function InformeTable({
  informes,
  loading,
  page,
  totalPages,
  onPageChange,
  selectedId,
  onRowSelect,
}: InformeTableProps) {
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

  if (informes.length === 0) {
    return (
      <section className="mb-8">
        <div className="glass-card p-12 flex flex-col items-center justify-center text-center">
          <FileText className="w-12 h-12 text-text-dim mb-4" />
          <p className="text-lg font-medium text-text-muted">
            No hay informes de mantenimiento
          </p>
          <p className="text-sm text-text-dim mt-1">
            Los informes de mantenimiento aparecerán aquí una vez que sean
            creados desde una alerta preventiva.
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
                  className={`px-3 py-3 text-left text-xs font-medium text-text-dim uppercase tracking-wider ${col.className || ""}`}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {informes.map((informe) => (
              <tr
                key={informe.id}
                onClick={() => onRowSelect?.(informe.id)}
                className={`border-b border-border-subtle hover:bg-bg-elevated transition-colors ${
                  selectedId === informe.id ? "bg-bg-elevated" : ""
                }`}
                style={onRowSelect ? { cursor: "pointer" } : undefined}
              >
                <td className="px-3 py-3 text-text-muted font-mono">
                  #{informe.id}
                </td>
                <td className="px-3 py-3">
                  {informe.vehiculo_matricula ? (
                    <>
                      <div className="font-medium text-text-primary">
                        {informe.vehiculo_matricula}
                      </div>
                      <div className="text-xs text-text-muted">
                        {informe.vehiculo_modelo || "—"}
                      </div>
                    </>
                  ) : (
                    <span className="text-text-dim">—</span>
                  )}
                </td>
                <td className="px-3 py-3">
                  <span className="text-text-primary font-mono text-xs">
                    #{informe.alerta_preventiva}
                  </span>
                </td>
                <td className="px-3 py-3 text-text-primary max-w-xs truncate">
                  {informe.observaciones || "—"}
                </td>
                <td className="px-3 py-3 text-text-primary">
                  {informe.fecha_mantenimiento}
                </td>
                <td className="px-3 py-3">
                  {informe.solicitud_extraccion ? (
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                        ESTADO_COLORS[informe.solicitud_extraccion.estado as SolicitudEstado] || ESTADO_COLORS.pendiente
                      }`}
                    >
                      {ESTADO_LABELS[informe.solicitud_extraccion.estado as SolicitudEstado] || informe.solicitud_extraccion.estado}
                    </span>
                  ) : (
                    <span className="text-text-dim">—</span>
                  )}
                </td>
                <td className="px-3 py-3">
                  <div className="text-text-primary font-medium">
                    {informe.tecnico.username}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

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
