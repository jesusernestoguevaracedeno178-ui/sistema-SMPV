import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { fetchVehiculos, fetchDailyRecords, createDailyRecord, fetchConsumo, createConsumoDiario, fetchConsumoMensual, fetchLimites, updateLimites, updateVehiculo, deleteVehiculo } from "../api";
import type { LimiteVehiculo, ConsumoMensual } from "../types";

const TOKEN = "test-access-token";

/** Minimal DRF-style paginated response (snake_case). */
function buildApiResponse(
  overrides: Partial<{
    count: number;
    results: Record<string, unknown>[];
  }> = {},
) {
  const results = overrides.results ?? [
    {
      id: 1,
      matricula: "AA001AA",
      modelo: "Hilux",
      brand: "Toyota",
      year: 2022,
      type: "camioneta",
      estado: "activo",
      kilometraje_actual: 50000,
      fuel_consumption: 9.5,
      last_maint_date: "2026-04-15",
      next_maint_date: "2026-07-15T00:00:00Z",
      operador_id: 1,
      operador_nombre: "operador1",
    },
  ];

  return {
    count: overrides.count ?? results.length,
    next: null,
    previous: null,
    results,
  };
}

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(new Date("2026-05-23"));
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("fetchVehiculos", () => {
  it("sends auth header with token", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await fetchVehiculos({ token: TOKEN });

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    const calledOpts = mockFetch.mock.calls[0][1] as RequestInit;
    expect(calledUrl).toContain("/api/vehiculos/");
    expect((calledOpts.headers as Record<string, string>).Authorization).toBe(
      `Bearer ${TOKEN}`,
    );
  });

  it("requests page=1 by default", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await fetchVehiculos({ token: TOKEN });

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).toContain("page=1");
  });

  it("passes page param", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse({ count: 25 })),
    });
    vi.stubGlobal("fetch", mockFetch);

    await fetchVehiculos({ token: TOKEN, page: 2 });

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).toContain("page=2");
  });

  it("passes search param", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await fetchVehiculos({ token: TOKEN, search: "ACT" });

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).toContain("search=ACT");
  });

  it("passes estado param when not 'todos'", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await fetchVehiculos({ token: TOKEN, estado: "en_taller" });

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).toContain("estado=en_taller");
  });

  it("omits estado param when 'todos'", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await fetchVehiculos({ token: TOKEN, estado: "todos" });

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).not.toContain("estado=");
  });

  it("omits empty search", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await fetchVehiculos({ token: TOKEN, search: "" });

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).not.toContain("search=");
  });

  it("transforms snake_case API response to camelCase Vehicle", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve(
            buildApiResponse({
              results: [
                {
                  id: 42,
                  matricula: "ZZ999ZZ",
                  modelo: "Ranger",
                  brand: "Ford",
                  year: 2023,
                  type: "camioneta",
                  estado: "en_taller",
                  kilometraje_actual: 75000,
                  fuel_consumption: 10.2,
                  last_maint_date: "2026-03-10",
                  next_maint_date: "2026-06-10T00:00:00Z",
                  operador_id: 2,
                  operador_nombre: "operador2",
                },
              ],
            }),
          ),
      }),
    );

    const result = await fetchVehiculos({ token: TOKEN });
    const v = result.vehicles[0];

    expect(v.id).toBe(42);
    expect(v.plate).toBe("ZZ999ZZ");
    expect(v.model).toBe("Ranger");
    expect(v.brand).toBe("Ford");
    expect(v.year).toBe(2023);
    expect(v.type).toBe("camioneta");
    expect(v.status).toBe("en_taller");
    expect(v.availability).toBe(false);
    expect(v.fuelConsumption).toBe(10.2);
    expect(v.lastMaintenanceDate).toBe("2026-03-10");
    expect(v.nextMaintenance).toBe("2026-06-10T00:00:00Z");
  });

  it("sets availability=true when estado=activo", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve(
            buildApiResponse({
              results: [
                {
                  id: 1,
                  matricula: "AA001AA",
                  modelo: "Hilux",
                  brand: "Toyota",
                  year: 2022,
                  type: "camioneta",
                  estado: "activo",
                  kilometraje_actual: 50000,
                  fuel_consumption: 9.5,
                  last_maint_date: "2026-04-15",
                  next_maint_date: "2026-07-15T00:00:00Z",
                  operador_id: 1,
                  operador_nombre: "operador1",
                },
              ],
            }),
          ),
      }),
    );

    const result = await fetchVehiculos({ token: TOKEN });
    expect(result.vehicles[0].availability).toBe(true);
  });

  it("sets availability=false when estado=en_taller", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve(
            buildApiResponse({
              results: [
                {
                  id: 1,
                  matricula: "AA001AA",
                  modelo: "Hilux",
                  brand: "Toyota",
                  year: 2022,
                  type: "camioneta",
                  estado: "en_taller",
                  kilometraje_actual: 50000,
                  fuel_consumption: 9.5,
                  last_maint_date: "2026-04-15",
                  next_maint_date: "2026-07-15T00:00:00Z",
                  operador_id: 1,
                  operador_nombre: "operador1",
                },
              ],
            }),
          ),
      }),
    );

    const result = await fetchVehiculos({ token: TOKEN });
    expect(result.vehicles[0].availability).toBe(false);
  });

  it("returns totalCount and totalPages from paginated response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve(
            buildApiResponse({
              count: 45,
              results: Array.from({ length: 20 }, (_, i) => ({
                id: i + 1,
                matricula: `VEH${String(i + 1).padStart(3, "0")}`,
                modelo: "Modelo",
                brand: "Marca",
                year: 2022,
                type: "sedan",
                estado: "activo",
                kilometraje_actual: 10000,
                fuel_consumption: 7.0,
                last_maint_date: "2026-01-01",
                next_maint_date: "2026-04-01T00:00:00Z",
                operador_id: 1,
                operador_nombre: "operador1",
              })),
            }),
          ),
      }),
    );

    const result = await fetchVehiculos({ token: TOKEN });
    expect(result.totalCount).toBe(45);
    expect(result.totalPages).toBe(3);
    expect(result.vehicles).toHaveLength(20);
  });

  it("passes tipo param when non-empty", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await fetchVehiculos({ token: TOKEN, tipo: "suv" });

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).toContain("tipo=suv");
  });

  it("omits tipo param when empty string", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await fetchVehiculos({ token: TOKEN, tipo: "" });

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).not.toContain("tipo=");
  });

  it("passes year_min param", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await fetchVehiculos({ token: TOKEN, year_min: "2020" });

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).toContain("year_min=2020");
  });

  it("passes year_max param", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await fetchVehiculos({ token: TOKEN, year_max: "2023" });

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).toContain("year_max=2023");
  });

  it("omits year_min when falsy", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await fetchVehiculos({ token: TOKEN, year_min: "" });

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).not.toContain("year_min=");
  });

  it("omits year_max when falsy", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await fetchVehiculos({ token: TOKEN, year_max: "" });

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).not.toContain("year_max=");
  });

  it("sends all advanced params combined", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await fetchVehiculos({
      token: TOKEN,
      tipo: "suv",
      year_min: "2020",
      year_max: "2023",
    });

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).toContain("tipo=suv");
    expect(calledUrl).toContain("year_min=2020");
    expect(calledUrl).toContain("year_max=2023");
  });

  it("no longer returns kpi in fetchVehiculos response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve(
            buildApiResponse({
              results: [
                {
                  id: 1,
                  matricula: "ACT001",
                  modelo: "Hilux",
                  brand: "Toyota",
                  year: 2022,
                  type: "camioneta",
                  estado: "activo",
                  kilometraje_actual: 50000,
                  fuel_consumption: 9.5,
                  last_maint_date: "2026-04-15",
                  next_maint_date: "2026-07-15T00:00:00Z",
                  operador_id: 1,
                  operador_nombre: "operador1",
                },
              ],
            }),
          ),
      }),
    );

    const result = await fetchVehiculos({ token: TOKEN });
    // kpi is no longer computed by fetchVehiculos — use dedicated endpoint instead
    expect(result).not.toHaveProperty("kpi");
  });

  it("throws error on non-ok response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        json: () => Promise.resolve({ detail: "Server error" }),
      }),
    );

    await expect(fetchVehiculos({ token: TOKEN })).rejects.toThrow(
      "Server error",
    );
  });

  it("throws generic error when non-ok response has no detail", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        json: () => Promise.resolve({}),
      }),
    );

    await expect(fetchVehiculos({ token: TOKEN })).rejects.toThrow(
      "Error al obtener vehículos",
    );
  });

  it("throws on network error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new TypeError("Failed to fetch")),
    );

    await expect(fetchVehiculos({ token: TOKEN })).rejects.toThrow(TypeError);
    await expect(fetchVehiculos({ token: TOKEN })).rejects.toThrow(
      "Failed to fetch",
    );
  });
});

