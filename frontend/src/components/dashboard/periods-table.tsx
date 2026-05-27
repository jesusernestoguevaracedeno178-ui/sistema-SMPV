"use client";

import type { PeriodKpi } from "@/lib/dashboard/types";

export interface PeriodsTableProps {
  periods: PeriodKpi[];
  loading: boolean;
}

function formatKpiValue(value: string | number | null): string {
  if (value === null || value === undefined) return "—";
  const num = typeof value === "string" ? Number.parseFloat(value) : value;
  if (Number.isNaN(num)) return "—";
  return num.toLocaleString("es-AR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatDisponibilidad(value: number): string {
  return `${value.toLocaleString("es-AR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })}%`;
}

function SkeletonRows() {
  return (
    <>
      {[1, 2, 3].map((i) => (
        <tr key={i} className="border-b border-border-subtle last:border-0">
          <td className="px-4 py-3"><div className="skeleton h-4 w-24" /></td>
          <td className="px-4 py-3"><div className="skeleton h-4 w-16" /></td>
          <td className="px-4 py-3"><div className="skeleton h-4 w-16" /></td>
          <td className="px-4 py-3"><div className="skeleton h-4 w-16" /></td>
        </tr>
      ))}
    </>
  );
}

export function PeriodsTable({ periods, loading }: PeriodsTableProps) {
  if (loading) {
    return (
      <section className="mb-6">
        <h2 className="text-lg font-semibold text-text-primary mb-4">Confiabilidad por Periodo</h2>
        <div className="glass-card overflow-x-auto">
          <table className="w-full min-w-[400px]">
            <thead>
              <tr className="border-b border-border-subtle">
                <th className="text-left text-xs font-medium text-text-dim px-4 py-3 whitespace-nowrap">Periodo</th>
                <th className="text-left text-xs font-medium text-text-dim px-4 py-3 whitespace-nowrap">MTBF (h)</th>
                <th className="text-left text-xs font-medium text-text-dim px-4 py-3 whitespace-nowrap">MTTR (h)</th>
                <th className="text-left text-xs font-medium text-text-dim px-4 py-3 whitespace-nowrap">Disponibilidad (%)</th>
              </tr>
            </thead>
            <tbody>
              <SkeletonRows />
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  return (
    <section className="mb-6">
      <h2 className="text-lg font-semibold text-text-primary mb-4">Confiabilidad por Periodo</h2>
      <div className="glass-card overflow-x-auto">
        <table className="w-full min-w-[400px]">
          <thead>
            <tr className="border-b border-border-subtle">
              <th className="text-left text-xs font-medium text-text-dim px-4 py-3 whitespace-nowrap">Periodo</th>
              <th className="text-left text-xs font-medium text-text-dim px-4 py-3 whitespace-nowrap">MTBF (h)</th>
              <th className="text-left text-xs font-medium text-text-dim px-4 py-3 whitespace-nowrap">MTTR (h)</th>
              <th className="text-left text-xs font-medium text-text-dim px-4 py-3 whitespace-nowrap">Disponibilidad (%)</th>
            </tr>
          </thead>
          <tbody>
            {periods.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-text-dim text-sm">
                  No hay registros de mantenimiento. Agrega algunos desde el módulo de registro.
                </td>
              </tr>
            ) : (
              periods.map((period, index) => (
                <tr
                  key={period.nombre}
                  className={`border-b border-border-subtle last:border-0 ${index % 2 === 1 ? "bg-bg-elevated/50" : ""}`}
                >
                  <td className="px-4 py-3 text-sm text-text-primary font-medium">{period.nombre}</td>
                  <td className="px-4 py-3 text-sm text-text-muted tabular-nums">
                    {formatKpiValue(period.mtbf)}
                  </td>
                  <td className="px-4 py-3 text-sm text-text-muted tabular-nums">
                    {formatKpiValue(period.mttr)}
                  </td>
                  <td className="px-4 py-3 text-sm text-text-muted tabular-nums">
                    {formatDisponibilidad(period.disponibilidad)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
