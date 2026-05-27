"use client";

import { useState, useEffect, useCallback } from "react";
import {
  BarChart3,
  Fuel,
  AlertTriangle,
  Bell,
  AlertCircle,
  RefreshCw,
  Search,
  Clock,
} from "lucide-react";
import { Shell } from "@/components/dashboard/shell";
import { useAuth } from "@/lib/auth/context";
import {
  fetchVehiculos,
  fetchDailyRecords,
  fetchVehicleAverias,
  fetchVehicleAlertas,
} from "@/lib/vehiculos/api";
import type { Vehicle } from "@/lib/vehiculos/types";
import type { DailyRecord, AveriaItem, AlertaItem } from "@/lib/vehiculos/types";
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

type ReportTab = "combustible" | "averias" | "alertas";

const TABS: { key: ReportTab; label: string; icon: typeof Fuel }[] = [
  { key: "combustible", label: "Combustible", icon: Fuel },
  { key: "averias", label: "Averías", icon: AlertTriangle },
  { key: "alertas", label: "Alertas", icon: Bell },
];

// ─── Format date ────────────────────────────────────────────────────────

function formatFecha(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("es-ES", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatFechaHora(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("es-ES", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// ─── Tab bar ────────────────────────────────────────────────────────────

function TabBar({
  activeTab,
  onChange,
}: {
  activeTab: ReportTab;
  onChange: (t: ReportTab) => void;
}) {
  return (
    <div className="flex border-b border-border mb-4">
      {TABS.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.key;
        return (
          <button
            key={tab.key}
            onClick={() => onChange(tab.key)}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-colors relative ${
              isActive
                ? "text-accent-blue border-b-2 border-blue-500"
                : "text-text-muted hover:text-text-secondary"
            }`}
          >
            <Icon className="w-4 h-4" />
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

// ─── Loading skeleton ───────────────────────────────────────────────────

function ListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="p-4 rounded-xl bg-bg-elevated border border-border animate-pulse"
        >
          <div className="h-4 w-32 bg-gray-700/50 rounded mb-2" />
          <div className="h-3 w-48 bg-gray-700/50 rounded" />
        </div>
      ))}
    </div>
  );
}

// ─── Empty state ────────────────────────────────────────────────────────

function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="w-14 h-14 rounded-full bg-bg-elevated flex items-center justify-center mb-3">
        <Clock className="w-7 h-7 text-text-dim" />
      </div>
      <p className="text-text-muted">{message}</p>
    </div>
  );
}

// ─── Error banner ──────────────────────────────────────────────────────

function ErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="p-4 rounded-xl bg-bg-elevated border border-border flex items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <AlertCircle className="w-5 h-5 text-rose-400 flex-shrink-0" />
        <p className="text-sm text-rose-200">{message}</p>
      </div>
      <button
        onClick={onRetry}
        className="flex items-center gap-2 px-4 py-2 text-xs font-medium text-rose-200 bg-rose-500/15 rounded-lg hover:bg-rose-500/25 transition-colors"
      >
        <RefreshCw className="w-3.5 h-3.5" />
        Reintentar
      </button>
    </div>
  );
}

// ─── Tab panels ─────────────────────────────────────────────────────────

function CombustiblePanel({ vehicleId, token }: { vehicleId: number; token: string }) {
  const [records, setRecords] = useState<DailyRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    fetchDailyRecords(token, vehicleId, { page_size: 50 })
      .then((data) => {
        setRecords(data.results);
        setLoading(false);
      })
      .catch((err: Error) => {
        setError(err.message);
        setLoading(false);
      });
  }, [token, vehicleId]);

  useEffect(() => { load(); }, [load]);

  if (loading) return <ListSkeleton />;
  if (error) return <ErrorBanner message={error} onRetry={load} />;
  if (records.length === 0) return <EmptyState message="Sin registros de combustible" />;

  return (
    <div className="space-y-2">
      {records.map((r) => (
        <div
          key={r.id}
          className="p-4 rounded-xl bg-bg-elevated border border-border border-l-4 border-l-cyan-500/50"
        >
          <div className="flex items-center gap-2 mb-1">
            <Fuel className="w-4 h-4 text-accent-cyan" />
            <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
              Combustible
            </span>
            <span className="text-xs text-text-dim">{formatFecha(r.fecha)}</span>
          </div>
          <p className="text-sm text-text-primary font-medium">
            {r.litros_combustible.toFixed(1)}L — {r.km_lectura.toLocaleString()} km
          </p>
          {r.created_by_name && (
            <p className="text-xs text-text-dim mt-1">Cargado por: {r.created_by_name}</p>
          )}
        </div>
      ))}
    </div>
  );
}

function AveriasPanel({ vehicleId, token }: { vehicleId: number; token: string }) {
  const [averias, setAverias] = useState<AveriaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    fetchVehicleAverias(token, vehicleId)
      .then((data) => {
        setAverias(data.results);
        setLoading(false);
      })
      .catch((err: Error) => {
        setError(err.message);
        setLoading(false);
      });
  }, [token, vehicleId]);

  useEffect(() => { load(); }, [load]);

  if (loading) return <ListSkeleton />;
  if (error) return <ErrorBanner message={error} onRetry={load} />;
  if (averias.length === 0) return <EmptyState message="Sin averías registradas" />;

  return (
    <div className="space-y-2">
      {averias.map((a) => (
        <div
          key={a.id}
          className="p-4 rounded-xl bg-bg-elevated border border-border border-l-4 border-l-rose-500/50"
        >
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <AlertTriangle className="w-4 h-4 text-rose-400" />
            <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/30">
              Avería
            </span>
            <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${
              a.nivel_urgencia === "alta" || a.nivel_urgencia === "critica"
                ? "bg-rose-500/15 text-rose-300"
                : "bg-amber-500/15 text-amber-300"
            }`}>
              {a.nivel_urgencia_display}
            </span>
            <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-gray-500/15 text-gray-300">
              {a.estado_display}
            </span>
            <span className="text-xs text-text-dim">{formatFechaHora(a.fecha_reporte)}</span>
          </div>
          <p className="text-sm text-text-primary">
            {a.descripcion || `Avería ${a.nivel_urgencia_display}`}
          </p>
        </div>
      ))}
    </div>
  );
}

function AlertasPanel({ vehicleId, token }: { vehicleId: number; token: string }) {
  const [alertas, setAlertas] = useState<AlertaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    fetchVehicleAlertas(token, vehicleId)
      .then((data) => {
        setAlertas(data.results);
        setLoading(false);
      })
      .catch((err: Error) => {
        setError(err.message);
        setLoading(false);
      });
  }, [token, vehicleId]);

  useEffect(() => { load(); }, [load]);

  if (loading) return <ListSkeleton />;
  if (error) return <ErrorBanner message={error} onRetry={load} />;
  if (alertas.length === 0) return <EmptyState message="Sin alertas registradas" />;

  return (
    <div className="space-y-2">
      {alertas.map((a) => (
        <div
          key={a.id}
          className="p-4 rounded-xl bg-bg-elevated border border-border border-l-4 border-l-amber-500/50"
        >
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <Bell className="w-4 h-4 text-amber-400" />
            <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
              Alerta
            </span>
            <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-amber-500/15 text-amber-300">
              {a.tipo_alerta_display}
            </span>
            <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-gray-500/15 text-gray-300">
              {a.estado}
            </span>
            <span className="text-xs text-text-dim">{formatFecha(a.fecha_programada)}</span>
          </div>
          <p className="text-sm text-text-primary">
            {a.detalle || `Alerta ${a.tipo_alerta_display}`}
          </p>
        </div>
      ))}
    </div>
  );
}