// ─── Daily Records API tests ───────────────────────────────────────────

function buildDailyRecordResponse(
  overrides: Partial<{
    count: number;
    results: Record<string, unknown>[];
  }> = {},
) {
  const results = overrides.results ?? [
    {
      id: 1,
      vehicle_id: 1,
      fecha: "2026-05-24",
      km_lectura: 15000,
      litros_combustible: 45.5,
      created_by: 1,
      created_by_name: "operador1",
      created_at: "2026-05-24T10:00:00Z",
    },
  ];

  return {
    count: overrides.count ?? results.length,
    next: null,
    previous: null,
    results,
  };
}

function buildConsumoResponse(
  overrides: Partial<Record<string, unknown>> = {},
) {
  return {
    current_stretch_liters: 95.0,
    km_difference: 200,
    liters_per_km: 0.475,
    accumulated_total: 95.0,
    threshold_exceeded: false,
    ...overrides,
  };
}

describe("fetchDailyRecords", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("sends auth header with token", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildDailyRecordResponse()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await fetchDailyRecords(TOKEN, 1);

    const calledOpts = mockFetch.mock.calls[0][1] as RequestInit;
    expect((calledOpts.headers as Record<string, string>).Authorization).toBe(
      `Bearer ${TOKEN}`,
    );
  });

  it("calls correct URL with vehicle ID", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildDailyRecordResponse()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await fetchDailyRecords(TOKEN, 42);

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).toContain("/api/vehiculos/42/registros/");
  });

  it("passes page param", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildDailyRecordResponse()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await fetchDailyRecords(TOKEN, 1, { page: 2 });

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).toContain("page=2");
  });

  it("passes page_size param when provided", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildDailyRecordResponse()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await fetchDailyRecords(TOKEN, 1, { page_size: 5 });

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).toContain("page_size=5");
  });

  it("returns paginated response with DailyRecord array", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve(
            buildDailyRecordResponse({
              count: 3,
              results: [
                {
                  id: 1,
                  vehicle_id: 1,
                  fecha: "2026-05-24",
                  km_lectura: 15000,
                  litros_combustible: 45.5,
                  created_by: 1,
                  created_by_name: "operador1",
                  created_at: "2026-05-24T10:00:00Z",
                },
                {
                  id: 2,
                  vehicle_id: 1,
                  fecha: "2026-05-23",
                  km_lectura: 14500,
                  litros_combustible: 40.0,
                  created_by: 1,
                  created_by_name: "operador1",
                  created_at: "2026-05-23T10:00:00Z",
                },
              ],
            }),
          ),
      }),
    );

    const result = await fetchDailyRecords(TOKEN, 1);
    expect(result.count).toBe(3);
    expect(result.results).toHaveLength(2);
    expect(result.results[0].km_lectura).toBe(15000);
  });

  it("throws error on non-ok response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 400,
        json: () => Promise.resolve({ detail: "Ya existe un registro para esta fecha" }),
      }),
    );

    await expect(
      fetchDailyRecords(TOKEN, 1),
    ).rejects.toThrow("Ya existe un registro para esta fecha");
  });

  it("throws generic error when non-ok response has no detail", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        json: () => Promise.resolve({}),
      }),
    );

    await expect(fetchDailyRecords(TOKEN, 1)).rejects.toThrow(
      "Error al obtener registros diarios",
    );
  });
});

