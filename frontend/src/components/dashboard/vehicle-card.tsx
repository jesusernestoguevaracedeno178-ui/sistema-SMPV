"use client";

import type { VehicleSummary } from "@/lib/dashboard/types";
import { Truck } from "lucide-react";

export interface VehicleCardProps {
  vehicle: VehicleSummary;
}

const statusConfig: Record<string, { label: string; borderClass: string; dotClass: string; badgeClass: string }> = {
  activo: {
    label: "Activo",
    borderClass: "border-l-green-500",
    dotClass: "bg-green-500",
    badgeClass: "bg-green-500/15 text-green-400",
  },
  en_taller: {
    label: "En taller",
    borderClass: "border-l-amber-500",
    dotClass: "bg-amber-500",
    badgeClass: "bg-amber-500/15 text-amber-400",
  },
  fuera_de_servicio: {
    label: "Fuera de servicio",
    borderClass: "border-l-red-500",
    dotClass: "bg-red-500",
    badgeClass: "bg-red-500/15 text-red-400",
  },
};

function formatDate(dateStr: string | null): string {
  if (!dateStr) return "Sin fecha";
  const date = new Date(dateStr);
  return date.toLocaleDateString("es-AR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function VehicleCard({ vehicle }: VehicleCardProps) {
  const status = statusConfig[vehicle.status] || {
    label: vehicle.status,
    borderClass: "border-l-gray-500",
    dotClass: "bg-gray-500",
    badgeClass: "bg-gray-500/15 text-gray-400",
  };

  return (
    <div
      data-testid={`vehicle-card-${vehicle.id}`}
      className={`glass-card p-4 border-l-4 ${status.borderClass} hover:border-border transition-all duration-300`}
    >
      <div className="flex items-center gap-3 mb-3">
        <div className="p-2 rounded-lg bg-bg-elevated">
          <Truck className="w-5 h-5 text-text-dim" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-base font-bold text-text-primary truncate tabular-nums">
            {vehicle.plate}
          </p>
          <p className="text-xs text-text-dim truncate">{vehicle.model || "Sin modelo"}</p>
        </div>
        <span className={`flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full ${status.badgeClass}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${status.dotClass}`} />
          {status.label}
        </span>
      </div>

      <div className="space-y-2">
        <div className="flex justify-between text-xs text-text-dim">
          <span>Próximo mantenimiento</span>
          <span className="text-text-muted font-medium">
            {formatDate(vehicle.nextMaintenance ?? null)}
          </span>
        </div>
        <div className="w-full h-1.5 rounded-full bg-bg-elevated overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-blue-500 transition-all duration-500"
            style={{ width: "65%" }}
          />
        </div>
      </div>
    </div>
  );
}
