/** Type of preventive alert — matches backend AlertaPreventiva.TipoAlerta */
export type TipoAlerta =
  | "mantenimiento"
  | "revision"
  | "cambio_pieza"
  | "alerta_consumo";

/** Status of a preventive alert — matches backend AlertaPreventiva.Estado */
export type AlertaStatus =
  | "pendiente"
  | "en_curso"
  | "completada"
  | "cancelada";

/** Full preventive alert record for the Alertas Preventivas module */
export interface Alerta {
  id: number;
  vehiculo: number;
  vehiculo_matricula: string;
  vehiculo_modelo: string;
  tipo_alerta: TipoAlerta;
  tipo_alerta_display: string;
  estado: AlertaStatus;
  estado_display: string;
  fecha_programada: string; // ISO 8601
  detalle: string;
  fecha_creacion: string; // ISO 8601
}

/** DRF paginated response shape (snake_case from backend) */
export interface AlertasApiResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: AlertaApiItem[];
}

/** Nested vehiculo object returned by the API */
export interface VehiculoInfo {
  id: number;
  matricula: string;
  modelo: string;
  // Backend VehiculoSerializer includes more fields, but these are what we need
}

/** Single alerta as returned by the API (snake_case) */
export interface AlertaApiItem {
  id: number;
  vehiculo: VehiculoInfo;
  tipo_alerta: string;
  tipo_alerta_display: string;
  estado: string;
  estado_display: string;
  fecha_programada: string;
  detalle: string;
  fecha_creacion: string;
}

/** Tipo badge color config */
export const TIPO_COLORS: Record<TipoAlerta, string> = {
  mantenimiento: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  revision: "bg-purple-500/20 text-purple-400 border-purple-500/30",
  cambio_pieza: "bg-amber-500/20 text-amber-400 border-amber-500/30",
  alerta_consumo: "bg-red-500/20 text-red-400 border-red-500/30",
};

/** Estado badge color config */
export const ESTADO_COLORS: Record<AlertaStatus, string> = {
  pendiente: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
  en_curso: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  completada: "bg-green-500/20 text-green-400 border-green-500/30",
  cancelada: "bg-gray-500/20 text-gray-400 border-gray-500/30",
};

/** Human-readable labels for tipo_alerta */
export const TIPO_LABELS: Record<TipoAlerta, string> = {
  mantenimiento: "Mantenimiento",
  revision: "Revisión",
  cambio_pieza: "Cambio de Pieza",
  alerta_consumo: "Alerta de Consumo",
};

/** Human-readable labels for estado */
export const ESTADO_LABELS: Record<AlertaStatus, string> = {
  pendiente: "Pendiente",
  en_curso: "En Curso",
  completada: "Completada",
  cancelada: "Cancelada",
};