describe("createDailyRecord", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("sends POST request with auth header", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildDailyRecordResponse().results[0]),
    });
    vi.stubGlobal("fetch", mockFetch);

    await createDailyRecord(TOKEN, 1, {
      fecha: "2026-05-24",
      km_lectura: 15000,
      litros_combustible: 45.5,
    });

    const calledOpts = mockFetch.mock.calls[0][1] as RequestInit;
    expect((calledOpts.headers as Record<string, string>).Authorization).toBe(
      `Bearer ${TOKEN}`,
    );
    expect(calledOpts.method).toBe("POST");
  });

  it("sends correct body", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildDailyRecordResponse().results[0]),
    });
    vi.stubGlobal("fetch", mockFetch);

    await createDailyRecord(TOKEN, 1, {
      fecha: "2026-05-24",
      km_lectura: 15000,
      litros_combustible: 45.5,
    });

    const calledOpts = mockFetch.mock.calls[0][1] as RequestInit;
    const body = JSON.parse(calledOpts.body as string);
    expect(body).toEqual({
      fecha: "2026-05-24",
      km_lectura: 15000,
      litros_combustible: 45.5,
    });
  });

  it("calls correct URL with vehicle ID", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildDailyRecordResponse().results[0]),
    });
    vi.stubGlobal("fetch", mockFetch);

    await createDailyRecord(TOKEN, 7, {
      fecha: "2026-05-24",
      km_lectura: 15000,
      litros_combustible: 45.5,
    });

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).toContain("/api/vehiculos/7/registros/");
  });

  it("returns created DailyRecord on 201", async () => {
    const created = {
      id: 42,
      vehicle_id: 1,
      fecha: "2026-05-24",
      km_lectura: 15000,
      litros_combustible: 45.5,
      created_by: 1,
      created_by_name: "operador1",
      created_at: "2026-05-24T10:00:00Z",
    };
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(created),
      }),
    );

    const result = await createDailyRecord(TOKEN, 1, {
      fecha: "2026-05-24",
      km_lectura: 15000,
      litros_combustible: 45.5,
    });

    expect(result.id).toBe(42);
    expect(result.fecha).toBe("2026-05-24");
    expect(result.km_lectura).toBe(15000);
  });

  it("throws error on non-ok response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 400,
        json: () =>
          Promise.resolve({
            detail: "El kilometraje debe ser mayor al último registro",
          }),
      }),
    );

    await expect(
      createDailyRecord(TOKEN, 1, {
        fecha: "2026-05-24",
        km_lectura: 100,
        litros_combustible: 20,
      }),
    ).rejects.toThrow("El kilometraje debe ser mayor al último registro");
  });
});

