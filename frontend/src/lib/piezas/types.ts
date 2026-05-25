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

/** DRF paginated response shape (snake_case from backend). */
export interface PiezasApiResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: PiezaApiItem[];
}
