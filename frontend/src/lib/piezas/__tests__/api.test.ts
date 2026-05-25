import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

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
      codigo: "PZ-001",
      descripcion: "Filtro de Aceite",
      cantidad_disponible: 15,
      economico_id: 3,
      economico_nombre: "Juan Perez",
      created_at: "2026-05-24T12:00:00Z",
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
  vi.setSystemTime(new Date("2026-05-24"));
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("fetchPiezas", () => {
  it("sends auth header with token", async () => {
    const { fetchPiezas } = await import("../api");
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await fetchPiezas({ token: TOKEN });

    const calledOpts = mockFetch.mock.calls[0][1] as RequestInit;
    expect((calledOpts.headers as Record<string, string>).Authorization).toBe(
      `Bearer ${TOKEN}`,
    );
  });

  it("requests page=1 by default", async () => {
    const { fetchPiezas } = await import("../api");
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await fetchPiezas({ token: TOKEN });

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).toContain("page=1");
  });

  it("passes codigo filter param", async () => {
    const { fetchPiezas } = await import("../api");
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await fetchPiezas({ token: TOKEN, codigo: "FRENO" });

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).toContain("codigo=FRENO");
  });

  it("passes stockMin filter param", async () => {
    const { fetchPiezas } = await import("../api");
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await fetchPiezas({ token: TOKEN, stockMin: 5 });

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).toContain("cantidad_disponible__gte=5");
  });

  it("omits stockMin param when 0", async () => {
    const { fetchPiezas } = await import("../api");
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await fetchPiezas({ token: TOKEN, stockMin: 0 });

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).not.toContain("cantidad_disponible__gte");
  });

  it("omits empty codigo filter", async () => {
    const { fetchPiezas } = await import("../api");
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });
    vi.stubGlobal("fetch", mockFetch);

    await fetchPiezas({ token: TOKEN, codigo: "" });

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).not.toContain("codigo=");
  });

  it("transforms snake_case API item to camelCase Pieza", async () => {
    const { fetchPiezas } = await import("../api");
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
                  codigo: "PZ-042",
                  descripcion: "Pastillas de freno",
                  cantidad_disponible: 8,
                  economico_id: 2,
                  economico_nombre: "Carlos Lopez",
                  created_at: "2026-05-23T10:00:00Z",
                },
              ],
            }),
          ),
      }),
    );

    const result = await fetchPiezas({ token: TOKEN });
    const p = result.piezas[0];

    expect(p.id).toBe(42);
    expect(p.codigo).toBe("PZ-042");
    expect(p.descripcion).toBe("Pastillas de freno");
    expect(p.cantidadDisponible).toBe(8);
    expect(p.economicoId).toBe(2);
    expect(p.economicoNombre).toBe("Carlos Lopez");
    expect(p.createdAt).toBe("2026-05-23T10:00:00Z");
  });

  it("computes totalPages from count", async () => {
    const { fetchPiezas } = await import("../api");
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
                codigo: `PZ-${String(i + 1).padStart(3, "0")}`,
                descripcion: "Pieza genérica",
                cantidad_disponible: 10,
                economico_id: 1,
                economico_nombre: "Admin",
                created_at: "2026-05-24T12:00:00Z",
              })),
            }),
          ),
      }),
    );

    const result = await fetchPiezas({ token: TOKEN });
    expect(result.totalCount).toBe(45);
    expect(result.totalPages).toBe(3);
    expect(result.piezas).toHaveLength(20);
  });

  it("throws error on non-ok response", async () => {
    const { fetchPiezas } = await import("../api");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        json: () => Promise.resolve({ detail: "Error del servidor" }),
      }),
    );

    await expect(fetchPiezas({ token: TOKEN })).rejects.toThrow(
      "Error del servidor",
    );
  });

  it("throws generic error when non-ok response has no detail", async () => {
    const { fetchPiezas } = await import("../api");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        json: () => Promise.resolve({}),
      }),
    );

    await expect(fetchPiezas({ token: TOKEN })).rejects.toThrow(
      "Error al obtener piezas",
    );
  });
});