describe("fetchConsumo", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("sends auth header with token", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildConsumoResponse()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await fetchConsumo(TOKEN, 1);

    const calledOpts = mockFetch.mock.calls[0][1] as RequestInit;
    expect((calledOpts.headers as Record<string, string>).Authorization).toBe(
      `Bearer ${TOKEN}`,
    );
  });

  it("calls correct URL with vehicle ID", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildConsumoResponse()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await fetchConsumo(TOKEN, 5);

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).toContain("/api/vehiculos/5/consumo/");
  });

  it("returns ConsumoSummary with correct shape", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve(
            buildConsumoResponse({
              current_stretch_liters: 120.5,
              km_difference: 300,
              liters_per_km: 0.402,
              accumulated_total: 200.0,
              threshold_exceeded: true,
            }),
          ),
      }),
    );

    const result = await fetchConsumo(TOKEN, 1);
    expect(result.current_stretch_liters).toBe(120.5);
    expect(result.km_difference).toBe(300);
    expect(result.liters_per_km).toBe(0.402);
    expect(result.accumulated_total).toBe(200.0);
    expect(result.threshold_exceeded).toBe(true);
  });

  it("returns threshold_exceeded false when within limit", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(buildConsumoResponse({ threshold_exceeded: false })),
      }),
    );

    const result = await fetchConsumo(TOKEN, 1);
    expect(result.threshold_exceeded).toBe(false);
  });

  it("throws error on non-ok response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
        json: () => Promise.resolve({ detail: "Vehículo no encontrado" }),
      }),
    );

    await expect(fetchConsumo(TOKEN, 999)).rejects.toThrow(
      "Vehículo no encontrado",
    );
  });

  it("throws generic error when non-ok response has no detail", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        json: () => Promise.resolve({}),
      }),
    );

    await expect(fetchConsumo(TOKEN, 1)).rejects.toThrow(
      "Error al obtener consumo",
    );
  });
});

