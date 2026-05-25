"use client";

import { Search } from "lucide-react";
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
}

const STATUS_OPTIONS: { value: VehicleStatus | "todos"; label: string }[] = [
  { value: "todos", label: "Todos" },
  { value: "activo", label: "Activo" },
  { value: "en_taller", label: "En taller" },
  { value: "fuera_de_servicio", label: "Fuera de servicio" },
];

export function VehiculoHeader({
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
}: VehiculoHeaderProps) {
  const { user } = useAuth();
  const canCreate = user?.rol === "director" || user?.rol === "operador";
  const router = useRouter();

  const handleRegistrarClick = () => {
    router.push("/vehiculos/nuevo");
  };

  return (
    <header className="mb-8">
      {/* Title + Description */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Gestión de Vehículos</h1>
        <p className="text-sm text-white/50 mt-1">
          Gestiona tu flota de vehículos, revisa su estado, mantenimiento y
          disponibilidad.
        </p>
      </div>

      {/* Search + Filter + Actions */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        {/* Search + Filter */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center flex-1 max-w-2xl">
          <div className="relative flex-1">
            <Input
              label=""
              id="search-vehiculo"
              placeholder="Buscar por placa o modelo..."
              variant="premium"
              leftIcon={<Search className="w-4 h-4 text-blue-300/50" />}
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              aria-label="Buscar vehículos"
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
            className="rounded-xl bg-white/5 backdrop-blur-xl border border-white/10 text-white px-4 py-3 text-sm
              focus:ring-2 focus:ring-blue-400/60 focus:border-blue-500/30 focus:outline-none
              hover:border-white/20 transition-all duration-300
              [&>option]:bg-[#0d111f] [&>option]:text-white"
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
          <Button variant="secondary">Exportar</Button>
          <Button variant="ghost">Filtros</Button>
          <Button variant="ghost">Generar Reporte</Button>
        </div>
      </div>
    </header>
  );
}