// ─── Main page ─────────────────────────────────────────────────────────

export default function ReportesPage() {
  const { tokens, user } = useAuth();
  const token = tokens?.access ?? null;

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [loadingVehicles, setLoadingVehicles] = useState(true);
  const [vehiclesError, setVehiclesError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ReportTab>("combustible");

  /* Fetch vehicle list once on mount (when token is ready). */
  useEffect(() => {
    if (!token) return;
    setLoadingVehicles(true);
    fetchVehiculos({ token, page_size: 200 })
      .then((data) => {
        setVehicles(data.vehicles);
        setLoadingVehicles(false);
      })
      .catch((err: Error) => {
        setVehiclesError(err.message);
        setLoadingVehicles(false);
      });
  }, [token]);

  /* Auto-select first vehicle once vehicles arrive. */
  useEffect(() => {
    if (vehicles.length > 0 && selectedId === null) {
      setSelectedId(vehicles[0].id);
    }
  }, [vehicles, selectedId]);

  const filtered = vehicles.filter(
    (v) =>
      v.plate.toLowerCase().includes(search.toLowerCase()) ||
      v.model.toLowerCase().includes(search.toLowerCase()),
  );

  const selectedVehicle = vehicles.find((v) => v.id === selectedId);

  return (
    <Shell navItems={navItems} activeItem="/reportes" userRol={user?.rol}>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-text-primary">Reportes</h1>
        <p className="text-sm text-text-muted mt-1">
          Consultá el historial de combustible, averías y alertas por vehículo.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-6">
        {/* ── Vehicle selector ── */}
        <div className="bg-bg-elevated border border-border rounded-xl p-4 h-fit">
          <h2 className="text-sm font-semibold text-text-primary mb-3">
            Vehículos
          </h2>

          <div className="relative mb-3">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-dim" />
            <input
              type="text"
              placeholder="Buscar..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm bg-bg-hover border border-border rounded-lg text-text-primary placeholder:text-text-dim focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          {loadingVehicles ? (
            <div className="space-y-2">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-10 bg-gray-700/30 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : vehiclesError ? (
            <div className="flex items-center gap-2 text-sm text-rose-400">
              <AlertCircle className="w-4 h-4" />
              <span>{vehiclesError}</span>
            </div>
          ) : filtered.length === 0 ? (
            <p className="text-sm text-text-dim text-center py-8">
              {search ? "Sin resultados" : "Sin vehículos"}
            </p>
          ) : (
            <div className="space-y-1 max-h-[60vh] overflow-y-auto">
              {filtered.map((v) => (
                <button
                  key={v.id}
                  onClick={() => { setSelectedId(v.id); setActiveTab("combustible"); }}
                  className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                    selectedId === v.id
                      ? "bg-blue-500/15 text-blue-300 border border-blue-500/30"
                      : "text-text-muted hover:bg-bg-hover hover:text-text-primary border border-transparent"
                  }`}
                >
                  <span className="font-medium">{v.plate}</span>
                  <span className="ml-2 text-xs text-text-dim">{v.model}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ── Content panel ── */}
        <div className="min-h-[300px]">
          {selectedId && token ? (
            <>
              <div className="mb-4">
                <h2 className="text-lg font-semibold text-text-primary">
                  {selectedVehicle?.plate} — {selectedVehicle?.model}
                </h2>
              </div>

              <TabBar activeTab={activeTab} onChange={setActiveTab} />

              {activeTab === "combustible" && (
                <CombustiblePanel vehicleId={selectedId} token={token} />
              )}
              {activeTab === "averias" && (
                <AveriasPanel vehicleId={selectedId} token={token} />
              )}
              {activeTab === "alertas" && (
                <AlertasPanel vehicleId={selectedId} token={token} />
              )}
            </>
          ) : (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <BarChart3 className="w-12 h-12 text-text-dim mb-4" />
              <p className="text-text-muted">
                Seleccioná un vehículo para ver sus reportes
              </p>
            </div>
          )}
        </div>
      </div>
    </Shell>
  );
}
