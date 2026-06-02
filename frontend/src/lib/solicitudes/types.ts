/** Estado de una solicitud de extracción */
export type SolicitudEstado =
  | "pendiente"
  | "aprobada"
  | "rechazada"
  | "cancelada"
  | "completada";

/** Approval information for an extraction request */
export interface AprobacionInfo {
  estado: SolicitudEstado;
  observaciones: string | null;
  documento_url: string | null;
  director_nombre: string;
  fecha_decision: string;
}

/** Part info within an extraction request */
export interface SolicitudPiezaInfo {
  codigo: string;
  descripcion: string;
  cantidad_solicitada: number;
}

/** Full extraction request domain type (camelCase) */
export interface SolicitudExtraccion {
  id: number;
  estado: SolicitudEstado;
  fecha_solicitud: string;
  piezas_count: number;
  tecnico_nombre: string;
  vehiculo_dominio: string;
  informe_id: number;
  aprobacion?: AprobacionInfo | null;
  // Detail-only fields (optional for list items)
  piezas?: SolicitudPiezaInfo[];
  tecnico?: { id: number; username: string };
  vehiculo?: { id: number; dominio: string; modelo: string };
}

/** Single item as returned by the API list endpoint (snake_case) */
export interface SolicitudApiItem {
  id: number;
  estado: string;
  fecha_solicitud: string;
  piezas_count: number;
  tecnico_nombre: string;
  vehiculo_dominio: string;
  informe_id: number;
}

/** Single item as returned by the API detail endpoint (snake_case) */
export interface SolicitudDetailApiItem extends SolicitudApiItem {
  piezas: Array<{
    codigo: string;
    descripcion: string;
    cantidad_solicitada: number;
  }>;
  tecnico: { id: number; username: string };
  vehiculo: { id: number; dominio: string; modelo: string };
  aprobacion: AprobacionInfo | null;
}

/** Paginated API response shape */
export interface SolicitudesApiResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: SolicitudApiItem[];
}

/** Estado badge color config */
export const ESTADO_COLORS: Record<SolicitudEstado, string> = {
  pendiente: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
  aprobada: "bg-green-500/20 text-green-400 border-green-500/30",
  rechazada: "bg-red-500/20 text-red-400 border-red-500/30",
  cancelada: "bg-gray-500/20 text-gray-400 border-gray-500/30",
  completada: "bg-blue-500/20 text-blue-400 border-blue-500/30",
};

/** Human-readable labels for estado */
export const ESTADO_LABELS: Record<SolicitudEstado, string> = {
  pendiente: "Pendiente",
  aprobada: "Aprobada",
  rechazada: "Rechazada",
  cancelada: "Cancelada",
  completada: "Completada",
};
