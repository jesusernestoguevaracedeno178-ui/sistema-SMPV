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

// ─── Averías API types ────────────────────────────────────────────────────

/** Avería as returned by the API */
export interface AveriaItem {
  id: number;
  vehiculo: number;
  vehiculo_matricula: string;
  nivel_urgencia: string;
  nivel_urgencia_display: string;
  estado: string;
  estado_display: string;
  descripcion: string;
  fecha_reporte: string;
}

/** Paginated response for /api/averias/ */
export interface AveriasApiResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: AveriaItem[];
}

// ─── Alertas API types ───────────────────────────────────────────────────

/** Alerta as returned by the API */
export interface AlertaItem {
  id: number;
  vehiculo: { id: number; matricula: string };
  tipo_alerta: string;
  tipo_alerta_display: string;
  estado: string;
  detalle: string;
  fecha_programada: string;
  fecha_creacion: string;
}

/** Paginated response for /api/alertas/ */
export interface AlertasApiResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: AlertaItem[];
}

// ─── Vehicle History / Historial ────────────────────────────────────────

/** Discriminator for unified history items */
export type HistorialTipo = "combustible" | "averia" | "alerta";

/** Shared fields across all history entry types */
export interface HistorialItemBase {
  id: number;
  tipo: HistorialTipo;
  fecha: string; // ISO datetime
  resumen: string;
}

/** Fuel/range entry (originally RegistroDiario) */
export interface HistorialItemCombustible extends HistorialItemBase {
  tipo: "combustible";
  detalle: {
    litros_combustible: number;
    km_lectura: number;
  };
}

/** Breakdown report entry */
export interface HistorialItemAveria extends HistorialItemBase {
  tipo: "averia";
  detalle: {
    nivel_urgencia: string;
    nivel_urgencia_display: string;
    estado: string;
    estado_display: string;
    descripcion: string;
  };
}

/** Preventive alert entry */
export interface HistorialItemAlerta extends HistorialItemBase {
  tipo: "alerta";
  detalle: {
    tipo_alerta: string;
    tipo_alerta_display: string;
    estado: string;
    detalle: string;
    fecha_programada: string;
  };
}

/** Union type — a single history entry of any type */
export type HistorialItem =
  | HistorialItemCombustible
  | HistorialItemAveria
  | HistorialItemAlerta;

/** DRF paginated response shape for the historial endpoint */
export interface HistorialResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: HistorialItem[];
}
