"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Shell } from "@/components/dashboard/shell";
import { VehiculoHeader } from "@/components/vehiculos/vehiculo-header";
import { VehiculoKpiGrid } from "@/components/vehiculos/vehiculo-kpi-grid";
import { VehiculoTable } from "@/components/vehiculos/vehiculo-table";
import { VehiculoDetailModal } from "@/components/vehiculos/vehiculo-detail-modal";
import { useAuth } from "@/lib/auth/context";
import { canManage } from "@/components/auth/route-guard";
import { fetchVehiculos, fetchVehiculosKpi } from "@/lib/vehiculos/api";
import type { Vehicle, VehicleKpi, VehicleStatus } from "@/lib/vehiculos/types";
import type { NavItem } from "@/components/dashboard/sidebar";

const navItems: NavItem[] = [
  { label: "Dashboard", icon: "LayoutDashboard", href: "/" },
  { label: "Vehículos", icon: "Truck", href: "/vehiculos" },
  { label: "Mantenimientos", icon: "Wrench", href: "/mantenimientos" },
  { label: "Reportes de averías", icon: "AlertTriangle", href: "/reportes-averias" },
  { label: "Alertas preventivas", icon: "Bell", href: "/alertas" },
  { label: "Solicitudes de extracción", icon: "FileText", href: "/solicitudes" },
  { label: "Piezas y repuestos", icon: "Package", href: "/piezas" },
  { label: "Usuarios y roles", icon: "Users", href: "/usuarios" },
  { label: "Reportes", icon: "BarChart3", href: "/reportes" },
  { label: "Configuración", icon: "Settings", href: "/configuracion" },
];

function sortVehicles(
  vehicles: Vehicle[],
  sort: { key: string; direction: "asc" | "desc" } | null,
): Vehicle[] {
  if (!sort) return vehicles;
  const copy = [...vehicles];
  copy.sort((a, b) => {
    const aVal = a[sort.key as keyof Vehicle];
    const bVal = b[sort.key as keyof Vehicle];
    let cmp = 0;
    if (typeof aVal === "string" && typeof bVal === "string") {
      cmp = aVal.localeCompare(bVal);
    } else if (typeof aVal === "number" && typeof bVal === "number") {
      cmp = aVal - bVal;
    }
    return sort.direction === "desc" ? -cmp : cmp;
  });
  return copy;
}

function ErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div
      data-testid="error-banner"
      className="mb-6 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 backdrop-blur-sm flex items-center justify-between gap-4"
    >
      <div className="flex items-center gap-3">
        <AlertTriangle className="w-5 h-5 text-rose-400 flex-shrink-0" />
        <p className="text-sm text-rose-200">{message}</p>
      </div>
      <button
        onClick={onRetry}
        data-testid="retry-button"
        className="flex items-center gap-2 px-4 py-2 text-xs font-medium text-rose-200 bg-rose-500/15 rounded-lg hover:bg-rose-500/25 transition-colors"
      >
        <RefreshCw className="w-3.5 h-3.5" />
        Reintentar
      </button>
    </div>
  );
}

export default function VehiculosPage() {
  const { tokens, user } = useAuth();
  const token = tokens?.access ?? null;
  const router = useRouter();

  const canEdit = canManage(user?.rol ?? "", ["operador", "director"]);

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [kpi, setKpi] = useState<VehicleKpi | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<VehicleStatus | "todos">("todos");
  const [sort, setSort] = useState<{ key: string; direction: "asc" | "desc" } | null>(null);
  const [page, setPage] = useState(1);

  const loadVehiculos = useCallback(() => {
    if (!token) return;
    setLoading(true);
    setError(null);

    Promise.all([
      fetchVehiculos({
        token,
        page,
        search: searchQuery || undefined,
        estado: statusFilter,
      }),
      fetchVehiculosKpi(token).catch(() => null), // non-critical; null = fall back to page KPI
    ])
      .then(([vehiculosData, fleetKpi]) => {
        setVehicles(vehiculosData.vehicles);
        setKpi(fleetKpi ?? vehiculosData.kpi);
        setTotalCount(vehiculosData.totalCount);
        setTotalPages(vehiculosData.totalPages);
        setLoading(false);
      })
      .catch((err: Error) => {
        setError(err);
        setLoading(false);
      });
  }, [token, page, searchQuery, statusFilter]);

  // Re-fetch when token, page, search, or status filter changes
  useEffect(() => {
    loadVehiculos();
  }, [loadVehiculos]);

  // Reset to page 1 when filters change
  useEffect(() => {
    setPage(1);
  }, [searchQuery, statusFilter]);

  // Client-side sorting of the current page
  const sortedVehicles = useMemo(
    () => sortVehicles(vehicles, sort),
    [vehicles, sort],
  );

  function handleSort(key: string) {
    setSort((prev) => {
      if (prev?.key === key) {
        return { key, direction: prev.direction === "asc" ? "desc" : "asc" };
      }
      return { key, direction: "asc" };
    });
  }

  return (
    <Shell
      navItems={navItems}
      activeItem="/vehiculos"
      userRol={user?.rol}
    >
      {error && (
        <ErrorBanner message={error.message} onRetry={loadVehiculos} />
      )}

      <VehiculoHeader
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
      />

      <VehiculoKpiGrid kpi={kpi} loading={loading && !error} />

      <VehiculoTable
        vehicles={sortedVehicles}
        loading={loading && !error}
        sort={sort}
        onSort={handleSort}
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
        onView={(vehicle) => setSelectedVehicle(vehicle)}
        onEdit={canEdit ? (vehicle) => router.push(`/vehiculos/${vehicle.id}/editar`) : undefined}
      />

      {selectedVehicle && token && (
        <VehiculoDetailModal
          vehicle={selectedVehicle}
          token={token}
          open={true}
          onClose={() => setSelectedVehicle(null)}
        />
      )}
    </Shell>
  );
}
