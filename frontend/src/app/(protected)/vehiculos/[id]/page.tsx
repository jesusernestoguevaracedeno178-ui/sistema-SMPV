"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Shell } from "@/components/dashboard/shell";
import { useAuth } from "@/lib/auth/context";
import {
  fetchDailyRecords,
  createDailyRecord,
  fetchConsumo,
} from "@/lib/vehiculos/api";
import { RegistroDiarioForm } from "@/components/vehiculos/daily-record-form";
import { RegistroDiarioList } from "@/components/vehiculos/daily-record-list";
import { ConsumoAlerta } from "@/components/vehiculos/consumo-alert-banner";
import { VehicleTimeline } from "@/components/vehiculos/vehicle-timeline";
import type { DailyRecord, ConsumoSummary, DailyRecordFormData } from "@/lib/vehiculos/types";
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
                ? "text-blue-400 border-b-2 border-blue-500"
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
  const { tokens } = useAuth();
  const token = tokens?.access ?? null;

  const [activeTab, setActiveTab] = useState<Tab>("consumo");

  const [records, setRecords] = useState<DailyRecord[]>([]);
  const [consumo, setConsumo] = useState<ConsumoSummary | null>(null);
  const [loadingRecords, setLoadingRecords] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [page, setPage] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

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
    >
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-text-primary">
          Vehículo #{vehicleId}
        </h1>
        <p className="text-sm text-text-muted mt-1">
          {activeTab === "consumo"
            ? "Registra y consulta las lecturas diarias de kilometraje y combustible."
            : "Historial unificado de averías, alertas y registros de combustible."}
        </p>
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
    </Shell>
  );
}
