"use client";

import { ChevronLeft, ChevronRight, ClipboardList } from "lucide-react";
import type { DailyRecord } from "@/lib/vehiculos/types";

export interface RegistroDiarioListProps {
  records: DailyRecord[];
  loading: boolean;
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

const COLUMNS = [
  { key: "fecha", label: "Fecha" },
  { key: "km_lectura", label: "Kilometraje (km)" },
  { key: "litros_combustible", label: "Litros" },
  { key: "created_by_name", label: "Registrado por" },
];

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("es-AR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso;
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

export function RegistroDiarioList({
  records,
  loading,
  page,
  totalPages,
  onPageChange,
}: RegistroDiarioListProps) {
  if (loading) {
    return (
      <section className="mb-8" data-testid="registro-diario-list">
        <h2 className="text-lg font-semibold text-text-primary mb-4">
          Registros Diarios
        </h2>
        <div className="overflow-x-auto rounded-xl border border-border-subtle">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border-subtle bg-bg-elevated">
                {COLUMNS.map((col) => (
                  <th
                    key={col.key}
                    className="px-3 py-3 text-left text-xs font-medium text-text-dim uppercase tracking-wider"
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

  return (
    <section className="mb-8" data-testid="registro-diario-list">
      <h2 className="text-lg font-semibold text-text-primary mb-4">
        Registros Diarios
      </h2>

      {records.length === 0 ? (
        <div className="glass-card p-12 flex flex-col items-center justify-center text-center">
          <ClipboardList className="w-12 h-12 text-text-dim mb-4" />
          <p className="text-lg font-medium text-text-muted">
            No hay registros diarios
          </p>
          <p className="text-sm text-text-dim mt-1">
            Registra la primera lectura de kilometraje y combustible.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border-subtle">
          <table className="w-full text-sm" data-testid="daily-records-table">
            <thead>
              <tr className="border-b border-border-subtle bg-bg-elevated">
                {COLUMNS.map((col) => (
                  <th
                    key={col.key}
                    className="px-3 py-3 text-left text-xs font-medium text-text-dim uppercase tracking-wider"
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {records.map((record) => (
                <tr
                  key={record.id}
                  className="border-b border-border-subtle hover:bg-bg-elevated transition-colors"
                >
                  <td className="px-3 py-3 text-text-primary">
                    {formatDate(record.fecha)}
                  </td>
                  <td className="px-3 py-3 font-medium text-text-primary">
                    {record.km_lectura.toLocaleString()}
                  </td>
                  <td className="px-3 py-3 text-text-primary">
                    {record.litros_combustible.toLocaleString()} L
                  </td>
                  <td className="px-3 py-3 text-text-muted text-xs">
                    {record.created_by_name || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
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
      )}
    </section>
  );
}
