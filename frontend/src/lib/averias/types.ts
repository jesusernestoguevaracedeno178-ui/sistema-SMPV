/** Urgency level of a breakdown report — matches backend Averia.NivelUrgencia */
export type NivelUrgencia = "baja" | "media" | "alta" | "critica";

/** Status of a breakdown report — matches backend Averia.Estado */
export type AveriaStatus = "reportada" | "en_proceso" | "resuelta";

/** Full breakdown report record for the Reportes de Averías module */
export interface Averia {
  id: number;
  vehiculo: number;
  vehiculo_matricula: string;
  vehiculo_modelo: string;
  nivel_urgencia: NivelUrgencia;
  nivel_urgencia_display: string;
  estado: AveriaStatus;
  estado_display: string;
  descripcion: string;
  fecha_reporte: string; // ISO 8601
  creado_por: number | null;
  creado_por_nombre: string | null;
  created_at: string;
  updated_at: string;
}

/** DRF paginated response shape (snake_case from backend) */
export interface AveriasApiResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: AveriaApiItem[];
}

/** Single averia as returned by the API (snake_case) */
export interface AveriaApiItem {
  id: number;
  vehiculo: number;
  vehiculo_matricula: string;
  vehiculo_modelo: string;
  nivel_urgencia: string;
  nivel_urgencia_display: string;
  estado: string;
  estado_display: string;
  descripcion: string;
  fecha_reporte: string;
  creado_por: number | null;
  creado_por_nombre: string | null;
  created_at: string;
  updated_at: string;
}

/** Urgency badge color config */
export const URGENCIA_COLORS: Record<NivelUrgencia, string> = {
  baja: "bg-green-500/20 text-green-400 border-green-500/30",
  media: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
  alta: "bg-orange-500/20 text-orange-400 border-orange-500/30",
  critica: "bg-red-500/20 text-red-400 border-red-500/30",
};

/** Status badge color config */
export const ESTADO_COLORS: Record<AveriaStatus, string> = {
  reportada: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  en_proceso: "bg-amber-500/20 text-amber-400 border-amber-500/30",
  resuelta: "bg-green-500/20 text-green-400 border-green-500/30",
};

/** Human-readable labels */
export const URGENCIA_LABELS: Record<NivelUrgencia, string> = {
  baja: "Baja",
  media: "Media",
  alta: "Alta",
  critica: "Crítica",
};

export const ESTADO_LABELS: Record<AveriaStatus, string> = {
  reportada: "Reportada",
  en_proceso: "En Proceso",
  resuelta: "Resuelta",
};
