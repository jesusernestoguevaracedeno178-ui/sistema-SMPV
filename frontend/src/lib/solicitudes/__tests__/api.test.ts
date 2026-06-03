import { describe, it, expect, vi, afterEach } from "vitest";
import {
  fetchSolicitudes,
  fetchSolicitud,
  aprobarSolicitud,
  rechazarSolicitud,
} from "../api";

const TOKEN = "test-access-token";

function buildApiItem(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: 1,
    estado: "pendiente",
    fecha_solicitud: "2026-05-24T10:00:00Z",
    piezas_count: 3,
    tecnico_nombre: "Carlos López",
    vehiculo_dominio: "AA001AA",
    informe_id: 10,
    ...overrides,
  };
}

function buildDetailApiItem(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: 1,
    estado: "pendiente",
    fecha_solicitud: "2026-05-24T10:00:00Z",
    piezas_count: 2,
    tecnico_nombre: "Carlos López",
    vehiculo_dominio: "AA001AA",
    informe_id: 10,
    piezas: [
      { codigo: "PZ-001", descripcion: "Filtro de aceite", cantidad_solicitada: 2 },
    ],
    tecnico: { id: 3, username: "carlosl" },
    vehiculo: { id: 1, dominio: "AA001AA", modelo: "Hilux" },
    aprobacion: null,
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

describe("fetchSolicitudes", () => {
  it("sends auth header with Bearer token", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await fetchSolicitudes(TOKEN);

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

    await fetchSolicitudes(TOKEN);

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).toContain("page=1");
  });

  it("passes page param", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse({ count: 25 })),
    });
    vi.stubGlobal("fetch", mockFetch);

    await fetchSolicitudes(TOKEN, 2);

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).toContain("page=2");
  });

  it("passes estado param when provided", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await fetchSolicitudes(TOKEN, 1, "pendiente");

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).toContain("estado=pendiente");
  });

  it("omits estado param when not provided", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await fetchSolicitudes(TOKEN);

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).not.toContain("estado=");
  });

  it("passes search param when provided", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await fetchSolicitudes(TOKEN, 1, undefined, "juan");

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).toContain("search=juan");
  });

  it("omits search param when not provided", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await fetchSolicitudes(TOKEN);

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).not.toContain("search=");
  });

  it("maps snake_case API items to camelCase domain types", async () => {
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
                  estado: "pendiente",
                  fecha_solicitud: "2026-05-25T10:00:00Z",
                  piezas_count: 5,
                  tecnico_nombre: "Ana Martínez",
                  vehiculo_dominio: "BB222BB",
                  informe_id: 20,
                }),
              ],
            }),
          ),
      }),
    );

    const result = await fetchSolicitudes(TOKEN);
    const s = result.solicitudes[0];

    expect(s.id).toBe(42);
    expect(s.estado).toBe("pendiente");
    expect(s.fecha_solicitud).toBe("2026-05-25T10:00:00Z");
    expect(s.piezas_count).toBe(5);
    expect(s.tecnico_nombre).toBe("Ana Martínez");
    expect(s.vehiculo_dominio).toBe("BB222BB");
    expect(s.informe_id).toBe(20);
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

    const result = await fetchSolicitudes(TOKEN);
    expect(result.totalCount).toBe(45);
    expect(result.totalPages).toBe(3);
    expect(result.solicitudes).toHaveLength(20);
  });

  it("uses empty array when API returns no results", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve(buildApiResponse({ results: [], count: 0 })),
      }),
    );

    const result = await fetchSolicitudes(TOKEN);
    expect(result.solicitudes).toEqual([]);
    expect(result.totalCount).toBe(0);
    expect(result.totalPages).toBe(1);
  });

  it("throws error with backend detail on non-ok response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        json: () => Promise.resolve({ detail: "Error del servidor" }),
      }),
    );

    await expect(fetchSolicitudes(TOKEN)).rejects.toThrow(
      "Error del servidor",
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

    await expect(fetchSolicitudes(TOKEN)).rejects.toThrow(
      "Error al obtener solicitudes",
    );
  });

  it("throws on network error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new TypeError("Failed to fetch")),
    );

    await expect(fetchSolicitudes(TOKEN)).rejects.toThrow(TypeError);
  });
});