// ─── createConsumoDiario ─────────────────────────────────────────────────

function buildConsumoDiarioEntry(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: 1,
    vehiculo: 1,
    fecha: "2026-05-24",
    km_lectura: 15000,
    litros_combustible: 45.5,
    created_by: 1,
    created_by_name: "operador1",
    created_at: "2026-05-24T10:00:00Z",
    ...overrides,
  };
}

describe("createConsumoDiario", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("sends POST request with auth header", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildConsumoDiarioEntry()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await createConsumoDiario(TOKEN, 1, {
      fecha: "2026-05-24",
      km_lectura: 15000,
      litros_combustible: 45.5,
    });

    const calledOpts = mockFetch.mock.calls[0][1] as RequestInit;
    expect((calledOpts.headers as Record<string, string>).Authorization).toBe(`Bearer ${TOKEN}`);
    expect(calledOpts.method).toBe("POST");
  });

  it("calls correct URL with vehicle ID", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildConsumoDiarioEntry()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await createConsumoDiario(TOKEN, 7, {
      fecha: "2026-05-24",
      km_lectura: 15000,
      litros_combustible: 45.5,
    });

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).toContain("/api/vehiculos/7/registros/");
  });

  it("sends correct body", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildConsumoDiarioEntry()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await createConsumoDiario(TOKEN, 1, {
      fecha: "2026-05-24",
      km_lectura: 15000,
      litros_combustible: 45.5,
    });

    const calledOpts = mockFetch.mock.calls[0][1] as RequestInit;
    const body = JSON.parse(calledOpts.body as string);
    expect(body).toEqual({
      fecha: "2026-05-24",
      km_lectura: 15000,
      litros_combustible: 45.5,
    });
  });

  it("returns ConsumoDiarioEntry on success", async () => {
    const entry = buildConsumoDiarioEntry({ id: 99, litros_combustible: 30.0 });
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve(entry) }),
    );

    const result = await createConsumoDiario(TOKEN, 1, {
      fecha: "2026-05-24",
      km_lectura: 15000,
      litros_combustible: 30.0,
    });

    expect(result.id).toBe(99);
    expect(result.vehiculo).toBe(1);
    expect(result.litros_combustible).toBe(30.0);
  });

  it("throws on duplicate date error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 409,
        json: () => Promise.resolve({ detail: "Ya existe un registro para esta fecha" }),
      }),
    );

    await expect(
      createConsumoDiario(TOKEN, 1, {
        fecha: "2026-05-24",
        km_lectura: 15000,
        litros_combustible: 45.5,
      }),
    ).rejects.toThrow("Ya existe un registro para esta fecha");
  });

  it("throws generic error on non-ok response with no detail", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        json: () => Promise.resolve({}),
      }),
    );

    await expect(
      createConsumoDiario(TOKEN, 1, {
        fecha: "2026-05-24",
        km_lectura: 15000,
        litros_combustible: 45.5,
      }),
    ).rejects.toThrow("Error al crear registro de consumo");
  });
});

