import type {
  Averia,
  AveriaApiItem,
  AveriaStatus,
  NivelUrgencia,
} from "./types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export interface CreateAveriaParams {
  vehiculo: number;
  nivel_urgencia: NivelUrgencia;
  descripcion?: string;
}

export interface FetchAveriasParams {
  token: string;
  page?: number;
  search?: string;
  estado?: AveriaStatus | "todos";
  nivel_urgencia?: NivelUrgencia | "todos";
}

export interface FetchAveriasResponse {
  averias: Averia[];
  totalCount: number;
  totalPages: number;
}

/** Map snake_case API item to camelCase Averia domain type. */
function mapApiItem(v: AveriaApiItem): Averia {
  return {
    id: v.id,
    vehiculo: v.vehiculo,
    vehiculo_matricula: v.vehiculo_matricula,
    vehiculo_modelo: v.vehiculo_modelo,
    nivel_urgencia: v.nivel_urgencia as NivelUrgencia,
    nivel_urgencia_display: v.nivel_urgencia_display,
    estado: v.estado as AveriaStatus,
    estado_display: v.estado_display,
    descripcion: v.descripcion,
    fecha_reporte: v.fecha_reporte,
    creado_por: v.creado_por,
    creado_por_nombre: v.creado_por_nombre,
    created_at: v.created_at,
    updated_at: v.updated_at,
  };
}

/**
 * Fetch paginated, filterable, searchable averia list from the backend.
 */
export async function fetchAverias(
  params: FetchAveriasParams,
): Promise<FetchAveriasResponse> {
  const { token, page = 1, search, estado, nivel_urgencia } = params;

  const url = new URL(`${API_URL}/api/averias/`);
  url.searchParams.set("page", String(page));
  if (search?.trim()) url.searchParams.set("search", search.trim());
  if (estado && estado !== "todos") url.searchParams.set("estado", estado);
  if (nivel_urgencia && nivel_urgencia !== "todos")
    url.searchParams.set("nivel_urgencia", nivel_urgencia);

  const response = await fetch(url.toString(), {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(
      body.detail || body.message || "Error al obtener reportes de avería",
    );
  }

  const raw: {
    count: number;
    next: string | null;
    previous: string | null;
    results: AveriaApiItem[];
  } = await response.json();

  const averias = raw.results.map(mapApiItem);
  const totalPages = Math.max(1, Math.ceil(raw.count / 20));

  return { averias, totalCount: raw.count, totalPages };
}

/**
 * Create a new averia report via POST request to the backend.
 */
export async function createAveria(
  data: CreateAveriaParams,
  token: string,
): Promise<Averia> {
  const response = await fetch(`${API_URL}/api/averias/`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(
      body.detail || body.message || "Error al crear el reporte de avería",
    );
  }

  const created: AveriaApiItem = await response.json();
  return mapApiItem(created);
}

/**
 * Update averia status via PATCH request.
 */
export async function updateAveriaStatus(
  id: number,
  estado: AveriaStatus,
  token: string,
): Promise<Averia> {
  const response = await fetch(`${API_URL}/api/averias/${id}/`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ estado }),
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(
      body.detail || body.message || "Error al actualizar el estado",
    );
  }

  const updated: AveriaApiItem = await response.json();
  return mapApiItem(updated);
}

/**
 * Full-edit an averia via PUT request (DIR/OPE only).
 */
export async function updateAveria(
  id: number,
  data: CreateAveriaParams & { estado?: AveriaStatus },
  token: string,
): Promise<Averia> {
  const response = await fetch(`${API_URL}/api/averias/${id}/`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(
      body.detail || body.message || "Error al actualizar la avería",
    );
  }

  const updated: AveriaApiItem = await response.json();
  return mapApiItem(updated);
}

/**
 * Delete an averia via DELETE request (DIR/OPE only).
 */
export async function deleteAveria(
  id: number,
  token: string,
): Promise<void> {
  const response = await fetch(`${API_URL}/api/averias/${id}/`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(
      body.detail || body.message || "Error al eliminar la avería",
    );
  }
}
