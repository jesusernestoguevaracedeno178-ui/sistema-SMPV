/** Técnico info returned by the API */
export interface TecnicoInfo {
  id: number;
  username: string;
}

export interface SolicitudExtraccionPiezaData {
  pieza_id: number;
  cantidad_solicitada: number;
}

/** Pieza info returned within a solicitud detail (nested from API) */
export interface SolicitudExtraccionPiezaItem {
  codigo: string;
  descripcion: string;
  cantidad_solicitada: number;
}

/** Estado values for an InformeMantenimiento */
export type EstadoInforme = "en_curso" | "completado" | "cancelado";

/** Data for PATCH /api/informes/{id}/ — estado and/or observaciones */
export interface UpdateInformeData {
  estado?: EstadoInforme;
  observaciones?: string;
}

/** Data for POST /api/informes/{id}/solicitudes/ */
export interface CreateSolicitudData {
  piezas: SolicitudExtraccionPiezaData[];
}

/** Extended solicitud detail returned by the solicitudes endpoint (includes nested piezas) */
export interface SolicitudExtraccionDetail extends SolicitudExtraccionInfo {
  piezas: SolicitudExtraccionPiezaItem[];
}

/** Parameters for creating a new InformeMantenimiento */
export interface CreateInformeData {
  observaciones: string;
  fecha_mantenimiento: string; // YYYY-MM-DD
  solicitud_extraccion?: {
    piezas: SolicitudExtraccionPiezaData[];
  };
}

/** Approval information for an extraction request linked to an Informe */
export interface AprobacionInfo {
  estado: string;
  observaciones: string | null;
  documento_url: string | null;
  director_nombre: string;
  fecha_decision: string;
}

/** Extraction request summary linked to an Informe */
export interface SolicitudExtraccionInfo {
  id: number;
  estado: string;
  fecha_solicitud: string;
  aprobacion: AprobacionInfo | null;
}

/** Full InformeMantenimiento record for the Mantenimientos module */
export interface Informe {
  id: number;
  alerta_preventiva: number;
  observaciones: string;
  fecha_mantenimiento: string; // YYYY-MM-DD
  fecha_creacion: string; // ISO 8601
  tecnico: TecnicoInfo;
  solicitud_extraccion?: SolicitudExtraccionInfo;
  vehiculo_matricula?: string;
  vehiculo_modelo?: string;
  estado?: EstadoInforme;
  estado_display?: string;
}

/** Vehiculo info nested in API response */
export interface VehiculoInfoApi {
  id: number;
  matricula: string;
  modelo: string;
}

/** Single informe as returned by the API (snake_case — same as domain type since backend outputs camelCase-ish) */
export interface InformeApiItem {
  id: number;
  alerta_preventiva: number;
  observaciones: string;
  fecha_mantenimiento: string;
  fecha_creacion: string;
  tecnico: TecnicoInfo;
  solicitud_extraccion?: SolicitudExtraccionInfo | null;
  vehiculo_info?: VehiculoInfoApi | null;
  estado?: string;
  estado_display?: string;
}

/** DRF paginated response shape for /api/informes/ */
export interface InformesApiResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: InformeApiItem[];
}
