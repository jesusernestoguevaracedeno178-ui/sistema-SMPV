import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import MantenimientosPage from "../page";
import { FleetStatusProvider } from "@/lib/dashboard/fleet-status-context";

function renderPage(ui: React.ReactElement) {
  return render(<FleetStatusProvider>{ui}</FleetStatusProvider>);
}

// Mock next/navigation
vi.mock("next/navigation", () => ({
  usePathname: () => "/flota/mantenimientos",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

// Mock useAuth
const mockUseAuth = vi.fn();
vi.mock("@/lib/auth/context", () => ({
  useAuth: () => mockUseAuth(),
}));

// ── Shared test helpers ─────────────────────────────────────────────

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

/** Build solicitud detail items from list items with solicitud_extraccion data. */
function buildSolicitudesFromItems(listItems: Record<string, unknown>[]) {
  return listItems
    .filter((item) => (item as Record<string, unknown>).solicitud_extraccion)
    .map((item) => {
      const sol = (item as Record<string, unknown>)
        .solicitud_extraccion as Record<string, unknown>;
      return {
        id: sol.id,
        estado: sol.estado,
        fecha_solicitud: sol.fecha_solicitud,
        aprobacion: sol.aprobacion ?? null,
        piezas: [
          {
            codigo: "P001",
            descripcion: "Pieza de prueba",
            cantidad_solicitada: 1,
          },
        ],
      };
    });
}

/** Build a smart fetch mock that returns different data based on URL. */
function buildSmartFetch(listItems: Record<string, unknown>[]) {
  const listResponse = buildApiResponse({ results: listItems });
  const solicitudes = buildSolicitudesFromItems(listItems);

  return vi.fn().mockImplementation((url: string) => {
    // Notifications endpoint (Shell)
    if (url.includes("/api/notificaciones/")) {
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ results: [], unread_count: 0 }),
      });
    }

    // Solicitudes list endpoint: /api/informes/{id}/solicitudes/
    if (url.includes("/solicitudes/")) {
      return Promise.resolve({
        ok: true,
        json: () =>
          Promise.resolve({
            count: solicitudes.length,
            next: null,
            previous: null,
            results: solicitudes,
          }),
      });
    }

    // Single informe detail: /api/informes/{id}/
    const detailMatch = url.match(/\/api\/informes\/(\d+)\/$/);
    if (detailMatch) {
      const detailId = Number(detailMatch[1]);
      const item = listItems.find(
        (r) => (r as Record<string, unknown>).id === detailId,
      );
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve(item ?? listItems[0] ?? buildApiItem()),
      });
    }

    // Informes list: /api/informes/?page=...
    if (url.includes("/api/informes/")) {
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve(listResponse),
      });
    }

    return Promise.resolve({
      ok: true,
      json: () => Promise.resolve({}),
    });
  });
}

