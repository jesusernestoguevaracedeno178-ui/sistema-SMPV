"use client";

import type { GlobalIndicators } from "@/lib/dashboard/types";
import { Clock, Wrench, CheckCircle } from "lucide-react";

export interface ReliabilityCardsProps {
  data: GlobalIndicators | null;
  loading: boolean;
}

function formatValue(value: string | number | null): string {
  if (value === null || value === undefined) return "—";
  const num = typeof value === "string" ? Number.parseFloat(value) : value;
  if (Number.isNaN(num)) return "—";
  return num.toLocaleString("es-AR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function SkeletonCard() {
  return (
    <div className="glass-card p-5">
      <div className="flex items-start justify-between mb-4">
        <div className="space-y-2 flex-1">
          <div className="skeleton h-3 w-24" />
          <div className="skeleton h-8 w-20" />
        </div>
        <div className="skeleton h-10 w-10 rounded-lg" />
      </div>
    </div>
  );
}

export function ReliabilityCards({ data, loading }: ReliabilityCardsProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>
    );
  }

  if (!data) return null;

  const cards = [
    {
      label: "MTBF Global",
      value: formatValue(data.mtbf),
      icon: Clock,
      color: "text-accent-cyan",
      bgColor: "bg-cyan-500/10",
    },
    {
      label: "MTTR Global",
      value: formatValue(data.mttr),
      icon: Wrench,
      color: "text-amber-400",
      bgColor: "bg-amber-500/10",
    },
    {
      label: "Disponibilidad Global",
      value: `${data.disponibilidad.toLocaleString("es-AR", {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      })}%`,
      icon: CheckCircle,
      color: "text-emerald-400",
      bgColor: "bg-emerald-500/10",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
      {cards.map((card) => {
        const IconComponent = card.icon;
        return (
          <div
            key={card.label}
            data-testid={`reliability-card-${card.label.toLowerCase().replace(/\s+/g, "-")}`}
            className="glass-card p-5"
          >
            <div className="flex items-start justify-between">
              <div className="space-y-1 flex-1 min-w-0">
                <p className="text-sm text-text-muted font-medium truncate">{card.label}</p>
                <p className="text-3xl font-bold text-text-primary tabular-nums">
                  {card.value}
                </p>
              </div>
              <div className={`p-2.5 rounded-lg ${card.bgColor}`}>
                <IconComponent className={`w-5 h-5 ${card.color}`} />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
