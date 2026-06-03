import { describe, it, expect, vi, afterEach } from "vitest";
import { fetchAlertas, fetchAlerta } from "../api";
import type { VehiculoInfo } from "../types";

const TOKEN = "test-access-token";

function buildVehiculo(overrides: Partial<VehiculoInfo> = {}): VehiculoInfo {
  return {
    id: 1,
    matricula: "AA001AA",
    modelo: "Hilux",
    ...overrides,
  };
}

function buildApiItem(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: 1,
    vehiculo: buildVehiculo(),
    tipo_alerta: "mantenimiento",
    tipo_alerta_display: "Mantenimiento",
    estado: "pendiente",
    estado_display: "Pendiente",
    fecha_programada: "2026-06-01T00:00:00Z",
    detalle: "Cambio de aceite programado",
    fecha_creacion: "2026-05-24T10:00:00Z",
    ...overrides,
  };
}

function buildApiResponse(
  overrides: Partial<{
    count: number;
    results: Record<string, unknown>[];
  }> = {},
) {
  const results = overrides.results ?? [buildApiItem()];
  return {
    count: overrides.count ?? results.length,
    next: null,
    previous: null,
    results,
  };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("fetchAlertas", () => {
  it("sends auth header with Bearer token", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await fetchAlertas({ token: TOKEN });

    const calledOpts = mockFetch.mock.calls[0][1] as RequestInit;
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

    await fetchAlertas({ token: TOKEN });

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).toContain("page=1");
  });

  it("passes page param", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse({ count: 25 })),
    });
    vi.stubGlobal("fetch", mockFetch);

    await fetchAlertas({ token: TOKEN, page: 2 });

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).toContain("page=2");
  });

  it("passes estado param when not 'todos'", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await fetchAlertas({ token: TOKEN, estado: "pendiente" });

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).toContain("estado=pendiente");
  });

  it("omits estado param when 'todos'", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await fetchAlertas({ token: TOKEN, estado: "todos" });

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).not.toContain("estado=");
  });

  it("passes search param when provided", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await fetchAlertas({ token: TOKEN, search: "freno" });

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).toContain("search=freno");
  });

  it("omits search param when not provided", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await fetchAlertas({ token: TOKEN });

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).not.toContain("search=");
  });

  it("maps snake_case API response to camelCase Alerta with nested vehiculo fields", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve(
            buildApiResponse({
              results: [
                buildApiItem({
                  id: 42,
                  vehiculo: buildVehiculo({
                    id: 5,
                    matricula: "ZZ999ZZ",
                    modelo: "Ranger",
                  }),
                  tipo_alerta: "revision",
                  tipo_alerta_display: "Revisión",
                  estado: "en_curso",
                  estado_display: "En Curso",
                  detalle: "Revisión de frenos",
                }),
              ],
            }),
          ),
      }),
    );

    const result = await fetchAlertas({ token: TOKEN });
    const a = result.alertas[0];

    expect(a.id).toBe(42);
    expect(a.vehiculo).toBe(5);
    expect(a.vehiculo_matricula).toBe("ZZ999ZZ");
    expect(a.vehiculo_modelo).toBe("Ranger");
    expect(a.tipo_alerta).toBe("revision");
    expect(a.tipo_alerta_display).toBe("Revisión");
    expect(a.estado).toBe("en_curso");
    expect(a.estado_display).toBe("En Curso");
    expect(a.detalle).toBe("Revisión de frenos");
    expect(a.fecha_creacion).toBe("2026-05-24T10:00:00Z");
    expect(a.fecha_programada).toBe("2026-06-01T00:00:00Z");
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
                ...buildApiItem({ id: i + 1 }),
              })),
            }),
          ),
      }),
    );

    const result = await fetchAlertas({ token: TOKEN });
    expect(result.totalCount).toBe(45);
    expect(result.totalPages).toBe(3);
    expect(result.alertas).toHaveLength(20);
  });

  it("uses empty array when API returns no results", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(buildApiResponse({ results: [], count: 0 })),
      }),
    );

    const result = await fetchAlertas({ token: TOKEN });
    expect(result.alertas).toEqual([]);
    expect(result.totalCount).toBe(0);
    expect(result.totalPages).toBe(1);
  });

  it("throws error with backend detail on non-ok response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        json: () => Promise.resolve({ detail: "Server error" }),
      }),
    );

    await expect(fetchAlertas({ token: TOKEN })).rejects.toThrow(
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

    await expect(fetchAlertas({ token: TOKEN })).rejects.toThrow(
      "Error al obtener alertas",
    );
  });

  it("throws on network error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new TypeError("Failed to fetch")),
    );

    await expect(fetchAlertas({ token: TOKEN })).rejects.toThrow(TypeError);
    await expect(fetchAlertas({ token: TOKEN })).rejects.toThrow(
      "Failed to fetch",
    );
  });
});

describe("fetchAlerta", () => {
  it("sends GET request with auth header", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiItem()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await fetchAlerta(42, TOKEN);

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    const calledOpts = mockFetch.mock.calls[0][1] as RequestInit;
    expect(calledUrl).toContain("/api/alertas/42/");
    expect((calledOpts.headers as Record<string, string>).Authorization).toBe(
      `Bearer ${TOKEN}`,
    );
  });

  it("returns mapped Alerta on success", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve(
            buildApiItem({
              id: 7,
              vehiculo: buildVehiculo({ id: 3, matricula: "BB222BB", modelo: "Gol" }),
              tipo_alerta: "cambio_pieza",
              estado: "pendiente",
            }),
          ),
      }),
    );

    const result = await fetchAlerta(7, TOKEN);
    expect(result.id).toBe(7);
    expect(result.vehiculo).toBe(3);
    expect(result.vehiculo_matricula).toBe("BB222BB");
    expect(result.tipo_alerta).toBe("cambio_pieza");
  });

  it("throws 404 error when alerta not found", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
        json: () => Promise.resolve({ detail: "No encontrado." }),
      }),
    );

    await expect(fetchAlerta(999, TOKEN)).rejects.toThrow("No encontrado.");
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

    await expect(fetchAlerta(1, TOKEN)).rejects.toThrow(
      "Error al obtener la alerta",
    );
  });
});
