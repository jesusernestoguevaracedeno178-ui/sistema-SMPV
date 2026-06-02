"use client";

import { memo } from "react";
import { Search, Loader } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth/context";
import { useRouter } from "next/navigation";
import type { VehicleStatus } from "@/lib/vehiculos/types";

export interface VehiculoHeaderProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  statusFilter: VehicleStatus | "todos";
  onStatusFilterChange: (value: VehicleStatus | "todos") => void;
  searching?: boolean;
  onCreate?: () => void;
  onExport?: () => void;
  onToggleFilters?: () => void;
  showAdvancedFilters?: boolean;
}

const STATUS_OPTIONS: { value: VehicleStatus | "todos"; label: string }[] = [
  { value: "todos", label: "Todos" },
  { value: "activo", label: "Activo" },
  { value: "en_taller", label: "En taller" },
  { value: "fuera_de_servicio", label: "Fuera de servicio" },
];

export const VehiculoHeader = memo(function VehiculoHeader({
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  searching = false,
  onCreate,
  onExport,
  onToggleFilters,
  showAdvancedFilters = false,
}: VehiculoHeaderProps) {
  const { user } = useAuth();
  const canCreate = user?.rol === "director" || user?.rol === "operador";
  const router = useRouter();

  const handleRegistrarClick = () => {
    if (onCreate) {
      onCreate();
    } else {
      router.push("/flota/vehiculos/nuevo");
    }
  };

  return (
    <header className="mb-8">
      {/* Title + Description */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-text-primary">Gestión de Vehículos</h1>
        <p className="text-sm text-text-muted mt-1">
          Gestiona tu flota de vehículos, revisa su estado, mantenimiento y
          disponibilidad.
        </p>
      </div>

      {/* Search + Filter + Actions */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        {/* Search + Filter */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center flex-1 max-w-2xl">
          <div className="flex-1">
            <Input
              label=""
              id="search-vehiculo"
              placeholder="Buscar por placa o modelo..."
              variant="premium"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              aria-label="Buscar vehículos"
              leftIcon={<Search className="h-4 w-4" />}
              rightIcon={
                searching ? (
                  <span data-testid="searching-indicator">
                    <Loader className="h-4 w-4 animate-spin text-blue-300/70" />
                  </span>
                ) : undefined
              }
            />
          </div>

          <select
            aria-label="Estado"
            value={statusFilter}
            onChange={(e) =>
              onStatusFilterChange(
                e.target.value as VehicleStatus | "todos",
              )
            }
            className="rounded-xl bg-bg-elevated backdrop-blur-xl border border-border text-text-primary px-4 py-3 text-sm
              focus:ring-2 focus:ring-blue-400/60 focus:border-blue-500/30 focus:outline-none
              hover:border-border transition-all duration-300
              [&>option]:bg-[#0d111f] [&>option]:text-text-primary"
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {canCreate && (
            <Button variant="gradient" onClick={handleRegistrarClick}>
              Registrar Vehículo
            </Button>
          )}
          <Button variant="secondary" onClick={onExport}>Exportar</Button>
          <Button
            variant="ghost"
            onClick={onToggleFilters}
            data-active={showAdvancedFilters}
          >
            Filtros
          </Button>
          <Button variant="ghost" onClick={() => window.print()}>
            Generar Reporte
          </Button>
        </div>
      </div>
    </header>
  );
});
