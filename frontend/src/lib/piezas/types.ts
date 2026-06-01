/** Single pieza as returned by the API (snake_case). */
export interface PiezaApiItem {
  id: number;
  codigo: string;
  descripcion: string;
  cantidad_disponible: number;
  economico_id: number;
  economico_nombre: string;
  created_at: string;
}

/** Usuario económico (viene del endpoint /api/economicos/). */
export interface EconomicoUser {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
}

/** Pieza in camelCase for UI consumption. */
export interface Pieza {
  id: number;
  codigo: string;
  descripcion: string;
  cantidadDisponible: number;
  economicoId: number;
  economicoNombre: string;
  createdAt: string;
}

/** Form data for creating a Pieza (snake_case to match backend). */
export interface PiezaFormData {
  codigo: string;
  descripcion?: string;
  cantidad_disponible: number;
  economico: number;
}

/** Forma de respuesta paginada de DRF (snake_case del backend). */
export interface PiezasApiResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: PiezaApiItem[];
}
