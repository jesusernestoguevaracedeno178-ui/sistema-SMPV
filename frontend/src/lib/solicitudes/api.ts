import type {
  SolicitudExtraccion,
  SolicitudApiItem,
  SolicitudDetailApiItem,
  SolicitudEstado,
} from "./types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export interface FetchSolicitudesResponse {
  solicitudes: SolicitudExtraccion[];
  totalCount: number;
  totalPages: number;
}

/** Map snake_case API list item to camelCase domain type. */
function mapApiItem(v: SolicitudApiItem): SolicitudExtraccion {
  return {
    id: v.id,
    estado: v.estado as SolicitudEstado,
    fecha_solicitud: v.fecha_solicitud,
    piezas_count: v.piezas_count,
    tecnico_nombre: v.tecnico_nombre,
    vehiculo_dominio: v.vehiculo_dominio,
    informe_id: v.informe_id,
  };
}

/** Map snake_case API detail item to camelCase domain type. */
function mapDetailApiItem(v: SolicitudDetailApiItem): SolicitudExtraccion {
  return {
    id: v.id,
    estado: v.estado as SolicitudEstado,
    fecha_solicitud: v.fecha_solicitud,
    piezas_count: v.piezas_count,
    tecnico_nombre: v.tecnico_nombre,
    vehiculo_dominio: v.vehiculo_dominio,
    informe_id: v.informe_id,
    piezas: v.piezas,
    tecnico: v.tecnico,
    vehiculo: v.vehiculo,
    aprobacion: v.aprobacion,
  };
}

/**
 * Fetch paginated, filterable solicitud list from the backend.
 */
export async function fetchSolicitudes(
  token: string,
  page?: number,
  estado?: SolicitudEstado,
  search?: string,
): Promise<FetchSolicitudesResponse> {
  const url = new URL(`${API_URL}/api/solicitudes/`);
  url.searchParams.set("page", String(page ?? 1));
  if (estado) url.searchParams.set("estado", estado);
  if (search) url.searchParams.set("search", search);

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
      body.detail || body.message || "Error al obtener solicitudes",
    );
  }

  const raw: {
    count: number;
    next: string | null;
    previous: string | null;
    results: SolicitudApiItem[];
  } = await response.json();

  const solicitudes = raw.results.map(mapApiItem);
  const totalPages = Math.max(1, Math.ceil(raw.count / 20));

  return { solicitudes, totalCount: raw.count, totalPages };
}

/**
 * Fetch a single solicitud by ID (detail endpoint).
 */
export async function fetchSolicitud(
  id: number,
  token: string,
): Promise<SolicitudExtraccion> {
  const response = await fetch(`${API_URL}/api/solicitudes/${id}/`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(
      body.detail || body.message || "Error al obtener la solicitud",
    );
  }

  const item: SolicitudDetailApiItem = await response.json();
  return mapDetailApiItem(item);
}

/**
 * Approve a solicitud as director.
 * Sends multipart/form-data with optional observaciones and optional file.
 */
export async function aprobarSolicitud(
  id: number,
  token: string,
  observaciones?: string,
  documento?: File,
): Promise<SolicitudExtraccion> {
  const formData = new FormData();
  if (observaciones) formData.append("observaciones", observaciones);
  if (documento) formData.append("documento", documento);

  const response = await fetch(`${API_URL}/api/solicitudes/${id}/aprobar/`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      // Do NOT set Content-Type — browser sets multipart boundary automatically
    },
    body: formData,
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(
      body.detail || body.message || "Error al aprobar la solicitud",
    );
  }

  const item: SolicitudDetailApiItem = await response.json();
  return mapDetailApiItem(item);
}

/**
 * Reopen a cancelled solicitud back to pending as director.
 */
export async function reabrirSolicitud(
  id: number,
  token: string,
): Promise<SolicitudExtraccion> {
  const response = await fetch(`${API_URL}/api/solicitudes/${id}/reabrir/`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(
      body.detail || body.message || "Error al reabrir la solicitud",
    );
  }

  const item: SolicitudDetailApiItem = await response.json();
  return mapDetailApiItem(item);
}

/**
 * Permanently delete a cancelled solicitud as director.
 */
export async function eliminarSolicitud(
  id: number,
  token: string,
): Promise<void> {
  const response = await fetch(`${API_URL}/api/solicitudes/${id}/eliminar/`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(
      body.detail || body.message || "Error al eliminar la solicitud",
    );
  }
}

/**
 * Cancel an approved solicitud as director.
 * Deletes the approval and reverts to cancelled state.
 */
export async function cancelarSolicitud(
  id: number,
  token: string,
): Promise<SolicitudExtraccion> {
  const response = await fetch(`${API_URL}/api/solicitudes/${id}/cancelar/`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(
      body.detail || body.message || "Error al cancelar la solicitud",
    );
  }

  const item: SolicitudDetailApiItem = await response.json();
  return mapDetailApiItem(item);
}

/**
 * Reject a solicitud as director.
 * Sends JSON with observaciones (required).
 */
export async function rechazarSolicitud(
  id: number,
  token: string,
  observaciones: string,
): Promise<SolicitudExtraccion> {
  const response = await fetch(`${API_URL}/api/solicitudes/${id}/rechazar/`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ observaciones }),
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(
      body.detail || body.message || "Error al rechazar la solicitud",
    );
  }

  const item: SolicitudDetailApiItem = await response.json();
  return mapDetailApiItem(item);
}
