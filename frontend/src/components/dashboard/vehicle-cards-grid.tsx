"use client";

import { VehicleCard } from "./vehicle-card";
import type { VehicleSummary } from "@/lib/dashboard/types";

export interface VehicleCardsGridProps {
  vehicles: VehicleSummary[];
  loading: boolean;
}

function SkeletonVehicleCard() {
  return (
    <div className="glass-card p-4">
      <div className="flex items-center gap-3 mb-3">
        <div className="skeleton h-10 w-10 rounded-lg" />
        <div className="space-y-1.5 flex-1">
          <div className="skeleton h-3.5 w-20" />
          <div className="skeleton h-2.5 w-14" />
        </div>
      </div>
      <div className="space-y-2">
        <div className="skeleton h-2 w-full" />
        <div className="skeleton h-2 w-3/4" />
      </div>
    </div>
  );
}

export function VehicleCardsGrid({ vehicles, loading }: VehicleCardsGridProps) {
  if (loading) {
    return (
      <section className="mb-8" data-testid="vehicle-grid-loading">
        <h2 className="text-lg font-semibold text-text-primary mb-4">Vehículos</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <SkeletonVehicleCard />
          <SkeletonVehicleCard />
          <SkeletonVehicleCard />
        </div>
      </section>
    );
  }

  if (!vehicles || vehicles.length === 0) {
    return (
      <section className="mb-8">
        <h2 className="text-lg font-semibold text-text-primary mb-4">Vehículos</h2>
        <div className="glass-card p-8 text-center">
          <p className="text-text-dim text-sm">No hay vehículos registrados</p>
        </div>
      </section>
    );
  }

  const displayVehicles = vehicles.slice(0, 6);

  return (
    <section className="mb-8">
        <h2 className="text-lg font-semibold text-text-primary mb-4">Vehículos</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" data-testid="vehicle-grid">
        {displayVehicles.map((vehicle) => (
          <VehicleCard key={vehicle.id} vehicle={vehicle} />
        ))}
      </div>
    </section>
  );
}
