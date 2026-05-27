"use client";

import { useEffect } from "react";
import { useAuth } from "@/lib/auth/context";
import { useDashboard, useReliability } from "@/lib/dashboard/hooks";
import { useFleetStatus } from "@/lib/dashboard/fleet-status-context";
import { Shell } from "@/components/dashboard/shell";
import { KpiCardsGrid } from "@/components/dashboard/kpi-cards-grid";
import { ReliabilityCards } from "@/components/dashboard/reliability-cards";
import { PeriodsTable } from "@/components/dashboard/periods-table";
import { TrendLineChart } from "@/components/dashboard/trend-line-chart";
import { FleetPieChart } from "@/components/dashboard/fleet-pie-chart";
import { MaintenanceBarChart } from "@/components/dashboard/maintenance-bar-chart";
import { VehicleCardsGrid } from "@/components/dashboard/vehicle-cards-grid";
import { ActivityTable } from "@/components/dashboard/activity-table";
import { QuickActions } from "@/components/dashboard/quick-actions";
import { AlertTriangle, RefreshCw } from "lucide-react";
import type { NavItem, FleetStatusItem } from "@/components/dashboard/sidebar";
import { useRouter } from "next/navigation";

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

function ErrorBanner({ message, onRetry }: { message: string; onRetry: () => void }) {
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

function DashboardHome() {
  const { tokens, user, isAuthenticated, isValidating } = useAuth();
  const router = useRouter();
  const { data, loading, error, refetch } = useDashboard(tokens?.access ?? null);
  const {
    data: reliabilityData,
    loading: reliabilityLoading,
    error: reliabilityError,
    refetch: refetchReliability,
  } = useReliability(tokens?.access ?? null);
  const { publish } = useFleetStatus();

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isValidating && !isAuthenticated) {
      router.replace("/login");
    }
  }, [isAuthenticated, isValidating, router]);

  // Map backend fleet status data to sidebar format (with colors) and publish
  useEffect(() => {
    if (data?.fleetStatus) {
      const mapped: FleetStatusItem[] = data.fleetStatus.map((item) => {
        const colorMap: Record<string, string> = {
          activo: "#22c55e",
          en_taller: "#eab308",
          fuera_de_servicio: "#ef4444",
        };
        const key = item.label.toLowerCase().replace(/\s+/g, "_");
        return {
          ...item,
          color: colorMap[key] || "#6b7280",
        };
      });
      publish(mapped);
    }
  }, [data, publish]);

  // Show spinner while validating
  if (isValidating) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#050a14]">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <Shell
      navItems={navItems}
      activeItem="/"
      userRol={user?.rol}
    >
      {/* Error Banner */}
      {error && (
        <ErrorBanner message={error.message} onRetry={refetch} />
      )}
      {reliabilityError && (
        <ErrorBanner message={reliabilityError.message} onRetry={refetchReliability} />
      )}

      {/* KPI Cards */}
      <KpiCardsGrid kpi={data?.kpi} loading={loading && !error} />

      {/* Charts Row */}
      <section className="mb-8">
        <h2 className="text-lg font-semibold text-text-primary/80 mb-4">Gráficos</h2>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2">
            <TrendLineChart data={data?.consumoMensual ?? []} loading={loading && !error} dataKey="consumo" xDataKey="month" title="Consumo Mensual" yLabel="L" />
          </div>
          <FleetPieChart
            data={data?.fleetStatus ?? []}
            loading={loading && !error}
          />
        </div>
      </section>

      {/* Maintenance Bar Chart */}
      <section className="mb-8">
        <MaintenanceBarChart data={data?.consumoMensual ?? []} loading={loading && !error} />
      </section>

      {/* Reliability Section */}
      <section className="mb-8">
        <h2 className="text-lg font-semibold text-text-primary mb-4">Confiabilidad</h2>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
          <TrendLineChart
            data={reliabilityData?.periods ?? []}
            loading={reliabilityLoading && !reliabilityError}
            title="MTBF por Periodo"
            dataKey="mtbf"
            xDataKey="nombre"
            color="#3b82f6"
            yLabel="h"
          />
          <TrendLineChart
            data={reliabilityData?.periods ?? []}
            loading={reliabilityLoading && !reliabilityError}
            title="MTTR por Periodo"
            dataKey="mttr"
            xDataKey="nombre"
            color="#f97316"
            yLabel="h"
          />
          <TrendLineChart
            data={reliabilityData?.periods ?? []}
            loading={reliabilityLoading && !reliabilityError}
            title="Disponibilidad por Periodo"
            dataKey="disponibilidad"
            xDataKey="nombre"
            color="#22c55e"
            yLabel="%"
          />
        </div>
        <ReliabilityCards
          data={reliabilityData?.global ?? null}
          loading={reliabilityLoading && !reliabilityError}
        />
        <PeriodsTable
          periods={reliabilityData?.periods ?? []}
          loading={reliabilityLoading && !reliabilityError}
        />
      </section>

      {/* Vehicle Cards */}
      <VehicleCardsGrid
        vehicles={data?.vehicles ?? []}
        loading={loading && !error}
      />

      {/* Activity Table */}
      <ActivityTable
        activities={data?.recentActivity ?? []}
        loading={loading && !error}
      />

      {/* Quick Actions */}
      <QuickActions userRol={user?.rol} />
    </Shell>
  );
}

export default function Home() {
  return <DashboardHome />;
}
