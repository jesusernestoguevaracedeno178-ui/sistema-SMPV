import type {
  CreateInformeData,
  CreateSolicitudData,
  EstadoInforme,
  Informe,
  InformeApiItem,
  SolicitudExtraccionDetail,
  UpdateInformeData,
} from "./types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export interface FetchInformesParams {
  token: string;
  page?: number;
  search?: string;
}

export interface FetchInformesResponse {
  informes: Informe[];
  totalCount: number;
  totalPages: number;
}

/** Map snake_case API item to Informe domain type. */
function mapApiItem(v: InformeApiItem): Informe {
  return {
    id: v.id,
    alerta_preventiva: v.alerta_preventiva,
    observaciones: v.observaciones,
    fecha_mantenimiento: v.fecha_mantenimiento,
    fecha_creacion: v.fecha_creacion,
    tecnico: v.tecnico,
    solicitud_extraccion: v.solicitud_extraccion ?? undefined,
    vehiculo_matricula: v.vehiculo_info?.matricula,
    vehiculo_modelo: v.vehiculo_info?.modelo,
    estado: (v.estado as EstadoInforme) || undefined,
    estado_display: v.estado_display || undefined,
  };
}

/**
 * Fetch paginated list of informes from the backend.
 */
export async function fetchInformes(
  params: FetchInformesParams,
): Promise<FetchInformesResponse> {
  const { token, page = 1, search } = params;

  const url = new URL(`${API_URL}/api/informes/`);
  url.searchParams.set("page", String(page));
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
      body.detail || body.message || "Error al obtener informes",
    );
  }

  const raw: {
    count: number;
    next: string | null;
    previous: string | null;
    results: InformeApiItem[];
  } = await response.json();

  const informes = raw.results.map(mapApiItem);
  const totalPages = Math.max(1, Math.ceil(raw.count / 20));

  return { informes, totalCount: raw.count, totalPages };
}

/**
 * Create a new InformeMantenimiento via POST /api/alertas/{alertaId}/informe/.
 */
export async function createInforme(
  token: string,
  alertaId: number,
  data: CreateInformeData,
): Promise<Informe> {
  const response = await fetch(
    `${API_URL}/api/alertas/${alertaId}/informe/`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    },
  );

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(
      body.detail || body.message || "Error al crear el informe",
    );
  }

  const item: InformeApiItem = await response.json();
  return mapApiItem(item);
}

/**
 * Fetch a single InformeMantenimiento by ID via GET /api/informes/{id}/.
 */
export async function fetchInforme(
  token: string,
  id: number,
): Promise<Informe> {
  const response = await fetch(`${API_URL}/api/informes/${id}/`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(
      body.detail || body.message || "Error al obtener el informe",
    );
  }

  const item: InformeApiItem = await response.json();
  return mapApiItem(item);
}

/**
 * Update estado and/or observaciones via PATCH /api/informes/{id}/.
 */
export async function updateInforme(
  token: string,
  id: number,
  data: UpdateInformeData,
): Promise<Informe> {
  const response = await fetch(`${API_URL}/api/informes/${id}/`, {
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
      body.detail || body.message || "Error al actualizar el informe",
    );
  }

  const item: InformeApiItem = await response.json();
  return mapApiItem(item);
}

/**
 * Mark informe as completado and transition linked alerta via POST /api/informes/{id}/completar/.
 */
export async function completarInforme(
  token: string,
  id: number,
): Promise<Informe> {
  const response = await fetch(`${API_URL}/api/informes/${id}/completar/`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(
      body.detail || body.message || "Error al completar el informe",
    );
  }

  const item: InformeApiItem = await response.json();
  return mapApiItem(item);
}

/**
 * Fetch solicitudes for an informe via GET /api/informes/{id}/solicitudes/.
 */
export async function fetchSolicitudes(
  token: string,
  informeId: number,
): Promise<SolicitudExtraccionDetail[]> {
  const response = await fetch(
    `${API_URL}/api/informes/${informeId}/solicitudes/`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    },
  );

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(
      body.detail || body.message || "Error al obtener solicitudes",
    );
  }

  const raw = await response.json();
  // DRF paginated response
  if (raw && typeof raw === "object" && "results" in raw) {
    return raw.results as SolicitudExtraccionDetail[];
  }
  // Plain array response
  if (Array.isArray(raw)) return raw as SolicitudExtraccionDetail[];
  return [];
}

/**
 * Create a new solicitud for an informe via POST /api/informes/{id}/solicitudes/.
 */
export async function createSolicitud(
  token: string,
  informeId: number,
  data: CreateSolicitudData,
): Promise<SolicitudExtraccionDetail> {
  const response = await fetch(
    `${API_URL}/api/informes/${informeId}/solicitudes/`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    },
  );

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(
      body.detail || body.message || "Error al crear la solicitud",
    );
  }

  return (await response.json()) as SolicitudExtraccionDetail;
}
