import type {
  Vehicle,
  VehicleApiItem,
  VehicleKpi,
  LimiteVehiculo,
  ConsumoMensual,
  ConsumoSummary,
  DailyRecord,
  DailyRecordsApiResponse,
  DailyRecordFormData,
  ConsumoDiarioEntry,
} from "./types";
import { computeFleetKpi } from "./kpi-utils";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

// ─── Types ──────────────────────────────────────────────────────────────

export interface FetchVehiculosParams {
  token: string;
  page?: number;
  search?: string;
  estado?: string;
  page_size?: number;
}

export interface FetchVehiculosResponse {
  vehicles: Vehicle[];
  totalCount: number;
  totalPages: number;
  kpi: VehicleKpi;
}

interface FetchRecordsOptions {
  page?: number;
  page_size?: number;
}

// ─── Helpers ────────────────────────────────────────────────────────────

/** Map snake_case API item to camelCase Vehicle domain type. */
function mapApiItem(v: VehicleApiItem): Vehicle {
  return {
    id: v.id,
    plate: v.matricula,
    model: v.modelo,
    brand: v.brand ?? "",
    year: v.year ?? new Date().getFullYear(),
    type: v.type as Vehicle["type"],
    status: v.estado as Vehicle["status"],
    availability: v.estado === "activo",
    fuelConsumption: v.fuel_consumption ?? 0,
    lastMaintenanceDate: v.last_maint_date ?? null,
    nextMaintenance: v.next_maint_date ?? "",
  };
}

/** Extract error detail from a failed response. */
async function extractError(res: Response): Promise<string> {
  try {
    const body = await res.json();
    if (body.detail) return body.detail;
    if (typeof body === "string") return body;
  } catch {
    // ignore parse failures
  }
  return "";
}

/** Throw an error with a meaningful message from a response. */
async function handleError(res: Response, fallback: string): Promise<never> {
  const detail = await extractError(res);
  throw new Error(detail || fallback);
}

// ─── Vehicle List ───────────────────────────────────────────────────────

/**
 * Fetch paginated, filterable vehicle list from the backend.
 * Also computes fleet KPIs from the returned vehicles.
 */
export async function fetchVehiculos(
  params: FetchVehiculosParams,
): Promise<FetchVehiculosResponse> {
  const { token, page = 1, search, estado, page_size } = params;

  const searchParams = new URLSearchParams();
  searchParams.set("page", String(page));
  if (search) searchParams.set("search", search);
  if (estado && estado !== "todos") searchParams.set("estado", estado);
  if (page_size !== undefined) searchParams.set("page_size", String(page_size));

  const url = `${API_URL}/api/vehiculos/?${searchParams.toString()}`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    await handleError(res, "Error al obtener vehículos");
  }

  const data = await res.json();

  const vehicles: Vehicle[] = (data.results ?? []).map(mapApiItem);
  const totalCount: number = data.count ?? 0;
  const totalPages: number = Math.ceil(totalCount / 20) || 1;
  const kpi: VehicleKpi = computeFleetKpi(vehicles);

  return { vehicles, totalCount, totalPages, kpi };
}

// ─── Fleet KPIs (separate endpoint) ─────────────────────────────────────

/**
 * Fetch fleet-level KPIs from the backend.
 * Falls back to page-level KPI if this endpoint is unavailable.
 */
export async function fetchVehiculosKpi(token: string): Promise<VehicleKpi> {
  const url = `${API_URL}/api/vehiculos/kpi/`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    await handleError(res, "Error al obtener KPIs de flota");
  }

  return res.json() as Promise<VehicleKpi>;
}

// ─── Daily Records ──────────────────────────────────────────────────────

/**
 * Fetch daily records for a specific vehicle.
 */
