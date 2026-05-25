/** Status of a vehicle in the fleet */
export type VehicleStatus = "activo" | "en_taller" | "fuera_de_servicio";

/** Type/category of vehicle — matches backend TipoVehiculo exactly */
export type VehicleType =
  | "sedan"
  | "suv"
  | "camioneta"
  | "pickup"
  | "furgoneta";

/** Full vehicle record for the Gestión de Vehículos module */
export interface Vehicle {
  id: number;
  plate: string;
  model: string;
  brand: string;
  year: number;
  type: VehicleType;
  status: VehicleStatus;
  availability: boolean;
  fuelConsumption: number; // L/100km
  lastMaintenanceDate: string | null; // ISO 8601
  nextMaintenance: string; // ISO 8601
}

/** DRF paginated response shape (snake_case from backend) */
export interface VehiculosApiResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: VehicleApiItem[];
}

/** Single vehicle as returned by the API (snake_case) */
export interface VehicleApiItem {
  id: number;
  matricula: string;
  modelo: string;
  brand: string;
  year: number | null;
  type: string;
  estado: string;
  kilometraje_actual: number;
  fuel_consumption: number | null;
  last_maint_date: string | null;
  next_maint_date: string | null;
  operador_id: number;
  operador_nombre: string;
}

// ─── Daily Record / Consumo Diario ────────────────────────────────────

/** Single daily record as returned by the API (snake_case). */
export interface DailyRecord {
  id: number;
  vehicle_id: number;
  fecha: string; // YYYY-MM-DD
  km_lectura: number;
  litros_combustible: number;
  created_by: number | null;
  created_by_name: string;
  created_at: string;
}

/** DRF paginated response for daily records. */
export interface DailyRecordsApiResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: DailyRecord[];
}

/** Consumption summary returned by GET …/consumo/ */
export interface ConsumoSummary {
  current_stretch_liters: number;
  km_difference: number;
  liters_per_km: number;
  accumulated_total: number;
  threshold_exceeded: boolean;
}

/** Payload sent when creating a new daily record. */
export interface DailyRecordFormData {
  fecha: string;
  km_lectura: number;
  litros_combustible: number;
}

// ─── Consumo Diario / Monthly Consumption ────────────────────────────────

/** Single consumption entry (matches the POST/GET /registros/ endpoint). */
export interface ConsumoDiarioEntry {
  id: number;
  vehiculo: number;
  fecha: string; // YYYY-MM-DD
  km_lectura: number;
  litros_combustible: number;
  created_by: number | null;
  created_by_name: string | null;
  created_at: string;
}

/** Per-vehicle monthly fuel & km limits. */
export interface LimiteVehiculo {
  max_combustible_mensual: number;
  max_kilometraje_mensual: number;
}

/** Alert returned by the consumo-mensual endpoint. */
export interface AlertaPreventiva {
  id: number;
  vehiculo: number;
  tipo_alerta: string;
  detalle: string;
  created_at: string;
}

/** Monthly consumption summary returned by /consumo-mensual/. */
export interface ConsumoMensual {
  year_month: string; // "2026-05"
  combustible_total: number;
  km_total: number;
  limite_combustible: number | null;
  limite_km: number | null;
  excede_limite: boolean;
  alertas: AlertaPreventiva[];
}

// ─── Fleet KPIs ────────────────────────────────────────────────────────

/** Aggregate fleet KPIs computed from the vehicle array */
export interface VehicleKpi {
  vehiculosActivos: number;
  enMantenimiento: number;
  fueraDeServicio: number;
  disponibilidadOperativa: number; // percentage
  consumoPromedio: number; // L/100km
  proximosMantenimientos: number;
}
