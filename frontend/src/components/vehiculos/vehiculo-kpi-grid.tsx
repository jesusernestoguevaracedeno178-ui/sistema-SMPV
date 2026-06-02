"use client";

import { memo } from "react";
import { KpiCard } from "@/components/dashboard/kpi-card";
import type { VehicleKpi } from "@/lib/vehiculos/types";

export interface VehiculoKpiGridProps {
  kpi?: VehicleKpi;
  initialLoading: boolean;
}

function SkeletonCard() {
  return (
    <div className="glass-card p-5">
      <div className="flex items-start justify-between mb-4">
        <div className="space-y-2 flex-1">
          <div className="skeleton h-3 w-28" />
          <div className="skeleton h-8 w-16" />
        </div>
        <div className="skeleton h-10 w-10 rounded-lg" />
      </div>
      <div className="skeleton h-2 w-32" />
    </div>
  );
}

const cardConfig: {
  key: keyof VehicleKpi;
  label: string;
  icon: string;
  color: "cyan" | "amber" | "rose" | "emerald" | "violet" | "orange";
  valueSuffix?: string;
}[] = [
  {
    key: "vehiculosActivos",
    label: "Vehículos Activos",
    icon: "Truck",
    color: "cyan",
  },
  {
    key: "enMantenimiento",
    label: "En Mantenimiento",
    icon: "Wrench",
    color: "amber",
  },
  {
    key: "fueraDeServicio",
    label: "Fuera de Servicio",
    icon: "CheckCircle2",
    color: "rose",
  },
  {
    key: "disponibilidadOperativa",
    label: "Disponibilidad Operativa",
    icon: "Bell",
    color: "emerald",
    valueSuffix: "%",
  },
  {
    key: "consumoPromedio",
    label: "Consumo Promedio (L/100km)",
    icon: "Fuel",
    color: "violet",
  },
  {
    key: "proximosMantenimientos",
    label: "Próximos Mantenimientos",
    icon: "Bell",
    color: "orange",
  },
];

export const VehiculoKpiGrid = memo(function VehiculoKpiGrid({ kpi, initialLoading }: VehiculoKpiGridProps) {
  if (initialLoading) {
    return (
      <section className="mb-8">
        <h2 className="text-lg font-semibold text-text-primary mb-4">
          Resumen de Flota
        </h2>
        <div
          data-testid="vehiculo-kpi-grid-loading"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      </section>
    );
  }

  const safeKpi: VehicleKpi = kpi ?? {
    vehiculosActivos: 0,
    enMantenimiento: 0,
    fueraDeServicio: 0,
    disponibilidadOperativa: 0,
    consumoPromedio: 0,
    proximosMantenimientos: 0,
  };

  return (
    <section className="mb-8">
      <h2 className="text-lg font-semibold text-text-primary mb-4">
        Resumen de Flota
      </h2>
      <div
        data-testid="vehiculo-kpi-grid"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
      >
        {cardConfig.map((cfg) => {
          const value = safeKpi[cfg.key];
          return (
            <KpiCard
              key={cfg.key}
              label={cfg.label}
              value={value}
              icon={cfg.icon}
              color={cfg.color}
              suffix={cfg.valueSuffix}
            />
          );
        })}
      </div>
    </section>
  );
});
