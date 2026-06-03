import { describe, it, expect, vi, afterEach } from "vitest";
import {
  fetchInformes,
  createInforme,
  fetchInforme,
  updateInforme,
  completarInforme,
  createSolicitud,
  fetchSolicitudes,
} from "../api";

const TOKEN = "test-access-token";

function buildApiItem(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: 1,
    alerta_preventiva: 42,
    observaciones: "Cambio de aceite completado",
    fecha_mantenimiento: "2026-06-15",
    fecha_creacion: "2026-05-25T10:00:00Z",
    tecnico: { id: 1, username: "tecnico1" },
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

describe("fetchInformes", () => {
  it("sends auth header with Bearer token", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await fetchInformes({ token: TOKEN });

    const calledOpts = mockFetch.mock.calls[0][1] as RequestInit;
    expect((calledOpts.headers as Record<string, string>).Authorization).toBe(
      `Bearer ${TOKEN}`,
    );
  });

  it("requests /api/informes/", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await fetchInformes({ token: TOKEN });

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).toContain("/api/informes/");
  });

  it("passes page param", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse({ count: 45 })),
    });
    vi.stubGlobal("fetch", mockFetch);

    await fetchInformes({ token: TOKEN, page: 2 });

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).toContain("page=2");
  });

  it("passes search param when provided", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await fetchInformes({ token: TOKEN, search: "ABC-1234" });

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).toContain("search=ABC-1234");
  });

  it("omits search param when not provided", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await fetchInformes({ token: TOKEN });

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).not.toContain("search=");
  });

  it("returns mapped informes with alerta_preventiva id", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve(
            buildApiResponse({
              results: [
                buildApiItem({
                  id: 7,
                  alerta_preventiva: 99,
                  observaciones: "Revisión de frenos",
                  fecha_mantenimiento: "2026-06-20",
                  tecnico: { id: 2, username: "tecnico2" },
                }),
              ],
            }),
          ),
      }),
    );

    const result = await fetchInformes({ token: TOKEN });
    const i = result.informes[0];

    expect(i.id).toBe(7);
    expect(i.alerta_preventiva).toBe(99);
    expect(i.observaciones).toBe("Revisión de frenos");
    expect(i.fecha_mantenimiento).toBe("2026-06-20");
    expect(i.tecnico).toEqual({ id: 2, username: "tecnico2" });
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

    const result = await fetchInformes({ token: TOKEN });
    expect(result.totalCount).toBe(45);
    expect(result.totalPages).toBe(3);
    expect(result.informes).toHaveLength(20);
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

    const result = await fetchInformes({ token: TOKEN });
    expect(result.informes).toEqual([]);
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

    await expect(fetchInformes({ token: TOKEN })).rejects.toThrow(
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

    await expect(fetchInformes({ token: TOKEN })).rejects.toThrow(
      "Error al obtener informes",
    );
  });

  it("throws on network error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new TypeError("Failed to fetch")),
    );

    await expect(fetchInformes({ token: TOKEN })).rejects.toThrow(TypeError);
    await expect(fetchInformes({ token: TOKEN })).rejects.toThrow(
      "Failed to fetch",
    );
  });
});

