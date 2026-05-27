"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { AlertTriangle, RefreshCw, Pencil, Trash2 } from "lucide-react";
import { Shell } from "@/components/dashboard/shell";
import { useAuth } from "@/lib/auth/context";
import { canManage } from "@/components/auth/route-guard";
import {
  fetchDailyRecords,
  createDailyRecord,
  fetchConsumo,
  deleteVehiculo,
  fetchVehiculo,
} from "@/lib/vehiculos/api";
import { VehiculoEditModal } from "@/components/vehiculos/vehiculo-edit-modal";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { RegistroDiarioForm } from "@/components/vehiculos/daily-record-form";
import { RegistroDiarioList } from "@/components/vehiculos/daily-record-list";
import { ConsumoAlerta } from "@/components/vehiculos/consumo-alert-banner";
import { VehicleTimeline } from "@/components/vehiculos/vehicle-timeline";
import type { DailyRecord, ConsumoSummary, DailyRecordFormData, Vehicle } from "@/lib/vehiculos/types";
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

type Tab = "consumo" | "historial";

function TabBar({
  activeTab,
  onChange,
}: {
  activeTab: Tab;
  onChange: (tab: Tab) => void;
}) {
  const tabs: { key: Tab; label: string }[] = [
    { key: "consumo", label: "Consumo Diario" },
    { key: "historial", label: "Historial" },
  ];

  return (
    <div className="flex border-b border-border mb-6">
      {tabs.map((tab) => {
        const isActive = activeTab === tab.key;
        return (
          <button
            key={tab.key}
            onClick={() => onChange(tab.key)}
            data-testid={`tab-${tab.key}`}
            className={`px-4 py-2.5 text-sm font-medium transition-colors relative ${
              isActive
                ? "text-accent-blue border-b-2 border-blue-500"
                : "text-text-muted hover:text-text-secondary"
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

export default function VehiculoConsumoPage() {
  const params = useParams();
  const vehicleId = Number(params.id);
  const router = useRouter();
  const { tokens, user } = useAuth();
  const token = tokens?.access ?? null;

  const canEdit = canManage(user?.rol ?? "", ["operador", "director"]);
  const canDelete = canManage(user?.rol ?? "", ["operador", "director"]);

  const [activeTab, setActiveTab] = useState<Tab>("consumo");

  const [records, setRecords] = useState<DailyRecord[]>([]);
  const [consumo, setConsumo] = useState<ConsumoSummary | null>(null);
  const [loadingRecords, setLoadingRecords] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [page, setPage] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [loadingVehicle, setLoadingVehicle] = useState(true);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [deletingVehicle, setDeletingVehicle] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const PAGE_SIZE = 10;

  const loadConsumo = useCallback(() => {
    if (!token || !vehicleId) return;
    fetchConsumo(token, vehicleId)
      .then(setConsumo)
      .catch(() => {
        // Non-critical — alert is optional
      });
  }, [token, vehicleId]);

  const loadRecords = useCallback(() => {
    if (!token || !vehicleId) return;
    setLoadingRecords(true);
    setError(null);

    fetchDailyRecords(token, vehicleId, { page, page_size: PAGE_SIZE })
      .then((data) => {
        setRecords(data.results);
        setTotalRecords(data.count);
        setTotalPages(Math.max(1, Math.ceil(data.count / PAGE_SIZE)));
        setLoadingRecords(false);
      })
      .catch((err: Error) => {
        setError(err);
        setLoadingRecords(false);
      });
  }, [token, vehicleId, page]);

  useEffect(() => {
    loadConsumo();
  }, [loadConsumo]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const loadVehicle = useCallback(() => {
    if (!token || !vehicleId) return;
    setLoadingVehicle(true);
    fetchVehiculo(vehicleId, token)
      .then((v) => {
        setVehicle(v);
        setLoadingVehicle(false);
      })
      .catch(() => {
        setLoadingVehicle(false);
      });
  }, [token, vehicleId]);

  useEffect(() => {
    loadVehicle();
  }, [loadVehicle]);

  const handleDeleteConfirm = useCallback(async () => {
    if (!token || !vehicleId) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteVehiculo(vehicleId, token);
      router.push("/vehiculos");
    } catch (err: unknown) {
      setDeleteError(err instanceof Error ? err.message : "Error al eliminar vehículo");
    } finally {
      setDeleting(false);
    }
  }, [token, vehicleId, router]);

  function handleDeleteCancel() {
    setDeletingVehicle(false);
    setDeleteError(null);
  }

  function handleEditClose() {
    setEditingVehicle(null);
  }

  function handleEditSave() {
    setEditingVehicle(null);
    loadVehicle();
  }

  const handleCreateRecord = useCallback(
    async (data: DailyRecordFormData) => {
      if (!token || !vehicleId) return;
      await createDailyRecord(token, vehicleId, data);
      setPage(1);
      await Promise.all([loadRecords(), loadConsumo()]);
    },
    [token, vehicleId, loadRecords, loadConsumo],
  );

  return (
    <Shell
      navItems={navItems}
      activeItem="/vehiculos"
      userRol={user?.rol}
    >
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-text-primary">
              {loadingVehicle ? `Vehículo #${vehicleId}` : vehicle ? `${vehicle.brand} ${vehicle.model} - ${vehicle.plate}` : `Vehículo #${vehicleId}`}
            </h1>
            <p className="text-sm text-text-muted mt-1">
              {activeTab === "consumo"
                ? "Registra y consulta las lecturas diarias de kilometraje y combustible."
                : "Historial unificado de averías, alertas y registros de combustible."}
            </p>
          </div>
          {!loadingVehicle && (
            <div className="flex items-center gap-2">
              {canEdit && vehicle && (
                <button
                  type="button"
                  onClick={() => setEditingVehicle(vehicle)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-amber-300 bg-amber-500/10 rounded-lg hover:bg-amber-500/20 transition-all"
                  aria-label="Editar vehículo"
                >
                  <Pencil className="w-4 h-4" />
                  Editar
                </button>
              )}
              {canDelete && (
                <button
                  type="button"
                  onClick={() => setDeletingVehicle(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-rose-300 bg-rose-500/10 rounded-lg hover:bg-rose-500/20 transition-all"
                  aria-label="Eliminar vehículo"
                >
                  <Trash2 className="w-4 h-4" />
                  Eliminar
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <TabBar activeTab={activeTab} onChange={setActiveTab} />

      {activeTab === "consumo" ? (
        <>
          {error && (
            <ErrorBanner message={error.message} onRetry={loadRecords} />
          )}

          <ConsumoAlerta consumo={consumo} />

          <RegistroDiarioForm onSave={handleCreateRecord} vehicleId={vehicleId} />

          <RegistroDiarioList
            records={records}
            loading={loadingRecords}
            page={page}
            totalPages={totalPages}
            onPageChange={setPage}
          />
        </>
      ) : (
        <VehicleTimeline vehicleId={vehicleId} />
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

      <ConfirmDialog
        open={deletingVehicle}
        title="Eliminar Vehículo"
        message={
          deleteError
            ? deleteError
            : `¿Estás seguro de eliminar este vehículo? Esta acción no se puede deshacer.`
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