describe("MantenimientosPage", () => {
  beforeEach(() => {
    mockUseAuth.mockReturnValue({
      tokens: { access: "test-token", refresh: "refresh-token" },
      user: {
        id: 1,
        rol: "tecnico",
        full_name: "Carlos García",
        username: "tecnico1",
        email: "tecnico@test.com",
        first_name: "Carlos",
        last_name: "García",
        rol_display: "Técnico",
      },
      isAuthenticated: true,
      isLoading: false,
      isValidating: false,
      error: null,
      login: vi.fn(),
      logout: vi.fn(),
      clearError: vi.fn(),
    });

    global.fetch = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders the page title 'Informes de Mantenimiento'", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });

    renderPage(<MantenimientosPage />);

    await waitFor(() => {
      expect(
        screen.getByText("Informes de Mantenimiento"),
      ).toBeInTheDocument();
    });
  });

  it("renders the page description", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });

    renderPage(<MantenimientosPage />);

    await waitFor(() => {
      expect(
        screen.getByText(/Gestiona los informes de mantenimiento/i),
      ).toBeInTheDocument();
    });
  });

  it("displays informe data in the table after successful fetch", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve(
          buildApiResponse({
            results: [
              buildApiItem({ id: 1, observaciones: "Cambio de aceite" }),
              buildApiItem({
                id: 2,
                alerta_preventiva: 43,
                observaciones: "Revisión de frenos",
                fecha_mantenimiento: "2026-06-20",
                tecnico: { id: 2, username: "tecnico2" },
              }),
            ],
          }),
        ),
    });

    renderPage(<MantenimientosPage />);

    await waitFor(() => {
      expect(screen.getByText("Cambio de aceite")).toBeInTheDocument();
      expect(screen.getByText("Revisión de frenos")).toBeInTheDocument();
      expect(screen.getAllByText("tecnico1").length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText("tecnico2")).toBeInTheDocument();
    });
  });

  it("shows error banner on fetch failure", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockRejectedValue(
      new Error("Network error"),
    );

    renderPage(<MantenimientosPage />);

    await waitFor(() => {
      expect(screen.getByText("Network error")).toBeInTheDocument();
    });
  });

  it("retries fetch when retry button is clicked after error", async () => {
    const mockFetch = vi
      .fn()
      .mockRejectedValueOnce(new Error("Network error"))
      .mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve(
            buildApiResponse({ results: [buildApiItem()] }),
          ),
      });

    (global.fetch as ReturnType<typeof vi.fn>) = mockFetch;

    renderPage(<MantenimientosPage />);

    await waitFor(() => {
      expect(screen.getByText("Network error")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText("Reintentar"));

    await waitFor(() => {
      expect(
        screen.getByText("Cambio de aceite completado"),
      ).toBeInTheDocument();
    });
  });

  it("shows a button to navigate to nuevo informe page for tecnico role", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });

    renderPage(<MantenimientosPage />);

    await waitFor(() => {
      expect(
        screen.getByRole("link", { name: /nuevo informe/i }),
      ).toBeInTheDocument();
    });
  });

  it("hides Nuevo Informe button for operador role (R7b)", async () => {
    mockUseAuth.mockReturnValue({
      tokens: { access: "test-token", refresh: "refresh-token" },
      user: {
        id: 2,
        rol: "operador",
        full_name: "Ana Operadora",
        username: "ana",
        email: "ana@test.com",
        first_name: "Ana",
        last_name: "Operadora",
        rol_display: "Operador",
      },
      isAuthenticated: true,
      isLoading: false,
      isValidating: false,
      error: null,
      login: vi.fn(),
      logout: vi.fn(),
      clearError: vi.fn(),
    });

    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });

    renderPage(<MantenimientosPage />);

    await waitFor(() => {
      expect(
        screen.queryByRole("link", { name: /nuevo informe/i }),
      ).not.toBeInTheDocument();
    });
  });

  it("hides Nuevo Informe button for economico role (R7b)", async () => {
    mockUseAuth.mockReturnValue({
      tokens: { access: "test-token", refresh: "refresh-token" },
      user: {
        id: 3,
        rol: "economico",
        full_name: "Eco User",
        username: "eco",
        email: "eco@test.com",
        first_name: "Eco",
        last_name: "User",
        rol_display: "Económico",
      },
      isAuthenticated: true,
      isLoading: false,
      isValidating: false,
      error: null,
      login: vi.fn(),
      logout: vi.fn(),
      clearError: vi.fn(),
    });

    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });

    renderPage(<MantenimientosPage />);

    await waitFor(() => {
      expect(
        screen.queryByRole("link", { name: /nuevo informe/i }),
      ).not.toBeInTheDocument();
    });
  });
});