// ─── fetchConsumoMensual ─────────────────────────────────────────────────

function buildConsumoMensual(overrides: Partial<Record<string, unknown>> = {}): ConsumoMensual {
  return {
    year_month: "2026-05",
    combustible_total: 200.5,
    km_total: 3500,
    limite_combustible: 500.0,
    limite_km: 5000.0,
    excede_limite: false,
    alertas: [],
    ...overrides,
  } as ConsumoMensual;
}

describe("fetchConsumoMensual", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("sends auth header", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildConsumoMensual()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await fetchConsumoMensual(TOKEN, 1, 2026, 5);

    const calledOpts = mockFetch.mock.calls[0][1] as RequestInit;
    expect((calledOpts.headers as Record<string, string>).Authorization).toBe(`Bearer ${TOKEN}`);
  });

  it("calls correct URL with vehicle ID and query params", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildConsumoMensual()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await fetchConsumoMensual(TOKEN, 3, 2026, 5);

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).toContain("/api/vehiculos/3/consumo-mensual/");
    expect(calledUrl).toContain("year=2026");
    expect(calledUrl).toContain("month=5");
  });

  it("returns ConsumoMensual with correct shape", async () => {
    const data = buildConsumoMensual({
      combustible_total: 450.0,
      km_total: 4200,
      excede_limite: false,
    });
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve(data) }),
    );

    const result = await fetchConsumoMensual(TOKEN, 1, 2026, 5);
    expect(result.year_month).toBe("2026-05");
    expect(result.combustible_total).toBe(450.0);
    expect(result.km_total).toBe(4200);
    expect(result.excede_limite).toBe(false);
    expect(result.alertas).toEqual([]);
  });

  it("returns excede_limite true and alertas when threshold exceeded", async () => {
    const data = buildConsumoMensual({
      excede_limite: true,
      alertas: [{ id: 1, vehiculo: 1, tipo_alerta: "ALERTA_CONSUMO", mensaje: "Límite de combustible excedido", leida: false, created_at: "2026-05-24T10:00:00Z" }],
    });
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve(data) }),
    );

    const result = await fetchConsumoMensual(TOKEN, 1, 2026, 5);
    expect(result.excede_limite).toBe(true);
    expect(result.alertas).toHaveLength(1);
    expect(result.alertas[0].tipo_alerta).toBe("ALERTA_CONSUMO");
  });

  it("throws on non-ok response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
        json: () => Promise.resolve({ detail: "Vehículo no encontrado" }),
      }),
    );

    await expect(fetchConsumoMensual(TOKEN, 999, 2026, 5)).rejects.toThrow("Vehículo no encontrado");
  });

  it("throws generic error on non-ok with no detail", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        json: () => Promise.resolve({}),
      }),
    );

    await expect(fetchConsumoMensual(TOKEN, 1, 2026, 5)).rejects.toThrow("Error al obtener consumo mensual");
  });
});

// ─── fetchLimites ────────────────────────────────────────────────────────

