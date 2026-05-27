import type { DashboardData, DashboardApiError, ReliabilityData } from "./types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

/** Maps Django get_estado_display() values to internal statusConfig keys. */
const STATUS_DISPLAY_TO_KEY: Record<string, string> = {
  Activo: "activo",
  "En Taller": "en_taller",
  "Fuera de Servicio": "fuera_de_servicio",
};

/** Normalize a vehicle status display value to the internal key used by statusConfig. */
export function normalizeVehicleStatus(status: string): string {
  return STATUS_DISPLAY_TO_KEY[status] ?? status;
}

export async function fetchDashboard(token: string): Promise<DashboardData> {
  const response = await fetch(`${API_URL}/api/dashboard/`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw {
      message: data.detail || data.message || "Error al obtener datos del dashboard",
      status: response.status,
      detail: data.detail,
    } as DashboardApiError;
  }

  const data: DashboardData = await response.json();

  // Normalize vehicle statuses from Django display values to internal keys
  if (data.vehicles) {
    data.vehicles = data.vehicles.map((v) => ({
      ...v,
      status: normalizeVehicleStatus(v.status ?? ""),
    }));
  }

  return data;
}

export async function fetchReliability(token: string): Promise<ReliabilityData> {
  const response = await fetch(`${API_URL}/api/dashboard/reliability/`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw {
      message: data.detail || data.message || "Error al obtener datos de confiabilidad",
      status: response.status,
      detail: data.detail,
    } as DashboardApiError;
  }

  const data: ReliabilityData = await response.json();
  return data;
}