describe("fetchSolicitud", () => {
  it("sends GET request with auth header to detail endpoint", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildDetailApiItem()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await fetchSolicitud(42, TOKEN);

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    const calledOpts = mockFetch.mock.calls[0][1] as RequestInit;
    expect(calledUrl).toContain("/api/solicitudes/42/");
    expect((calledOpts.headers as Record<string, string>).Authorization).toBe(
      `Bearer ${TOKEN}`,
    );
  });

  it("returns mapped SolicitudExtraccion on success", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve(
            buildDetailApiItem({
              id: 7,
              estado: "aprobada",
              piezas: [
                {
                  codigo: "PZ-002",
                  descripcion: "Pastillas de freno",
                  cantidad_solicitada: 4,
                },
              ],
              aprobacion: {
                estado: "aprobada",
                observaciones: "OK",
                documento_url: "/media/docs/aprobacion.pdf",
                director_nombre: "Dr. Pérez",
                fecha_decision: "2026-05-25T12:00:00Z",
              },
            }),
          ),
      }),
    );

    const result = await fetchSolicitud(7, TOKEN);
    expect(result.id).toBe(7);
    expect(result.estado).toBe("aprobada");
    expect(result.piezas).toHaveLength(1);
    expect(result.piezas![0].codigo).toBe("PZ-002");
    expect(result.aprobacion?.estado).toBe("aprobada");
    expect(result.aprobacion?.documento_url).toBe(
      "/media/docs/aprobacion.pdf",
    );
    expect(result.aprobacion?.director_nombre).toBe("Dr. Pérez");
  });

  it("throws 404 when solicitud not found", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
        json: () => Promise.resolve({ detail: "No encontrado." }),
      }),
    );

    await expect(fetchSolicitud(999, TOKEN)).rejects.toThrow("No encontrado.");
  });
});

describe("aprobarSolicitud", () => {
  it("sends POST with FormData when observaciones and file are provided", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildDetailApiItem({ estado: "aprobada" })),
    });
    vi.stubGlobal("fetch", mockFetch);

    const file = new File(["pdf-content"], "aprobacion.pdf", {
      type: "application/pdf",
    });
    await aprobarSolicitud(1, TOKEN, "Todo correcto", file);

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    const calledOpts = mockFetch.mock.calls[0][1] as RequestInit;

    expect(calledUrl).toContain("/api/solicitudes/1/aprobar/");
    expect((calledOpts.headers as Record<string, string>).Authorization).toBe(
      `Bearer ${TOKEN}`,
    );
    expect(calledOpts.method).toBe("POST");
    expect(calledOpts.body).toBeInstanceOf(FormData);
  });

  it("sends POST with FormData when no file is provided", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildDetailApiItem({ estado: "aprobada" })),
    });
    vi.stubGlobal("fetch", mockFetch);

    await aprobarSolicitud(1, TOKEN, "Aprobado");

    const calledOpts = mockFetch.mock.calls[0][1] as RequestInit;
    expect(calledOpts.method).toBe("POST");
    expect(calledOpts.body).toBeInstanceOf(FormData);
  });

  it("sends POST with empty FormData when nothing is provided", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildDetailApiItem({ estado: "aprobada" })),
    });
    vi.stubGlobal("fetch", mockFetch);

    await aprobarSolicitud(1, TOKEN);

    const calledOpts = mockFetch.mock.calls[0][1] as RequestInit;
    expect(calledOpts.method).toBe("POST");
    expect(calledOpts.body).toBeInstanceOf(FormData);
  });

  it("returns updated solicitud on success", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve(
            buildDetailApiItem({ id: 1, estado: "aprobada" }),
          ),
      }),
    );

    const result = await aprobarSolicitud(1, TOKEN);
    expect(result.id).toBe(1);
    expect(result.estado).toBe("aprobada");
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

    await expect(aprobarSolicitud(1, TOKEN)).rejects.toThrow(
      "No tienes permiso",
    );
  });
});

describe("rechazarSolicitud", () => {
  it("sends POST with JSON body containing observaciones", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildDetailApiItem({ estado: "rechazada" })),
    });
    vi.stubGlobal("fetch", mockFetch);

    await rechazarSolicitud(1, TOKEN, "Falta presupuesto");

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    const calledOpts = mockFetch.mock.calls[0][1] as RequestInit;

    expect(calledUrl).toContain("/api/solicitudes/1/rechazar/");
    expect(calledOpts.method).toBe("POST");
    expect((calledOpts.headers as Record<string, string>)["Content-Type"]).toBe(
      "application/json",
    );

    const body = JSON.parse(calledOpts.body as string);
    expect(body.observaciones).toBe("Falta presupuesto");
  });

  it("returns updated solicitud on success", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve(
            buildDetailApiItem({ id: 1, estado: "rechazada" }),
          ),
      }),
    );

    const result = await rechazarSolicitud(1, TOKEN, "Razón X");
    expect(result.id).toBe(1);
    expect(result.estado).toBe("rechazada");
  });

  it("throws error on non-ok response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 400,
        json: () =>
          Promise.resolve({
            observaciones: ["Este campo es requerido."],
          }),
      }),
    );

    await expect(
      rechazarSolicitud(1, TOKEN, ""),
    ).rejects.toThrow();
  });
});