describe("MantenimientosPage — informe detail drawer", () => {
  function buildWithSolicitud(id: number, estado: string) {
    return buildApiItem({
      id,
      solicitud_extraccion: {
        id: 100 + id,
        estado,
        fecha_solicitud: "2026-05-24",
        aprobacion:
          estado === "aprobada" || estado === "rechazada"
            ? {
                estado,
                observaciones:
                  estado === "aprobada"
                    ? "Todo bien"
                    : "Falta presupuesto",
                documento_url: null,
                director_nombre: "Director Test",
                fecha_decision: "2026-05-25",
              }
            : null,
      },
    });
  }

  beforeEach(() => {
    mockUseAuth.mockReturnValue({
      tokens: { access: "test-token", refresh: "refresh-token" },
      user: {
        id: 1,
        rol: "tecnico",
        full_name: "Carlos",
        username: "tecnico1",
        email: "t@t.com",
        first_name: "Carlos",
        last_name: "García",
        rol_display: "Técnico",
      },
      isAuthenticated: true,
      isLoading: false,
      isValidating: false,
      error: null,
      login: vi.fn(),
      logout: vi.fn(),
      clearError: vi.fn(),
    });
    global.fetch = vi.fn();
  });

  it("opens drawer with drawer title when a row is clicked", async () => {
    global.fetch = buildSmartFetch([buildWithSolicitud(1, "pendiente")]);

    renderPage(<MantenimientosPage />);

    await waitFor(() => {
      expect(screen.getByText("Pendiente")).toBeInTheDocument();
    });

    const row = screen.getByText("#1").closest("tr");
    expect(row).not.toBeNull();
    fireEvent.click(row!);

    await waitFor(() => {
      expect(
        screen.getByText(/Informe #1/),
      ).toBeInTheDocument();
    });
  });

  it("shows solicitud card in drawer when informe has solicitudes", async () => {
    global.fetch = buildSmartFetch([buildWithSolicitud(1, "pendiente")]);

    renderPage(<MantenimientosPage />);

    await waitFor(() => {
      expect(screen.getByText("Pendiente")).toBeInTheDocument();
    });

    const row = screen.getByText("#1").closest("tr");
    fireEvent.click(row!);

    await waitFor(() => {
      expect(screen.getByText("Solicitud #101")).toBeInTheDocument();
      expect(screen.getByText("2026-05-24")).toBeInTheDocument();
    });
  });

  it("shows drawer with basic info when clicking a row without solicitudes", async () => {
    global.fetch = buildSmartFetch([buildApiItem({ id: 4 })]);

    renderPage(<MantenimientosPage />);

    await waitFor(() => {
      expect(screen.getByText("#4")).toBeInTheDocument();
    });

    const row = screen.getByText("#4").closest("tr");
    fireEvent.click(row!);

    await waitFor(() => {
      expect(
        screen.getByText(/Informe #4/),
      ).toBeInTheDocument();
      expect(
        screen.getByText("No hay solicitudes de piezas para este informe."),
      ).toBeInTheDocument();
    });
  });

  it("closes drawer when clicking the same row again", async () => {
    global.fetch = buildSmartFetch([buildWithSolicitud(5, "pendiente")]);

    renderPage(<MantenimientosPage />);

    await waitFor(() => {
      expect(screen.getByText("Pendiente")).toBeInTheDocument();
    });

    const row = screen.getByText("#5").closest("tr");
    fireEvent.click(row!);

    await waitFor(() => {
      expect(screen.getByText("Informe #5")).toBeInTheDocument();
    });

    // Click again to close
    fireEvent.click(row!);

    await waitFor(() => {
      expect(
        screen.queryByText("Informe #5"),
      ).not.toBeInTheDocument();
    });
  });

  it("switches drawer content when clicking a different row", async () => {
    global.fetch = buildSmartFetch([
      buildWithSolicitud(6, "pendiente"),
      buildWithSolicitud(7, "aprobada"),
    ]);

    renderPage(<MantenimientosPage />);

    await waitFor(() => {
      expect(screen.getAllByText("Pendiente").length).toBeGreaterThanOrEqual(1);
    });

    // Click row 6
    const row6 = screen.getByText("#6").closest("tr");
    fireEvent.click(row6!);

    await waitFor(() => {
      expect(screen.getByText("Informe #6")).toBeInTheDocument();
      expect(screen.getByText("Solicitud #106")).toBeInTheDocument();
    });

    // Click row 7 — drawer switches to row 7
    const row7 = screen.getByText("#7").closest("tr");
    fireEvent.click(row7!);

    await waitFor(() => {
      expect(screen.getByText("Informe #7")).toBeInTheDocument();
      expect(screen.getByText("Solicitud #107")).toBeInTheDocument();
      expect(screen.queryByText("Informe #6")).not.toBeInTheDocument();
    });
  });

  it("shows progress section with estado dropdown and save button", async () => {
    global.fetch = buildSmartFetch([buildWithSolicitud(1, "pendiente")]);

    renderPage(<MantenimientosPage />);

    await waitFor(() => {
      expect(screen.getByText("Pendiente")).toBeInTheDocument();
    });

    const row = screen.getByText("#1").closest("tr");
    fireEvent.click(row!);

    await waitFor(() => {
      expect(screen.getByText("Progreso")).toBeInTheDocument();
      expect(screen.getByText("Guardar cambios")).toBeInTheDocument();
      expect(
        screen.getByLabelText("Estado"),
      ).toBeInTheDocument();
      expect(
        screen.getByLabelText("Observaciones"),
      ).toBeInTheDocument();
    });
  });

  it("shows solicitudes de piezas section in drawer", async () => {
    global.fetch = buildSmartFetch([buildWithSolicitud(1, "pendiente")]);

    renderPage(<MantenimientosPage />);

    await waitFor(() => {
      expect(screen.getByText("Pendiente")).toBeInTheDocument();
    });

    const row = screen.getByText("#1").closest("tr");
    expect(row).not.toBeNull();
    fireEvent.click(row!);

    await waitFor(() => {
      expect(
        screen.getByText("Solicitudes de piezas"),
      ).toBeInTheDocument();
      expect(
        screen.getByText("Agregar solicitud"),
      ).toBeInTheDocument();
    });
  });
});

describe("MantenimientosPage — search", () => {
  beforeEach(() => {
    mockUseAuth.mockReturnValue({
      tokens: { access: "test-token", refresh: "refresh-token" },
      user: { id: 1, rol: "tecnico", full_name: "Carlos", username: "tecnico1", email: "t@t.com", first_name: "Carlos", last_name: "García", rol_display: "Técnico" },
      isAuthenticated: true, isLoading: false, isValidating: false, error: null,
      login: vi.fn(), logout: vi.fn(), clearError: vi.fn(),
    });
    global.fetch = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders a search input", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true, json: () => Promise.resolve(buildApiResponse()),
    });

    renderPage(<MantenimientosPage />);

    await waitFor(() => {
      expect(screen.getByPlaceholderText("Buscar...")).toBeInTheDocument();
    });
  });

  it("includes search param in API call after typing", async () => {
    let capturedUrl = "";
    const mockFetch = vi.fn((url: string) => {
      capturedUrl += url;
      return Promise.resolve({ ok: true, json: () => Promise.resolve(buildApiResponse()) });
    });
    (global.fetch as ReturnType<typeof vi.fn>) = mockFetch;

    renderPage(<MantenimientosPage />);

    await waitFor(() => {
      expect(screen.getByText("Informes de Mantenimiento")).toBeInTheDocument();
    });

    capturedUrl = "";
    const input = screen.getByPlaceholderText("Buscar...");
    fireEvent.change(input, { target: { value: "ABC-1234" } });

    // Wait for debounce (300ms) + fetch
    await new Promise((r) => setTimeout(r, 350));

    await waitFor(() => {
      expect(capturedUrl).toContain("search=ABC-1234");
    });
  });

  it("coalesces rapid keystrokes into a single API call", async () => {
    let callCount = 0;
    const mockFetch = vi.fn(() => {
      callCount++;
      return Promise.resolve({ ok: true, json: () => Promise.resolve(buildApiResponse()) });
    });
    (global.fetch as ReturnType<typeof vi.fn>) = mockFetch;

    renderPage(<MantenimientosPage />);

    await waitFor(() => {
      expect(screen.getByText("Informes de Mantenimiento")).toBeInTheDocument();
    });

    // Clear initial fetch calls
    callCount = 0;

    const input = screen.getByPlaceholderText("Buscar...");
    fireEvent.change(input, { target: { value: "a" } });
    await new Promise((r) => setTimeout(r, 50));
    fireEvent.change(input, { target: { value: "ab" } });
    await new Promise((r) => setTimeout(r, 50));
    fireEvent.change(input, { target: { value: "abc" } });

    // Wait past debounce
    await new Promise((r) => setTimeout(r, 350));

    expect(callCount).toBe(1);
  });
});
