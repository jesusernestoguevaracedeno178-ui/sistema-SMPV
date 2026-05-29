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

/** Single period KPI from the reliability endpoint */
export interface PeriodKpi {
  nombre: string;
  horas_operacion: number;
  horas_reparacion: number;
  numero_fallas: number;
  mtbf: string | null;
  mttr: string | null;
  disponibilidad: number;
}

/** Global aggregate indicators across all periods */
export interface GlobalIndicators {
  mtbf: string | null;
  mttr: string | null;
  disponibilidad: number;
  total_horas_operacion: number;
  total_horas_reparacion: number;
  total_fallas: number;
  periodos_count: number;
}

/** Top-level response from GET /api/dashboard/reliability/ */
export interface ReliabilityData {
  periods: PeriodKpi[];
  global: GlobalIndicators;
}

/** Error shape thrown by fetchDashboard / fetchReliability on non-2xx responses */
export interface DashboardApiError {
  message: string;
  status: number;
  detail?: string;
}

/** A single notification from the backend API */
export interface NotificationItem {
  id: number;
  tipo: "alerta" | "averia" | "informe" | "sistema" | "solicitud";
  mensaje: string;
  url: string;
  leida: boolean;
  fecha_creacion: string; // ISO 8601
}

/** Paginated response shape from GET /api/notificaciones/ */
export interface NotificationsResponse {
  results: NotificationItem[];
  unread_count: number;
}
