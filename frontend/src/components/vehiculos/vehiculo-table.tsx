"use client";

import { useState, useEffect } from "react";
import {
  Eye,
  Pencil,
  Truck,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { EstadoBadge } from "./estado-badge";
import { DisponibilidadBadge } from "./disponibilidad-badge";
import type { Vehicle } from "@/lib/vehiculos/types";

export interface VehiculoTableProps {
  vehicles: Vehicle[];
  loading: boolean;
  sort: { key: string; direction: "asc" | "desc" } | null;
  onSort: (key: string) => void;
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onView?: (vehicle: Vehicle) => void;
  onEdit?: (vehicle: Vehicle) => void;
}

interface ColumnDef {
  key: string;
  label: string;
  sortable: boolean;
  className?: string;
}

const COLUMNS: ColumnDef[] = [
  { key: "imagen", label: "Imagen", sortable: false, className: "w-16" },
  { key: "id", label: "ID", sortable: true, className: "w-16" },
  { key: "plate", label: "Placa", sortable: true },
  { key: "brand", label: "Marca", sortable: true },
  { key: "model", label: "Modelo", sortable: true },
  { key: "year", label: "Año", sortable: true, className: "w-20" },
  { key: "type", label: "Tipo", sortable: true },
  { key: "status", label: "Estado", sortable: true },
  { key: "availability", label: "Disponibilidad", sortable: false },
  {
    key: "lastMaintenanceDate",
    label: "Último Mantenimiento",
    sortable: true,
  },
  {
    key: "nextMaintenance",
    label: "Próximo Mantenimiento",
    sortable: true,
  },
  { key: "fuelConsumption", label: "Consumo", sortable: true, className: "w-20" },
  { key: "acciones", label: "Acciones", sortable: false, className: "w-24" },
];

const TYPE_LABELS: Record<string, string> = {
  sedan: "Sedán",
  suv: "SUV",
  camioneta: "Camioneta",
  pickup: "Pickup",
  furgoneta: "Furgoneta",
};

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("es-AR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "—";
  }
}

function SortIcon({
  columnKey,
  currentSort,
}: {
  columnKey: string;
  currentSort: { key: string; direction: "asc" | "desc" } | null;
}) {
  if (currentSort?.key !== columnKey) {
    return <ArrowUpDown className="w-3.5 h-3.5 opacity-40 group-hover:opacity-70" />;
  }
  return currentSort.direction === "asc" ? (
    <ArrowUp className="w-3.5 h-3.5 text-blue-400" />
  ) : (
    <ArrowDown className="w-3.5 h-3.5 text-blue-400" />
  );
}

function SkeletonRow() {
  return (
    <tr className="border-b border-white/5">
      {COLUMNS.map((col) => (
        <td key={col.key} className="px-3 py-3">
          <div className="skeleton h-4 w-full rounded" />
        </td>
      ))}
    </tr>
  );
}

function SkeletonMobileCard() {
  return (
    <div className="glass-card p-4">
      <div className="flex items-center gap-3 mb-3">
        <div className="skeleton h-10 w-10 rounded-lg" />
        <div className="space-y-2 flex-1">
          <div className="skeleton h-4 w-24" />
          <div className="skeleton h-3 w-16" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="skeleton h-3 w-full rounded" />
        ))}
      </div>
    </div>
  );
}