describe("fetchLimites", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("sends GET request with auth header", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ max_combustible_mensual: 500, max_kilometraje_mensual: 5000 }),
    });
    vi.stubGlobal("fetch", mockFetch);

    await fetchLimites(TOKEN, 1);

    const calledOpts = mockFetch.mock.calls[0][1] as RequestInit;
    expect((calledOpts.headers as Record<string, string>).Authorization).toBe(`Bearer ${TOKEN}`);
    expect(calledOpts.method).toBe("GET");
  });

  it("calls correct URL with vehicle ID", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ max_combustible_mensual: 500, max_kilometraje_mensual: 5000 }),
    });
    vi.stubGlobal("fetch", mockFetch);

    await fetchLimites(TOKEN, 5);

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).toContain("/api/vehiculos/5/limites/");
  });

  it("returns LimiteVehiculo with default values", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ max_combustible_mensual: 500.0, max_kilometraje_mensual: 5000.0 }),
      }),
    );

    const result = await fetchLimites(TOKEN, 1);
    expect(result.max_combustible_mensual).toBe(500.0);
    expect(result.max_kilometraje_mensual).toBe(5000.0);
  });

  it("throws on non-ok response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 403,
        json: () => Promise.resolve({ detail: "No tienes permiso" }),
      }),
    );

    await expect(fetchLimites(TOKEN, 1)).rejects.toThrow("No tienes permiso");
  });
});

// ─── updateLimites ───────────────────────────────────────────────────────

describe("updateLimites", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const newLimits: LimiteVehiculo = {
    max_combustible_mensual: 300.0,
    max_kilometraje_mensual: 4000.0,
  };

  it("sends PUT request with auth header", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(newLimits),
    });
    vi.stubGlobal("fetch", mockFetch);

    await updateLimites(TOKEN, 1, newLimits);

    const calledOpts = mockFetch.mock.calls[0][1] as RequestInit;
    expect((calledOpts.headers as Record<string, string>).Authorization).toBe(`Bearer ${TOKEN}`);
    expect(calledOpts.method).toBe("PUT");
  });

  it("calls correct URL with vehicle ID", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(newLimits),
    });
    vi.stubGlobal("fetch", mockFetch);

    await updateLimites(TOKEN, 3, newLimits);

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).toContain("/api/vehiculos/3/limites/");
  });

  it("sends correct body", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(newLimits),
    });
    vi.stubGlobal("fetch", mockFetch);

    await updateLimites(TOKEN, 1, newLimits);

    const calledOpts = mockFetch.mock.calls[0][1] as RequestInit;
    const body = JSON.parse(calledOpts.body as string);
    expect(body).toEqual(newLimits);
  });

  it("returns updated LimiteVehiculo", async () => {
    const updated = { max_combustible_mensual: 250.0, max_kilometraje_mensual: 3500.0 };
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve(updated) }),
    );

    const result = await updateLimites(TOKEN, 1, updated);
    expect(result.max_combustible_mensual).toBe(250.0);
    expect(result.max_kilometraje_mensual).toBe(3500.0);
  });

  it("throws on non-ok response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 422,
        json: () => Promise.resolve({ detail: "Los valores deben ser positivos" }),
      }),
    );

    await expect(updateLimites(TOKEN, 1, { max_combustible_mensual: -100, max_kilometraje_mensual: 5000 })).rejects.toThrow("Los valores deben ser positivos");
  });

  it("throws generic error on non-ok with no detail", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        json: () => Promise.resolve({}),
      }),
    );

    await expect(updateLimites(TOKEN, 1, newLimits)).rejects.toThrow("Error al actualizar límites");
  });
});

// ─── updateVehiculo ───────────────────────────────────────────────────────

function buildUpdateResponse(
  overrides: Partial<Record<string, unknown>> = {},
) {
  return {
    id: 1,
    matricula: "AA001AA",
    modelo: "Hilux",
    brand: "Toyota",
    year: 2022,
    type: "camioneta",
    estado: "activo",
    kilometraje_actual: 50000,
    fuel_consumption: 9.5,
    last_maint_date: "2026-04-15",
    next_maint_date: "2026-07-15T00:00:00Z",
    operador_id: 1,
    operador_nombre: "operador1",
    ...overrides,
  };
}

