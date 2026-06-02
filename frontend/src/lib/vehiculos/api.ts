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
  HistorialResponse,
} from "./types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

// ─── Types ──────────────────────────────────────────────────────────────

export interface FetchVehiculosParams {
  token: string;
  page?: number;
  search?: string;
  estado?: string;
  page_size?: number;
  tipo?: string;
  year_min?: string;
  year_max?: string;
}

export interface FetchVehiculosResponse {
  vehicles: Vehicle[];
  totalCount: number;
  totalPages: number;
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
 * Fleet KPIs are fetched separately via fetchVehiculosKpi.
 */
export async function fetchVehiculos(
  params: FetchVehiculosParams,
): Promise<FetchVehiculosResponse> {
  const { token, page = 1, search, estado, page_size, tipo, year_min, year_max } = params;

  const searchParams = new URLSearchParams();
  searchParams.set("page", String(page));
  if (search) searchParams.set("search", search);
  if (estado && estado !== "todos") searchParams.set("estado", estado);
  if (page_size !== undefined) searchParams.set("page_size", String(page_size));
  if (tipo) searchParams.set("tipo", tipo);
  if (year_min) searchParams.set("year_min", year_min);
  if (year_max) searchParams.set("year_max", year_max);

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

  return { vehicles, totalCount, totalPages };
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

// ─── Update Vehicle ────────────────────────────────────────────────────

/**
 * Update an existing vehicle (PUT /api/vehiculos/{id}/).
 */
export async function updateVehiculo(
  id: number,
  data: Record<string, unknown>,
  token: string,
): Promise<Vehicle> {
  const url = `${API_URL}/api/vehiculos/${id}/`;

  const res = await fetch(url, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    await handleError(res, "Error al actualizar vehículo");
  }

  const apiItem = (await res.json()) as VehicleApiItem;
  return mapApiItem(apiItem);
}

// ─── Fetch Single Vehicle ──────────────────────────────────────────────

/**
 * Fetch a single vehicle by ID (GET /api/vehiculos/{id}/).
 */
export async function fetchVehiculo(
  id: number,
  token: string,
): Promise<Vehicle> {
  const url = `${API_URL}/api/vehiculos/${id}/`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    if (res.status === 404) throw new Error("Vehículo no encontrado");
    await handleError(res, "Error al obtener vehículo");
  }

  const apiItem = (await res.json()) as VehicleApiItem;
  return mapApiItem(apiItem);
}

// ─── Delete Vehicle ────────────────────────────────────────────────────

/**
 * Delete a vehicle (DELETE /api/vehiculos/{id}/ → 204).
 */
export async function deleteVehiculo(
  id: number,
  token: string,
): Promise<void> {
  const url = `${API_URL}/api/vehiculos/${id}/`;

  const res = await fetch(url, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    await handleError(res, "Error al eliminar vehículo");
  }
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

// ─── Averías by Vehicle ──────────────────────────────────────────────────

/**
 * Fetch averías for a specific vehicle.
 * GET /api/averias/?vehiculo={vehicleId}
 */
export async function fetchVehicleAverias(
  token: string,
  vehicleId: number,
  page?: number,
): Promise<import("./types").AveriasApiResponse> {
  const searchParams = new URLSearchParams();
  searchParams.set("vehiculo", String(vehicleId));
  if (page) searchParams.set("page", String(page));
  const url = `${API_URL}/api/averias/?${searchParams.toString()}`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    await handleError(res, "Error al obtener averías");
  }

  return res.json() as Promise<import("./types").AveriasApiResponse>;
}

// ─── Alertas by Vehicle ──────────────────────────────────────────────────

/**
 * Fetch alertas for a specific vehicle.
 * GET /api/alertas/?vehiculo__id={vehicleId}
 */
export async function fetchVehicleAlertas(
  token: string,
  vehicleId: number,
  page?: number,
): Promise<import("./types").AlertasApiResponse> {
  const searchParams = new URLSearchParams();
  searchParams.set("vehiculo__id", String(vehicleId));
  if (page) searchParams.set("page", String(page));
  const url = `${API_URL}/api/alertas/?${searchParams.toString()}`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    await handleError(res, "Error al obtener alertas");
  }

  return res.json() as Promise<import("./types").AlertasApiResponse>;
}

// ─── Vehicle History ───────────────────────────────────────────────────

/**
 * Fetch the unified timeline for a vehicle.
 * Returns items sorted by date DESC with tipo discriminator.
 */
export async function fetchVehicleHistory(
  token: string,
  vehicleId: number,
  page?: number,
): Promise<HistorialResponse> {
  const searchParams = new URLSearchParams();
  if (page) searchParams.set("page", String(page));
  const qs = searchParams.toString();
  const url = `${API_URL}/api/vehiculos/${vehicleId}/historial/${qs ? `?${qs}` : ""}`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    if (res.status === 404) throw new Error("Vehículo no encontrado");
    await handleError(res, "Error al cargar el historial");
  }

  return res.json() as Promise<HistorialResponse>;
}
