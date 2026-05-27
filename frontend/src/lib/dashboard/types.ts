/** Dashboard KPI metrics — aggregated counts from the backend */
export interface KpiData {
  totalVehicles: number;
  activeAlerts: number;
  pendingMaintenance: number;
  completedMaintenance: number;
}

/** Single fleet-status breakdown entry (one model state) */
export interface FleetStatusItem {
  label: string;
  count: number;
}

/** Single recent-activity entry from the dashboard feed */
export interface ActivityItem {
  id: number;
  type: "averia" | "alerta" | "informe";
  description: string;
  vehicleId: number;
  timestamp: string; // ISO 8601
}

/** Lightweight vehicle summary for the dashboard */
export interface VehicleSummary {
  id: number;
  plate: string;
  model: string;
  status: string;
  lastMaintenanceDate: string | null; // ISO 8601 or null
  brand?: string;
  year?: number;
  type?: string;
  fuelConsumption?: number;
  nextMaintenance?: string | null; // ISO 8601 or null
  availability?: boolean;
}

/** Single monthly fuel consumption data point */
export interface MonthlyConsumption {
  month: string;
  consumo: number;
}

/** Top-level dashboard response from GET /api/dashboard/ */
export interface DashboardData {
  kpi: KpiData;
  fleetStatus: FleetStatusItem[];
  recentActivity: ActivityItem[];
  vehicles: VehicleSummary[];
  consumoMensual: MonthlyConsumption[];
}

/** Error shape thrown by fetchDashboard on non-2xx responses */
export interface DashboardApiError {
  message: string;
  status: number;
  detail?: string;
}
