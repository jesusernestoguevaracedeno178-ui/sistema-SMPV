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
    <tr className="border-b border-white/5">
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
        <h2 className="text-lg font-semibold text-white/80 mb-4">
          Registros Diarios
        </h2>
        <div className="overflow-x-auto rounded-xl border border-white/5">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/5 bg-white/[0.02]">
                {COLUMNS.map((col) => (
                  <th
                    key={col.key}
                    className="px-3 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider"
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
      <h2 className="text-lg font-semibold text-white/80 mb-4">
        Registros Diarios
      </h2>

      {records.length === 0 ? (
        <div className="glass-card p-12 flex flex-col items-center justify-center text-center">
          <ClipboardList className="w-12 h-12 text-white/10 mb-4" />
          <p className="text-lg font-medium text-white/50">
            No hay registros diarios
          </p>
          <p className="text-sm text-white/30 mt-1">
            Registra la primera lectura de kilometraje y combustible.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-white/5">
          <table className="w-full text-sm" data-testid="daily-records-table">
            <thead>
              <tr className="border-b border-white/5 bg-white/[0.02]">
                {COLUMNS.map((col) => (
                  <th
                    key={col.key}
                    className="px-3 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider"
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
                  className="border-b border-white/5 hover:bg-white/[0.02] transition-colors"
                >
                  <td className="px-3 py-3 text-white/70">
                    {formatDate(record.fecha)}
                  </td>
                  <td className="px-3 py-3 font-medium text-white">
                    {record.km_lectura.toLocaleString()}
                  </td>
                  <td className="px-3 py-3 text-white/70">
                    {record.litros_combustible.toLocaleString()} L
                  </td>
                  <td className="px-3 py-3 text-white/60 text-xs">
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
      )}
    </section>
  );
}
