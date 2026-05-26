"use client";

import { KpiCard } from "./kpi-card";
import type { KpiData } from "@/lib/dashboard/types";

export interface KpiCardsGridProps {
  kpi?: KpiData;
  loading?: boolean;
}

function SkeletonCard() {
  return (
    <div className="glass-card p-5">
      <div className="flex items-start justify-between mb-4">
        <div className="space-y-2 flex-1">
          <div className="skeleton h-3 w-24" />
          <div className="skeleton h-8 w-16" />
        </div>
        <div className="skeleton h-10 w-10 rounded-lg" />
      </div>
      <div className="skeleton h-2 w-32" />
    </div>
  );
}

export function KpiCardsGrid({ kpi, loading }: KpiCardsGridProps) {
  if (loading) {
    return (
      <section className="mb-8">
        <h2 className="text-lg font-semibold text-text-primary mb-4">Indicadores Clave</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4" data-testid="kpi-grid-loading">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      </section>
    );
  }

  if (!kpi) return null;

  const cards = [
    {
      label: "Vehículos Activos",
      value: kpi.totalVehicles,
      icon: "Truck",
      color: "cyan" as const,
      trend: { direction: "up" as const, value: "3%" },
      sparkline: [0.3, 0.5, 0.4, 0.7, 0.6, 0.8],
    },
    {
      label: "Mantenimientos Pendientes",
      value: kpi.pendingMaintenance,
      icon: "Wrench",
      color: "amber" as const,
      trend: { direction: "down" as const, value: "8%" },
      sparkline: [0.7, 0.6, 0.5, 0.4, 0.3, 0.2],
    },
    {
      label: "Alertas Activas",
      value: kpi.activeAlerts,
      icon: "Bell",
      color: "rose" as const,
      trend: { direction: "up" as const, value: "2%" },
      sparkline: [0.2, 0.3, 0.4, 0.3, 0.5, 0.6],
    },
    {
      label: "Finalizados Este Mes",
      value: kpi.completedMaintenance,
      icon: "CheckCircle2",
      color: "emerald" as const,
      trend: { direction: "up" as const, value: "15%" },
      sparkline: [0.3, 0.4, 0.5, 0.6, 0.7, 0.9],
    },
  ];

  return (
    <section className="mb-8">
      <h2 className="text-lg font-semibold text-text-primary mb-4">Indicadores Clave</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4" data-testid="kpi-grid">
        {cards.map((card) => (
          <KpiCard key={card.label} {...card} />
        ))}
      </div>
    </section>
  );
}