describe("createInforme", () => {
  it("sends POST to /api/alertas/{alertaId}/informe/ with auth header", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: () => Promise.resolve(buildApiItem()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await createInforme(TOKEN, 42, {
      observaciones: "Test",
      fecha_mantenimiento: "2026-06-15",
    });

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    const calledOpts = mockFetch.mock.calls[0][1] as RequestInit;

    expect(calledUrl).toContain("/api/alertas/42/informe/");
    expect((calledOpts.method as string).toUpperCase()).toBe("POST");
    expect((calledOpts.headers as Record<string, string>).Authorization).toBe(
      `Bearer ${TOKEN}`,
    );
  });

  it("sends observaciones and fecha_mantenimiento in request body", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: () => Promise.resolve(buildApiItem()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await createInforme(TOKEN, 42, {
      observaciones: "Cambio de aceite",
      fecha_mantenimiento: "2026-06-15",
    });

    const calledOpts = mockFetch.mock.calls[0][1] as RequestInit;
    const body = JSON.parse(calledOpts.body as string);

    expect(body.observaciones).toBe("Cambio de aceite");
    expect(body.fecha_mantenimiento).toBe("2026-06-15");
  });

  it("returns the created Informe on 201", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 201,
        json: () =>
          Promise.resolve(
            buildApiItem({
              id: 10,
              alerta_preventiva: 42,
              observaciones: "Creado",
              fecha_mantenimiento: "2026-06-15",
              tecnico: { id: 1, username: "tecnico1" },
            }),
          ),
      }),
    );

    const result = await createInforme(TOKEN, 42, {
      observaciones: "Creado",
      fecha_mantenimiento: "2026-06-15",
    });

    expect(result.id).toBe(10);
    expect(result.alerta_preventiva).toBe(42);
    expect(result.observaciones).toBe("Creado");
  });

  it("throws error with backend detail on non-ok response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 400,
        json: () => Promise.resolve({ detail: "La alerta debe estar en estado pendiente" }),
      }),
    );

    await expect(
      createInforme(TOKEN, 1, {
        observaciones: "Test",
        fecha_mantenimiento: "2026-06-15",
      }),
    ).rejects.toThrow("La alerta debe estar en estado pendiente");
  });

  it("throws generic error when non-ok response has no detail", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 403,
        json: () => Promise.resolve({}),
      }),
    );

    await expect(
      createInforme(TOKEN, 1, {
        observaciones: "Test",
        fecha_mantenimiento: "2026-06-15",
      }),
    ).rejects.toThrow("Error al crear el informe");
  });

  it("throws on network error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new TypeError("Network failure")),
    );

    await expect(
      createInforme(TOKEN, 1, {
        observaciones: "Test",
        fecha_mantenimiento: "2026-06-15",
      }),
    ).rejects.toThrow(TypeError);
  });

  it("sends solicitud_extraccion payload when provided", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: () => Promise.resolve(buildApiItem()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await createInforme(TOKEN, 42, {
      observaciones: "Con extracción",
      fecha_mantenimiento: "2026-06-15",
      solicitud_extraccion: {
        piezas: [
          { pieza_id: 1, cantidad_solicitada: 3 },
          { pieza_id: 2, cantidad_solicitada: 1 },
        ],
      },
    });

    const calledOpts = mockFetch.mock.calls[0][1] as RequestInit;
    const body = JSON.parse(calledOpts.body as string);

    expect(body.solicitud_extraccion).toBeDefined();
    expect(body.solicitud_extraccion.piezas).toHaveLength(2);
    expect(body.solicitud_extraccion.piezas[0]).toEqual({
      pieza_id: 1,
      cantidad_solicitada: 3,
    });
    expect(body.solicitud_extraccion.piezas[1]).toEqual({
      pieza_id: 2,
      cantidad_solicitada: 1,
    });
  });

  it("omits solicitud_extraccion from payload when not provided", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: () => Promise.resolve(buildApiItem()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await createInforme(TOKEN, 42, {
      observaciones: "Sin extracción",
      fecha_mantenimiento: "2026-06-15",
    });

    const calledOpts = mockFetch.mock.calls[0][1] as RequestInit;
    const body = JSON.parse(calledOpts.body as string);

    expect(body.solicitud_extraccion).toBeUndefined();
  });
});

describe("solicitud_extraccion mapping from API", () => {
  it("passes through solicitud_extraccion with estado pendiente from API response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve(
            buildApiResponse({
              results: [
                buildApiItem({
                  solicitud_extraccion: {
                    id: 5,
                    estado: "pendiente",
                    fecha_solicitud: "2026-05-24",
                    aprobacion: null,
                  },
                }),
              ],
            }),
          ),
      }),
    );

    const result = await fetchInformes({ token: TOKEN });
    const i = result.informes[0];

    expect(i.solicitud_extraccion).toBeDefined();
    expect(i.solicitud_extraccion!.id).toBe(5);
    expect(i.solicitud_extraccion!.estado).toBe("pendiente");
    expect(i.solicitud_extraccion!.fecha_solicitud).toBe("2026-05-24");
    expect(i.solicitud_extraccion!.aprobacion).toBeNull();
  });

  it("passes through solicitud_extraccion with nested aprobacion", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve(
            buildApiResponse({
              results: [
                buildApiItem({
                  solicitud_extraccion: {
                    id: 8,
                    estado: "aprobada",
                    fecha_solicitud: "2026-05-20",
                    aprobacion: {
                      estado: "aprobada",
                      observaciones: "Todo en orden",
                      documento_url: "http://example.com/doc.pdf",
                      director_nombre: "Director Test",
                      fecha_decision: "2026-05-21",
                    },
                  },
                }),
              ],
            }),
          ),
      }),
    );

    const result = await fetchInformes({ token: TOKEN });
    const i = result.informes[0];

    expect(i.solicitud_extraccion).toBeDefined();
    expect(i.solicitud_extraccion!.id).toBe(8);
    expect(i.solicitud_extraccion!.estado).toBe("aprobada");
    expect(i.solicitud_extraccion!.aprobacion).toBeDefined();
    expect(i.solicitud_extraccion!.aprobacion!.estado).toBe("aprobada");
    expect(i.solicitud_extraccion!.aprobacion!.observaciones).toBe(
      "Todo en orden",
    );
    expect(i.solicitud_extraccion!.aprobacion!.documento_url).toBe(
      "http://example.com/doc.pdf",
    );
    expect(i.solicitud_extraccion!.aprobacion!.director_nombre).toBe(
      "Director Test",
    );
    expect(i.solicitud_extraccion!.aprobacion!.fecha_decision).toBe(
      "2026-05-21",
    );
  });

  it("sets solicitud_extraccion to undefined when API returns null", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve(
            buildApiResponse({
              results: [buildApiItem({ solicitud_extraccion: null })],
            }),
          ),
      }),
    );

    const result = await fetchInformes({ token: TOKEN });
    const i = result.informes[0];

    expect(i.solicitud_extraccion).toBeUndefined();
  });

  it("sets solicitud_extraccion to undefined when API omits field entirely", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve(
            buildApiResponse({
              results: [buildApiItem()], // no solicitud_extraccion key at all
            }),
          ),
      }),
    );

    const result = await fetchInformes({ token: TOKEN });
    const i = result.informes[0];

    expect(i.solicitud_extraccion).toBeUndefined();
  });
});