function VehicleCard({
  vehicle,
  onView,
  onEdit,
}: {
  vehicle: Vehicle;
  onView?: (v: Vehicle) => void;
  onEdit?: (v: Vehicle) => void;
}) {
  return (
    <div className="glass-card p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-white/5">
            <Truck className="w-5 h-5 text-white/40" />
          </div>
          <div>
            <p className="text-sm font-semibold text-white">{vehicle.plate}</p>
            <p className="text-xs text-white/50">
              {vehicle.brand} {vehicle.model}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onView?.(vehicle)}
            className="p-1.5 rounded-lg hover:bg-white/10 text-white/40 hover:text-blue-400 transition-all"
            aria-label={`Ver ${vehicle.plate}`}
          >
            <Eye className="w-4 h-4" />
          </button>
          {onEdit && (
            <button
              type="button"
              onClick={() => onEdit(vehicle)}
              className="p-1.5 rounded-lg hover:bg-white/10 text-white/40 hover:text-amber-400 transition-all"
              aria-label={`Editar ${vehicle.plate}`}
            >
              <Pencil className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <EstadoBadge status={vehicle.status} />
        <DisponibilidadBadge disponible={vehicle.availability} />
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
        <div>
          <span className="text-white/40">Año: </span>
          <span className="text-white/70">{vehicle.year}</span>
        </div>
        <div>
          <span className="text-white/40">Tipo: </span>
          <span className="text-white/70">
            {TYPE_LABELS[vehicle.type] || vehicle.type}
          </span>
        </div>
        <div>
          <span className="text-white/40">Consumo: </span>
          <span className="text-white/70">
            {vehicle.fuelConsumption.toLocaleString()} L/100km
          </span>
        </div>
        <div>
          <span className="text-white/40">ID: </span>
          <span className="text-white/70">{vehicle.id}</span>
        </div>
        <div className="col-span-2">
          <span className="text-white/40">Próximo mantenimiento: </span>
          <span className="text-white/70">
            {formatDate(vehicle.nextMaintenance)}
          </span>
        </div>
      </div>
    </div>
  );
}

export function VehiculoTable({
  vehicles,
  loading,
  sort,
  onSort,
  page,
  totalPages,
  onPageChange,
  onView,
  onEdit,
}: VehiculoTableProps) {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mql = window.matchMedia("(max-width: 767px)");
    setIsMobile(mql.matches);
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mql.addEventListener("change", handler);
    return () => mql.removeEventListener("change", handler);
  }, []);

  if (loading) {
    return (
      <section className="mb-8">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/5">
                {COLUMNS.map((col) => (
                  <th
                    key={col.key}
                    className={`px-3 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider ${col.className || ""}`}
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: 5 }).map((_, i) => (
                <SkeletonRow key={i} />
              ))}
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  if (vehicles.length === 0) {
    return (
      <section className="mb-8">
        <div className="glass-card p-12 flex flex-col items-center justify-center text-center">
          <Truck className="w-12 h-12 text-white/10 mb-4" />
          <p className="text-lg font-medium text-white/50">
            No hay vehículos registrados
          </p>
          <p className="text-sm text-white/30 mt-1">
            Comienza registrando un nuevo vehículo en la flota.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="mb-8">
      {/* Desktop Table */}
      {!isMobile && (
        <div className="overflow-x-auto rounded-xl border border-white/5">
          <table className="w-full text-sm" data-testid="vehiculo-table-desktop">
            <thead>
              <tr className="border-b border-white/5 bg-white/[0.02]">
                {COLUMNS.map((col) => (
                  <th
                    key={col.key}
                    className={`px-3 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider ${
                      col.className || ""
                    } ${col.sortable ? "cursor-pointer select-none group" : ""}`}
                    onClick={() => col.sortable && onSort(col.key)}
                    aria-label={col.label}
                    role="columnheader"
                  >
                    <div className="flex items-center gap-1.5">
                      {col.label}
                      {col.sortable && (
                        <SortIcon columnKey={col.key} currentSort={sort} />
                      )}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {vehicles.map((vehicle) => (
                <tr
                  key={vehicle.id}
                  className="border-b border-white/5 hover:bg-white/[0.02] transition-colors"
                >
                  <td className="px-3 py-3">
                    <div className="p-1.5 rounded-lg bg-white/5 w-fit">
                      <Truck className="w-4 h-4 text-white/30" />
                    </div>
                  </td>
                  <td className="px-3 py-3 text-white/60">{vehicle.id}</td>
                  <td className="px-3 py-3 font-medium text-white">
                    {vehicle.plate}
                  </td>
                  <td className="px-3 py-3 text-white/70">{vehicle.brand}</td>
                  <td className="px-3 py-3 text-white/70">{vehicle.model}</td>
                  <td className="px-3 py-3 text-white/70">{vehicle.year}</td>
                  <td className="px-3 py-3 text-white/70">
                    {TYPE_LABELS[vehicle.type] || vehicle.type}
                  </td>
                  <td className="px-3 py-3">
                    <EstadoBadge status={vehicle.status} />
                  </td>
                  <td className="px-3 py-3">
                    <DisponibilidadBadge disponible={vehicle.availability} />
                  </td>
                  <td className="px-3 py-3 text-white/60 text-xs">
                    {formatDate(vehicle.lastMaintenanceDate)}
                  </td>
                  <td className="px-3 py-3 text-white/60 text-xs">
                    {formatDate(vehicle.nextMaintenance)}
                  </td>
                  <td className="px-3 py-3 text-white/70">
                    {vehicle.fuelConsumption.toLocaleString()}
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onView?.(vehicle)}
                        className="p-1.5 rounded-lg hover:bg-white/10 text-white/40 hover:text-blue-400 transition-all"
                        aria-label={`Ver ${vehicle.plate}`}
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      {onEdit && (
                        <button
                          type="button"
                          onClick={() => onEdit(vehicle)}
                          className="p-1.5 rounded-lg hover:bg-white/10 text-white/40 hover:text-amber-400 transition-all"
                          aria-label={`Editar ${vehicle.plate}`}
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Mobile Card Grid */}
      {isMobile && (
        <div
          className="grid grid-cols-1 gap-3"
          data-testid="vehiculo-table-mobile"
        >
          {vehicles.map((vehicle) => (
            <VehicleCard
              key={vehicle.id}
              vehicle={vehicle}
              onView={onView}
              onEdit={onEdit}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      <div className="flex items-center justify-between mt-4 px-1">
        <p className="text-sm text-white/40">
          Página {page} de {totalPages}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-white/60
              bg-white/5 rounded-lg hover:bg-white/10 hover:text-white
              disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-white/5 disabled:hover:text-white/60
              transition-all"
            aria-label="Anterior"
          >
            <ChevronLeft className="w-4 h-4" />
            Anterior
          </button>
          <button
            type="button"
            onClick={() => onPageChange(page + 1)}
            disabled={page >= totalPages}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-white/60
              bg-white/5 rounded-lg hover:bg-white/10 hover:text-white
              disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-white/5 disabled:hover:text-white/60
              transition-all"
            aria-label="Siguiente"
          >
            Siguiente
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
}
