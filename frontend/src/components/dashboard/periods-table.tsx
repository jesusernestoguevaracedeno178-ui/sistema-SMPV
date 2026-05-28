"use client";

import { useIsMobile } from "@/hooks/use-is-mobile";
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

function SkeletonPeriodCard() {
  return (
    <div className="glass-card p-4">
      <div className="skeleton h-4 w-24 mb-3" />
      <div className="grid grid-cols-2 gap-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="skeleton h-3 w-full rounded" />
        ))}
      </div>
    </div>
  );
}

function PeriodCard({ period }: { period: PeriodKpi }) {
  return (
    <div className="glass-card p-4 space-y-3">
      <p className="text-sm font-semibold text-text-primary">
        {period.nombre}
      </p>
      <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
        <div>
          <span className="text-text-dim">MTBF: </span>
          <span className="text-text-primary tabular-nums">
            {formatKpiValue(period.mtbf)}
          </span>
        </div>
        <div>
          <span className="text-text-dim">MTTR: </span>
          <span className="text-text-primary tabular-nums">
            {formatKpiValue(period.mttr)}
          </span>
        </div>
        <div>
          <span className="text-text-dim">Disponibilidad: </span>
          <span className="text-text-primary tabular-nums">
            {formatDisponibilidad(period.disponibilidad)}
          </span>
        </div>
      </div>
    </div>
  );
}

export function PeriodsTable({ periods, loading }: PeriodsTableProps) {
  const isMobile = useIsMobile();

  if (loading) {
    return (
      <section className="mb-6">
        <h2 className="text-lg font-semibold text-text-primary mb-4">Confiabilidad por Periodo</h2>
        {isMobile ? (
          <div
            className="grid grid-cols-1 gap-3"
            data-testid="periods-table-mobile"
          >
            {Array.from({ length: 3 }).map((_, i) => (
              <SkeletonPeriodCard key={i} />
            ))}
          </div>
        ) : (
          <div className="glass-card overflow-x-auto">
            <table className="w-full">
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
        )}
      </section>
    );
  }

  return (
    <section className="mb-6">
      <h2 className="text-lg font-semibold text-text-primary mb-4">Confiabilidad por Periodo</h2>
      {/* Desktop Table */}
      {!isMobile && (
        <div className="glass-card overflow-x-auto">
          <table className="w-full">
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
      )}

      {/* Mobile Card Grid */}
      {isMobile && (
        <div
          className="grid grid-cols-1 gap-3"
          data-testid="periods-table-mobile"
        >
          {periods.length === 0 ? (
            <div className="glass-card p-6 text-center text-text-dim text-sm">
              No hay registros de mantenimiento. Agrega algunos desde el módulo de registro.
            </div>
          ) : (
            periods.map((period) => (
              <PeriodCard key={period.nombre} period={period} />
            ))
          )}
        </div>
      )}
    </section>
  );
}