describe("updateVehiculo", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("sends PUT request with auth header", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildUpdateResponse()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await updateVehiculo(1, { modelo: "Nuevo Modelo" }, TOKEN);

    const calledOpts = mockFetch.mock.calls[0][1] as RequestInit;
    expect((calledOpts.headers as Record<string, string>).Authorization).toBe(`Bearer ${TOKEN}`);
    expect(calledOpts.method).toBe("PUT");
  });

  it("calls correct URL with vehicle ID", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildUpdateResponse()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await updateVehiculo(42, { brand: "Ford" }, TOKEN);

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).toContain("/api/vehiculos/42/");
  });

  it("sends correct body", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildUpdateResponse()),
    });
    vi.stubGlobal("fetch", mockFetch);

    const data = { modelo: "Ranger", brand: "Ford", year: 2023 };
    await updateVehiculo(1, data, TOKEN);

    const calledOpts = mockFetch.mock.calls[0][1] as RequestInit;
    const body = JSON.parse(calledOpts.body as string);
    expect(body).toEqual(data);
  });

  it("returns mapped Vehicle on success", async () => {
    const apiItem = buildUpdateResponse({
      id: 99,
      matricula: "ZZ999ZZ",
      modelo: "Ranger",
      brand: "Ford",
      year: 2023,
      type: "pickup",
      estado: "en_taller",
    });
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve(apiItem) }),
    );

    const result = await updateVehiculo(99, { modelo: "Ranger" }, TOKEN);
    expect(result.id).toBe(99);
    expect(result.plate).toBe("ZZ999ZZ");
    expect(result.model).toBe("Ranger");
    expect(result.brand).toBe("Ford");
    expect(result.year).toBe(2023);
    expect(result.type).toBe("pickup");
    expect(result.status).toBe("en_taller");
  });

  it("throws error on non-ok response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 400,
        json: () => Promise.resolve({ detail: "Matrícula ya existe" }),
      }),
    );

    await expect(
      updateVehiculo(1, { plate: "DUPE" }, TOKEN),
    ).rejects.toThrow("Matrícula ya existe");
  });

  it("throws generic error on non-ok with no detail", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        json: () => Promise.resolve({}),
      }),
    );

    await expect(
      updateVehiculo(1, { modelo: "X" }, TOKEN),
    ).rejects.toThrow("Error al actualizar vehículo");
  });
});

// ─── deleteVehiculo ───────────────────────────────────────────────────────

describe("deleteVehiculo", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("sends DELETE request with auth header", async () => {
    const mockFetch = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve() });
    vi.stubGlobal("fetch", mockFetch);

    await deleteVehiculo(1, TOKEN);

    const calledOpts = mockFetch.mock.calls[0][1] as RequestInit;
    expect((calledOpts.headers as Record<string, string>).Authorization).toBe(`Bearer ${TOKEN}`);
    expect(calledOpts.method).toBe("DELETE");
  });

  it("calls correct URL with vehicle ID", async () => {
    const mockFetch = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve() });
    vi.stubGlobal("fetch", mockFetch);

    await deleteVehiculo(42, TOKEN);

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).toContain("/api/vehiculos/42/");
  });

  it("resolves on successful delete (204)", async () => {
    const mockFetch = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve() });
    vi.stubGlobal("fetch", mockFetch);

    await expect(deleteVehiculo(1, TOKEN)).resolves.toBeUndefined();
  });

  it("throws error on non-ok response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 403,
        json: () => Promise.resolve({ detail: "No tienes permiso" }),
      }),
    );

    await expect(deleteVehiculo(1, TOKEN)).rejects.toThrow("No tienes permiso");
  });

  it("throws generic error on non-ok with no detail", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        json: () => Promise.resolve({}),
      }),
    );

    await expect(deleteVehiculo(1, TOKEN)).rejects.toThrow("Error al eliminar vehículo");
  });
});
