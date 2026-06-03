import type {
  Alerta,
  AlertaApiItem,
  AlertaStatus,
  TipoAlerta,
} from "./types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export interface FetchAlertasParams {
  token: string;
  page?: number;
  estado?: AlertaStatus | "todos";
  search?: string;
}

export interface FetchAlertasResponse {
  alertas: Alerta[];
  totalCount: number;
  totalPages: number;
}

/** Map snake_case API item to camelCase Alerta domain type. */
function mapApiItem(v: AlertaApiItem): Alerta {
  return {
    id: v.id,
    vehiculo: v.vehiculo.id,
    vehiculo_matricula: v.vehiculo.matricula,
    vehiculo_modelo: v.vehiculo.modelo,
    tipo_alerta: v.tipo_alerta as TipoAlerta,
    tipo_alerta_display: v.tipo_alerta_display,
    estado: v.estado as AlertaStatus,
    estado_display: v.estado_display,
    fecha_programada: v.fecha_programada,
    detalle: v.detalle,
    fecha_creacion: v.fecha_creacion,
  };
}

/**
 * Fetch paginated, filterable alerta list from the backend.
 */
export async function fetchAlertas(
  params: FetchAlertasParams,
): Promise<FetchAlertasResponse> {
  const { token, page = 1, estado, search } = params;

  const url = new URL(`${API_URL}/api/alertas/`);
  url.searchParams.set("page", String(page));
  if (estado && estado !== "todos") url.searchParams.set("estado", estado);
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
      body.detail || body.message || "Error al obtener alertas",
    );
  }

  const raw: {
    count: number;
    next: string | null;
    previous: string | null;
    results: AlertaApiItem[];
  } = await response.json();

  const alertas = raw.results.map(mapApiItem);
  const totalPages = Math.max(1, Math.ceil(raw.count / 20));

  return { alertas, totalCount: raw.count, totalPages };
}

/**
 * Fetch a single alerta by ID.
 */
export async function fetchAlerta(
  id: number,
  token: string,
): Promise<Alerta> {
  const response = await fetch(`${API_URL}/api/alertas/${id}/`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(
      body.detail || body.message || "Error al obtener la alerta",
    );
  }

  const item: AlertaApiItem = await response.json();
  return mapApiItem(item);
}