describe("vehiculo_info mapping", () => {
  it("maps vehiculo_info to vehiculo_matricula and vehiculo_modelo", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve(
            buildApiResponse({
              results: [
                buildApiItem({
                  vehiculo_info: {
                    id: 1,
                    matricula: "AA001AA",
                    modelo: "Hilux",
                  },
                }),
              ],
            }),
          ),
      }),
    );

    const result = await fetchInformes({ token: TOKEN });
    const i = result.informes[0];

    expect(i.vehiculo_matricula).toBe("AA001AA");
    expect(i.vehiculo_modelo).toBe("Hilux");
  });

  it("sets vehiculo_matricula to undefined when vehiculo_info is missing", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve(
            buildApiResponse({
              results: [buildApiItem()], // no vehiculo_info
            }),
          ),
      }),
    );

    const result = await fetchInformes({ token: TOKEN });
    const i = result.informes[0];

    expect(i.vehiculo_matricula).toBeUndefined();
    expect(i.vehiculo_modelo).toBeUndefined();
  });

  it("maps estado from API response when present", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve(
            buildApiResponse({
              results: [
                buildApiItem({
                  estado: "en_curso",
                  estado_display: "En curso",
                }),
              ],
            }),
          ),
      }),
    );

    const result = await fetchInformes({ token: TOKEN });
    const i = result.informes[0];

    expect(i.estado).toBe("en_curso");
    expect(i.estado_display).toBe("En curso");
  });

  it("leaves estado undefined when API omits it", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve(
            buildApiResponse({
              results: [buildApiItem()],
            }),
          ),
      }),
    );

    const result = await fetchInformes({ token: TOKEN });
    const i = result.informes[0];

    expect(i.estado).toBeUndefined();
    expect(i.estado_display).toBeUndefined();
  });
});

describe("fetchInforme (single)", () => {
  it("sends GET to /api/informes/{id}/ with auth", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiItem({ id: 5, estado: "en_curso" })),
    });
    vi.stubGlobal("fetch", mockFetch);

    const result = await fetchInforme(TOKEN, 5);

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).toContain("/api/informes/5/");

    const calledOpts = mockFetch.mock.calls[0][1] as RequestInit;
    expect((calledOpts.headers as Record<string, string>).Authorization).toBe(
      `Bearer ${TOKEN}`,
    );

    expect(result.id).toBe(5);
    expect(result.estado).toBe("en_curso");
  });

  it("throws error on non-ok response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
        json: () => Promise.resolve({ detail: "Not found" }),
      }),
    );

    await expect(fetchInforme(TOKEN, 99)).rejects.toThrow("Not found");
  });

  it("throws on network error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new TypeError("Failed to fetch")),
    );

    await expect(fetchInforme(TOKEN, 1)).rejects.toThrow(TypeError);
  });
});

describe("updateInforme", () => {
  it("sends PATCH to /api/informes/{id}/ with estado and observaciones", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve(
          buildApiItem({
            estado: "completado",
            estado_display: "Completado",
          }),
        ),
    });
    vi.stubGlobal("fetch", mockFetch);

    const result = await updateInforme(TOKEN, 1, {
      estado: "completado",
      observaciones: "Listo",
    });

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    const calledOpts = mockFetch.mock.calls[0][1] as RequestInit;

    expect(calledUrl).toContain("/api/informes/1/");
    expect((calledOpts.method as string).toUpperCase()).toBe("PATCH");

    const body = JSON.parse(calledOpts.body as string);
    expect(body.estado).toBe("completado");
    expect(body.observaciones).toBe("Listo");

    expect(result.estado).toBe("completado");
  });

  it("sends PATCH with only estado when observaciones not provided", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve(buildApiItem({ estado: "cancelado" })),
    });
    vi.stubGlobal("fetch", mockFetch);

    await updateInforme(TOKEN, 1, { estado: "cancelado" });

    const calledOpts = mockFetch.mock.calls[0][1] as RequestInit;
    const body = JSON.parse(calledOpts.body as string);

    expect(body.estado).toBe("cancelado");
    expect(body.observaciones).toBeUndefined();
  });

  it("throws error on non-ok response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 400,
        json: () =>
          Promise.resolve({ detail: "Transición no válida" }),
      }),
    );

    await expect(
      updateInforme(TOKEN, 1, { estado: "completado" }),
    ).rejects.toThrow("Transición no válida");
  });

  it("throws on network error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new TypeError("Network error")),
    );

    await expect(
      updateInforme(TOKEN, 1, { estado: "completado" }),
    ).rejects.toThrow(TypeError);
  });
});

