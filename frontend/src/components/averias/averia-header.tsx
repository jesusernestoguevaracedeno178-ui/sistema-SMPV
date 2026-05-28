"use client";

import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth/context";
import { useRouter } from "next/navigation";
import type { AveriaStatus, NivelUrgencia } from "@/lib/averias/types";

export interface AveriaHeaderProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  statusFilter: AveriaStatus | "todos";
  onStatusFilterChange: (value: AveriaStatus | "todos") => void;
  urgenciaFilter: NivelUrgencia | "todos";
  onUrgenciaFilterChange: (value: NivelUrgencia | "todos") => void;
  onCreate?: () => void;
}

const STATUS_OPTIONS: { value: AveriaStatus | "todos"; label: string }[] = [
  { value: "todos", label: "Todos" },
  { value: "reportada", label: "Reportada" },
  { value: "en_proceso", label: "En Proceso" },
  { value: "resuelta", label: "Resuelta" },
];

const URGENCIA_OPTIONS: { value: NivelUrgencia | "todos"; label: string }[] = [
  { value: "todos", label: "Todas" },
  { value: "baja", label: "Baja" },
  { value: "media", label: "Media" },
  { value: "alta", label: "Alta" },
  { value: "critica", label: "Crítica" },
];

export function AveriaHeader({
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  urgenciaFilter,
  onUrgenciaFilterChange,
  onCreate,
}: AveriaHeaderProps) {
  const { user } = useAuth();
  const canCreate =
    user?.rol === "director" ||
    user?.rol === "tecnico" ||
    user?.rol === "operador";
  const router = useRouter();

  const handleReportarClick = () => {
    if (onCreate) {
      onCreate();
    } else {
      router.push("/flota/reportes-averias/nuevo");
    }
  };

  return (
    <header className="mb-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-text-primary">
          Reportes de Averías
        </h1>
        <p className="text-sm text-text-muted mt-1">
          Gestiona los reportes de averías de la flota, realiza seguimiento y
          actualiza su estado.
        </p>
      </div>

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center flex-1 max-w-2xl">
          <div className="flex-1">
            <Input
              label=""
              id="search-averia"
              placeholder="Buscar por descripción o matrícula..."
              variant="premium"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              aria-label="Buscar averías"
              leftIcon={<Search className="h-4 w-4" />}
            />
          </div>

          <select
            aria-label="Estado"
            value={statusFilter}
            onChange={(e) =>
              onStatusFilterChange(e.target.value as AveriaStatus | "todos")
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

          <select
            aria-label="Urgencia"
            value={urgenciaFilter}
            onChange={(e) =>
              onUrgenciaFilterChange(e.target.value as NivelUrgencia | "todos")
            }
            className="rounded-xl bg-bg-elevated backdrop-blur-xl border border-border text-text-primary px-4 py-3 text-sm
              focus:ring-2 focus:ring-blue-400/60 focus:border-blue-500/30 focus:outline-none
              hover:border-border transition-all duration-300
              [&>option]:bg-[#0d111f] [&>option]:text-text-primary"
          >
            {URGENCIA_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canCreate && (
            <Button variant="gradient" onClick={handleReportarClick}>
              Reportar Avería
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
