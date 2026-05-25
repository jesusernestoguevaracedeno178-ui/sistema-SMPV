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
  { key: "alerta", label: "Alerta" },
  { key: "observaciones", label: "Observaciones" },
  { key: "fecha", label: "Fecha Mantenimiento" },
  { key: "solicitud", label: "Solicitud" },
  { key: "tecnico", label: "Técnico" },
];

function SkeletonRow() {
  return (
    <tr className="border-b border-white/5">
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
              <tr className="border-b border-white/5">
                {COLUMNS.map((col) => (
                  <th
                    key={col.key}
                    className={`px-3 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider ${col.className || ""}`}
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
          <FileText className="w-12 h-12 text-white/10 mb-4" />
          <p className="text-lg font-medium text-white/50">
            No hay informes de mantenimiento
          </p>
          <p className="text-sm text-white/30 mt-1">
            Los informes de mantenimiento aparecerán aquí una vez que sean
            creados desde una alerta preventiva.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="mb-8">
      <div className="overflow-x-auto rounded-xl border border-white/5">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/5 bg-white/[0.02]">
              {COLUMNS.map((col) => (
                <th
                  key={col.key}
                  className={`px-3 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider ${col.className || ""}`}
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
                className={`border-b border-white/5 hover:bg-white/[0.02] transition-colors ${
                  selectedId === informe.id ? "bg-white/[0.04]" : ""
                }`}
                style={onRowSelect ? { cursor: "pointer" } : undefined}
              >
                <td className="px-3 py-3 text-white/60 font-mono">
                  #{informe.id}
                </td>
                <td className="px-3 py-3">
                  <span className="text-white/70 font-mono text-xs">
                    #{informe.alerta_preventiva}
                  </span>
                </td>
                <td className="px-3 py-3 text-white/70 max-w-xs truncate">
                  {informe.observaciones || "—"}
                </td>
                <td className="px-3 py-3 text-white/70">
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
                    <span className="text-white/20">—</span>
                  )}
                </td>
                <td className="px-3 py-3">
                  <div className="text-white font-medium">
                    {informe.tecnico.username}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between mt-4 px-1">
        <p className="text-sm text-white/40">
          Página {page} de {totalPages}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-white/60
              bg-white/5 rounded-lg hover:bg-white/10 hover:text-white
              disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-white/5 disabled:hover:text-white/60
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
            className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-white/60
              bg-white/5 rounded-lg hover:bg-white/10 hover:text-white
              disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-white/5 disabled:hover:text-white/60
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