describe("completarInforme", () => {
  it("sends POST to /api/informes/{id}/completar/", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve(
          buildApiItem({
            estado: "completado",
            estado_display: "Completado",
          }),
        ),
    });
    vi.stubGlobal("fetch", mockFetch);

    const result = await completarInforme(TOKEN, 1);

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    const calledOpts = mockFetch.mock.calls[0][1] as RequestInit;

    expect(calledUrl).toContain("/api/informes/1/completar/");
    expect((calledOpts.method as string).toUpperCase()).toBe("POST");
    expect(result.estado).toBe("completado");
  });

  it("throws on non-ok response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 400,
        json: () =>
          Promise.resolve({ detail: "El informe ya está completado" }),
      }),
    );

    await expect(completarInforme(TOKEN, 1)).rejects.toThrow(
      "El informe ya está completado",
    );
  });
});

describe("fetchSolicitudes", () => {
  it("returns solicitudes from paginated response", async () => {
    const mockSolicitud = {
      id: 10,
      estado: "pendiente",
      fecha_solicitud: "2026-05-24",
      aprobacion: null,
      piezas: [
        { codigo: "P001", descripcion: "Filtro aceite", cantidad_solicitada: 2 },
      ],
    };

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({
            count: 1,
            next: null,
            previous: null,
            results: [mockSolicitud],
          }),
      }),
    );

    const result = await fetchSolicitudes(TOKEN, 1);

    expect(result).toHaveLength(1);
    expect(result[0].id).toBe(10);
    expect(result[0].piezas).toHaveLength(1);
    expect(result[0].piezas[0].codigo).toBe("P001");
  });

  it("returns empty array when no solicitudes", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({
            count: 0,
            next: null,
            previous: null,
            results: [],
          }),
      }),
    );

    const result = await fetchSolicitudes(TOKEN, 1);
    expect(result).toEqual([]);
  });

  it("throws on non-ok response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
        json: () => Promise.resolve({ detail: "Not found" }),
      }),
    );

    await expect(fetchSolicitudes(TOKEN, 99)).rejects.toThrow("Not found");
  });
});

describe("createSolicitud", () => {
  it("sends POST to /api/informes/{id}/solicitudes/ with piezas", async () => {
    const mockCreated = {
      id: 20,
      estado: "pendiente",
      fecha_solicitud: "2026-05-28",
      aprobacion: null,
      piezas: [
        { codigo: "P002", descripcion: "Pastillas freno", cantidad_solicitada: 4 },
      ],
    };

    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: () => Promise.resolve(mockCreated),
    });
    vi.stubGlobal("fetch", mockFetch);

    const result = await createSolicitud(TOKEN, 1, {
      piezas: [{ pieza_id: 2, cantidad_solicitada: 4 }],
    });

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    const calledOpts = mockFetch.mock.calls[0][1] as RequestInit;

    expect(calledUrl).toContain("/api/informes/1/solicitudes/");
    expect((calledOpts.method as string).toUpperCase()).toBe("POST");

    const body = JSON.parse(calledOpts.body as string);
    expect(body.piezas).toHaveLength(1);
    expect(body.piezas[0]).toEqual({ pieza_id: 2, cantidad_solicitada: 4 });

    expect(result.id).toBe(20);
    expect(result.piezas).toHaveLength(1);
  });

  it("throws on non-ok response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 400,
        json: () =>
          Promise.resolve({
            detail: "No se pueden solicitar piezas en un informe completado",
          }),
      }),
    );

    await expect(
      createSolicitud(TOKEN, 1, { piezas: [{ pieza_id: 1, cantidad_solicitada: 1 }] }),
    ).rejects.toThrow("No se pueden solicitar piezas en un informe completado");
  });

  it("throws on network error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new TypeError("Network failure")),
    );

    await expect(
      createSolicitud(TOKEN, 1, { piezas: [{ pieza_id: 1, cantidad_solicitada: 1 }] }),
    ).rejects.toThrow(TypeError);
  });
});