describe("createPieza", () => {
  it("sends POST with PiezaFormData and returns camelCase Pieza", async () => {
    const { createPieza } = await import("../api");
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: () =>
        Promise.resolve({
          id: 10,
          codigo: "PZ-NEW",
          descripcion: "Nueva pieza",
          cantidad_disponible: 5,
          economico_id: 1,
          economico_nombre: "Admin",
          created_at: "2026-05-24T12:00:00Z",
        }),
    });
    vi.stubGlobal("fetch", mockFetch);

    const result = await createPieza(
      {
        codigo: "PZ-NEW",
        descripcion: "Nueva pieza",
        cantidad_disponible: 5,
        economico: 1,
      },
      TOKEN,
    );

    expect(result.codigo).toBe("PZ-NEW");
    expect(result.cantidadDisponible).toBe(5);
    expect(result.economicoId).toBe(1);

    const calledOpts = mockFetch.mock.calls[0][1] as RequestInit;
    expect(calledOpts.method).toBe("POST");
    const body = JSON.parse(calledOpts.body as string);
    expect(body.codigo).toBe("PZ-NEW");
    expect(body.cantidad_disponible).toBe(5);
  });

  it("throws error on non-ok response", async () => {
    const { createPieza } = await import("../api");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 400,
        json: () =>
          Promise.resolve({ codigo: ["Ya existe una pieza con este código."] }),
      }),
    );

    await expect(
      createPieza(
        { codigo: "PZ-001", cantidad_disponible: 5, economico: 1 },
        TOKEN,
      ),
    ).rejects.toThrow("Error al crear la pieza");
  });
});

describe("updatePieza", () => {
  it("sends PATCH with partial data and returns updated Pieza", async () => {
    const { updatePieza } = await import("../api");
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          id: 1,
          codigo: "PZ-001",
          descripcion: "Descripción actualizada",
          cantidad_disponible: 15,
          economico_id: 3,
          economico_nombre: "Juan Perez",
          created_at: "2026-05-24T12:00:00Z",
        }),
    });
    vi.stubGlobal("fetch", mockFetch);

    const result = await updatePieza(
      1,
      { descripcion: "Descripción actualizada" },
      TOKEN,
    );

    expect(result.descripcion).toBe("Descripción actualizada");
    expect(result.cantidadDisponible).toBe(15);

    const calledOpts = mockFetch.mock.calls[0][1] as RequestInit;
    expect(calledOpts.method).toBe("PATCH");
  });

  it("throws error on non-ok response", async () => {
    const { updatePieza } = await import("../api");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
        json: () => Promise.resolve({ detail: "Pieza no encontrada." }),
      }),
    );

    await expect(
      updatePieza(999, { descripcion: "test" }, TOKEN),
    ).rejects.toThrow("Pieza no encontrada.");
  });
});

describe("deletePieza", () => {
  it("sends DELETE and returns void on success", async () => {
    const { deletePieza } = await import("../api");
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 204,
      json: () => Promise.resolve(),
    });
    vi.stubGlobal("fetch", mockFetch);

    await expect(deletePieza(1, TOKEN)).resolves.toBeUndefined();

    const calledOpts = mockFetch.mock.calls[0][1] as RequestInit;
    expect(calledOpts.method).toBe("DELETE");
  });

  it("throws 409 error when stock > 0 prevents deletion", async () => {
    const { deletePieza } = await import("../api");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 409,
        json: () =>
          Promise.resolve({
            detail:
              "No se puede eliminar una pieza con stock disponible. Debe tener cantidad_disponible = 0.",
          }),
      }),
    );

    await expect(deletePieza(1, TOKEN)).rejects.toThrow(
      "No se puede eliminar una pieza con stock disponible",
    );
  });

  it("throws generic error on non-ok response without detail", async () => {
    const { deletePieza } = await import("../api");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 403,
        json: () => Promise.resolve({}),
      }),
    );

    await expect(deletePieza(1, TOKEN)).rejects.toThrow(
      "Error al eliminar la pieza",
    );
  });
});
