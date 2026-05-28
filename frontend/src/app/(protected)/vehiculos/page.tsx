"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Shell } from "@/components/dashboard/shell";
import { VehiculoHeader } from "@/components/vehiculos/vehiculo-header";
import { VehiculoKpiGrid } from "@/components/vehiculos/vehiculo-kpi-grid";
import { VehiculoTable } from "@/components/vehiculos/vehiculo-table";
import { VehiculoDetailModal } from "@/components/vehiculos/vehiculo-detail-modal";
import { VehiculoEditModal } from "@/components/vehiculos/vehiculo-edit-modal";
import { VehiculoCreateModal } from "@/components/vehiculos/VehiculoCreateModal";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useAuth } from "@/lib/auth/context";
import { canManage } from "@/components/auth/route-guard";
import { fetchVehiculos, fetchVehiculosKpi, deleteVehiculo } from "@/lib/vehiculos/api";
import { computeFleetKpi } from "@/lib/vehiculos/kpi-utils";
import { useDebounce } from "@/lib/hooks/useDebounce";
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
      className="mb-6 p-4 rounded-xl bg-bg-elevated border border-border backdrop-blur-sm flex items-center justify-between gap-4"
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

  const canEdit = canManage(user?.rol ?? "", ["operador", "director"]);
  const canDelete = canManage(user?.rol ?? "", ["operador", "director"]);

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [kpi, setKpi] = useState<VehicleKpi | undefined>(undefined);
  const [initialLoading, setInitialLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const initialLoadDone = useRef(false);

  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [creating, setCreating] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [deletingVehicle, setDeletingVehicle] = useState<Vehicle | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<VehicleStatus | "todos">("todos");
  const [sort, setSort] = useState<{ key: string; direction: "asc" | "desc" } | null>(null);
  const [page, setPage] = useState(1);

  const debouncedQuery = useDebounce(searchQuery, 300);

  const loadVehiculos = useCallback(() => {
    if (!token) return;

    const isInitial = !initialLoadDone.current;
    if (isInitial) {
      setInitialLoading(true);
    } else {
      setSearching(true);
    }
    setError(null);

    Promise.all([
      fetchVehiculos({
        token,
        page,
        search: debouncedQuery || undefined,
        estado: statusFilter,
      }),
      fetchVehiculosKpi(token).catch((err) => {
        console.warn("[KPI] Fleet endpoint unavailable, falling back to page-level KPI:", err);
        return null;
      }),
    ])
      .then(([vehiculosData, fleetKpi]) => {
        setVehicles(vehiculosData.vehicles);
        setKpi(fleetKpi ?? computeFleetKpi(vehiculosData.vehicles));
        setTotalCount(vehiculosData.totalCount);
        setTotalPages(vehiculosData.totalPages);
        initialLoadDone.current = true;
        setInitialLoading(false);
        setSearching(false);
      })
      .catch((err: Error) => {
        setError(err);
        initialLoadDone.current = true;
        setInitialLoading(false);
        setSearching(false);
      });
  }, [token, page, debouncedQuery, statusFilter]);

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

  async function handleDeleteConfirm() {
    if (!deletingVehicle || !token) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteVehiculo(deletingVehicle.id, token);
      setDeletingVehicle(null);
      loadVehiculos();
    } catch (err: unknown) {
      setDeleteError(err instanceof Error ? err.message : "Error al eliminar vehículo");
    } finally {
      setDeleting(false);
    }
  }

  function handleDeleteCancel() {
    setDeletingVehicle(null);
    setDeleteError(null);
  }

  function handleCreateSave() {
    setCreating(false);
    loadVehiculos();
  }

  function handleEditClose() {
    setEditingVehicle(null);
  }

  function handleEditSave() {
    setEditingVehicle(null);
    loadVehiculos();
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
        searching={searching}
        onCreate={canEdit ? () => setCreating(true) : undefined}
      />

      <VehiculoKpiGrid kpi={kpi} initialLoading={initialLoading && !error} />

      <VehiculoTable
        vehicles={sortedVehicles}
        initialLoading={initialLoading && !error}
        sort={sort}
        onSort={handleSort}
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
        onView={(vehicle) => setSelectedVehicle(vehicle)}
        onEdit={canEdit ? (vehicle) => setEditingVehicle(vehicle) : undefined}
        onDelete={canDelete ? (vehicle) => setDeletingVehicle(vehicle) : undefined}
      />

      {selectedVehicle && token && (
        <VehiculoDetailModal
          vehicle={selectedVehicle}
          token={token}
          open={true}
          onClose={() => setSelectedVehicle(null)}
        />
      )}

      {editingVehicle && token && (
        <VehiculoEditModal
          vehicle={editingVehicle}
          token={token}
          open={true}
          onClose={handleEditClose}
          onSave={handleEditSave}
        />
      )}

      {creating && token && (
        <VehiculoCreateModal
          token={token}
          open={true}
          onClose={() => setCreating(false)}
          onSave={handleCreateSave}
        />
      )}

      <ConfirmDialog
        open={!!deletingVehicle}
        title="Eliminar Vehículo"
        message={
          deleteError
            ? deleteError
            : `¿Estás seguro de eliminar el vehículo ${deletingVehicle?.plate ?? ""}? Esta acción no se puede deshacer.`
        }
        confirmLabel="Eliminar"
        cancelLabel="Cancelar"
        variant="danger"
        loading={deleting}
        onConfirm={handleDeleteConfirm}
        onCancel={handleDeleteCancel}
      />
    </Shell>
  );
}