export async function fetchDailyRecords(
  token: string,
  vehicleId: number,
  options?: FetchRecordsOptions,
): Promise<DailyRecordsApiResponse> {
  const searchParams = new URLSearchParams();
  if (options?.page) searchParams.set("page", String(options.page));
  if (options?.page_size)
    searchParams.set("page_size", String(options.page_size));

  const qs = searchParams.toString();
  const url = `${API_URL}/api/vehiculos/${vehicleId}/registros/${qs ? `?${qs}` : ""}`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    await handleError(res, "Error al obtener registros diarios");
  }

  return res.json() as Promise<DailyRecordsApiResponse>;
}

/**
 * Create a new daily record for a vehicle.
 */
export async function createDailyRecord(
  token: string,
  vehicleId: number,
  data: DailyRecordFormData,
): Promise<DailyRecord> {
  const url = `${API_URL}/api/vehiculos/${vehicleId}/registros/`;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    await handleError(res, "Error al crear registro diario");
  }

  return res.json() as Promise<DailyRecord>;
}

// ─── Consumption Summary ────────────────────────────────────────────────

/**
 * Fetch consumption summary for a vehicle.
 */
export async function fetchConsumo(
  token: string,
  vehicleId: number,
): Promise<ConsumoSummary> {
  const url = `${API_URL}/api/vehiculos/${vehicleId}/consumo/`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    await handleError(res, "Error al obtener consumo");
  }

  return res.json() as Promise<ConsumoSummary>;
}

// ─── Consumo Diario ─────────────────────────────────────────────────────

/**
 * Create a daily consumption entry (POST /api/vehiculos/{id}/registros/).
 */
export async function createConsumoDiario(
  token: string,
  vehicleId: number,
  data: DailyRecordFormData,
): Promise<ConsumoDiarioEntry> {
  const url = `${API_URL}/api/vehiculos/${vehicleId}/registros/`;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    await handleError(res, "Error al crear registro de consumo");
  }

  return res.json() as Promise<ConsumoDiarioEntry>;
}

// ─── Monthly Consumption ────────────────────────────────────────────────

/**
 * Fetch monthly consumption for a vehicle (GET /api/vehiculos/{id}/consumo-mensual/).
 */
export async function fetchConsumoMensual(
  token: string,
  vehicleId: number,
  year: number,
  month: number,
): Promise<ConsumoMensual> {
  const url = `${API_URL}/api/vehiculos/${vehicleId}/consumo-mensual/?year=${year}&month=${month}`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    await handleError(res, "Error al obtener consumo mensual");
  }

  return res.json() as Promise<ConsumoMensual>;
}

// ─── Vehicle Limits ─────────────────────────────────────────────────────

/**
 * Fetch vehicle consumption limits (GET /api/vehiculos/{id}/limites/).
 */
export async function fetchLimites(
  token: string,
  vehicleId: number,
): Promise<LimiteVehiculo> {
  const url = `${API_URL}/api/vehiculos/${vehicleId}/limites/`;

  const res = await fetch(url, {
    method: "GET",
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    await handleError(res, "Error al obtener límites");
  }

  return res.json() as Promise<LimiteVehiculo>;
}

/**
 * Update vehicle consumption limits (PUT /api/vehiculos/{id}/limites/).
 */
export async function updateLimites(
  token: string,
  vehicleId: number,
  data: LimiteVehiculo,
): Promise<LimiteVehiculo> {
  const url = `${API_URL}/api/vehiculos/${vehicleId}/limites/`;

  const res = await fetch(url, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    await handleError(res, "Error al actualizar límites");
  }

  return res.json() as Promise<LimiteVehiculo>;
}

// ─── Create Vehicle ─────────────────────────────────────────────────────

/**
 * Create a new vehicle (POST /api/vehiculos/).
 */
export async function createVehiculo(
  data: Record<string, unknown>,
  token: string,
): Promise<Vehicle> {
  const url = `${API_URL}/api/vehiculos/`;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    await handleError(res, "Error al crear vehículo");
  }

  const apiItem = (await res.json()) as VehicleApiItem;
  return mapApiItem(apiItem);
}
