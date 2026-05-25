import type { Pieza, PiezaApiItem, PiezaFormData, PiezasApiResponse } from "./types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export interface FetchPiezasParams {
  token: string;
  page?: number;
  codigo?: string;
  stockMin?: number;
}

export interface FetchPiezasResponse {
  piezas: Pieza[];
  totalCount: number;
  totalPages: number;
}

/** Map snake_case API item to camelCase Pieza domain type. */
function mapApiItem(item: PiezaApiItem): Pieza {
  return {
    id: item.id,
    codigo: item.codigo,
    descripcion: item.descripcion,
    cantidadDisponible: item.cantidad_disponible,
    economicoId: item.economico_id,
    economicoNombre: item.economico_nombre,
    createdAt: item.created_at,
  };
}

/**
 * Fetch paginated, filterable pieza list from the backend.
 *
 * Returns camelCase Pieza[] plus pagination metadata.
 */
export async function fetchPiezas(
  params: FetchPiezasParams,
): Promise<FetchPiezasResponse> {
  const { token, page = 1, codigo, stockMin } = params;

  const url = new URL(`${API_URL}/api/piezas/`);
  url.searchParams.set("page", String(page));
  if (codigo?.trim()) url.searchParams.set("codigo", codigo.trim());
  if (stockMin !== undefined && stockMin > 0) {
    url.searchParams.set("cantidad_disponible__gte", String(stockMin));
  }

  const response = await fetch(url.toString(), {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.detail || body.message || "Error al obtener piezas");
  }

  const raw: PiezasApiResponse = await response.json();
  const piezas = raw.results.map(mapApiItem);
  const totalPages = Math.max(1, Math.ceil(raw.count / 20));

  return { piezas, totalCount: raw.count, totalPages };
}

/**
 * Create a new pieza via POST request.
 */
export async function createPieza(
  data: PiezaFormData,
  token: string,
): Promise<Pieza> {
  const response = await fetch(`${API_URL}/api/piezas/`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.detail || body.message || "Error al crear la pieza");
  }

  const created: PiezaApiItem = await response.json();
  return mapApiItem(created);
}

/**
 * Update an existing pieza via PATCH request.
 */
export async function updatePieza(
  id: number,
  data: Partial<PiezaFormData>,
  token: string,
): Promise<Pieza> {
  const response = await fetch(`${API_URL}/api/piezas/${id}/`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(
      body.detail || body.message || "Error al actualizar la pieza",
    );
  }

  const updated: PiezaApiItem = await response.json();
  return mapApiItem(updated);
}

/**
 * Delete a pieza via DELETE request.
 * Throws with a specific message if the backend returns 409 (stock > 0).
 */
export async function deletePieza(id: number, token: string): Promise<void> {
  const response = await fetch(`${API_URL}/api/piezas/${id}/`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    if (response.status === 409) {
      throw new Error(
        body.detail ||
          "No se puede eliminar una pieza con stock disponible",
      );
    }
    throw new Error(
      body.detail || body.message || "Error al eliminar la pieza",
    );
  }
}
