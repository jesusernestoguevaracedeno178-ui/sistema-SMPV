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
      // Shell notification fetch
      .mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ results: [], unread_count: 0 }),
      })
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

describe("MantenimientosPage — solicitud detail panel", () => {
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
                observaciones: estado === "aprobada" ? "Todo bien" : "Falta presupuesto",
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
      user: { id: 1, rol: "tecnico", full_name: "Carlos", username: "tecnico1", email: "t@t.com", first_name: "Carlos", last_name: "García", rol_display: "Técnico" },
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

  it("shows solicitud badge in detail panel when a row with solicitud is clicked", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve(
          buildApiResponse({ results: [buildWithSolicitud(1, "pendiente")] }),
        ),
    });

    renderPage(<MantenimientosPage />);

    await waitFor(() => {
      expect(screen.getByText("Pendiente")).toBeInTheDocument();
    });

    // Click the row
    const row = screen.getByText("#1").closest("tr");
    expect(row).not.toBeNull();
    fireEvent.click(row!);

    // Detail panel should show
    await waitFor(() => {
      expect(
        screen.getByText(/Solicitud de extracción/i),
      ).toBeInTheDocument();
    });
  });

  it("shows solicitud ID and fecha in detail panel", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve(
          buildApiResponse({ results: [buildWithSolicitud(1, "pendiente")] }),
        ),
    });

    renderPage(<MantenimientosPage />);

    await waitFor(() => {
      expect(screen.getByText("Pendiente")).toBeInTheDocument();
    });

    const row = screen.getByText("#1").closest("tr");
    fireEvent.click(row!);

    await waitFor(() => {
      expect(screen.getByText(/Solicitud de extracción #101/)).toBeInTheDocument();
      expect(screen.getByText("2026-05-24")).toBeInTheDocument();
    });
  });

  it("shows aprobacion details when solicitud is aprobada", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve(
          buildApiResponse({ results: [buildWithSolicitud(2, "aprobada")] }),
        ),
    });

    renderPage(<MantenimientosPage />);

    await waitFor(() => {
      expect(screen.getByText("Aprobada")).toBeInTheDocument();
    });

    const row = screen.getByText("#2").closest("tr");
    fireEvent.click(row!);

    await waitFor(() => {
      expect(screen.getByText("Director Test")).toBeInTheDocument();
      expect(screen.getByText("Todo bien")).toBeInTheDocument();
      expect(screen.getByText("2026-05-25")).toBeInTheDocument();
    });
  });

  it("shows rechazada details with reasoning in detail panel", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve(
          buildApiResponse({ results: [buildWithSolicitud(3, "rechazada")] }),
        ),
    });

    renderPage(<MantenimientosPage />);

    await waitFor(() => {
      expect(screen.getByText("Rechazada")).toBeInTheDocument();
    });

    const row = screen.getByText("#3").closest("tr");
    fireEvent.click(row!);

    await waitFor(() => {
      expect(screen.getByText("Falta presupuesto")).toBeInTheDocument();
    });
  });

  it("hides detail panel when clicking a row without solicitud", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve(
          buildApiResponse({ results: [buildApiItem({ id: 4 })] }), // no solicitud_extraccion
        ),
    });

    renderPage(<MantenimientosPage />);

    await waitFor(() => {
      expect(screen.getByText("#4")).toBeInTheDocument();
    });

    const row = screen.getByText("#4").closest("tr");
    fireEvent.click(row!);

    await waitFor(() => {
      expect(
        screen.queryByText(/Solicitud de extracción/i),
      ).not.toBeInTheDocument();
    });
  });

  it("closes detail panel when clicking the same row again", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve(
          buildApiResponse({ results: [buildWithSolicitud(5, "pendiente")] }),
        ),
    });

    renderPage(<MantenimientosPage />);

    await waitFor(() => {
      expect(screen.getByText("Pendiente")).toBeInTheDocument();
    });

    const row = screen.getByText("#5").closest("tr");
    fireEvent.click(row!);

    await waitFor(() => {
      expect(
        screen.getByText(/Solicitud de extracción/i),
      ).toBeInTheDocument();
    });

    // Click again to close
    fireEvent.click(row!);

    await waitFor(() => {
      expect(
        screen.queryByText(/Solicitud de extracción/i),
      ).not.toBeInTheDocument();
    });
  });

  it("shows detail for one row and switches when clicking another row", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve(
          buildApiResponse({
            results: [
              buildWithSolicitud(6, "pendiente"),
              buildWithSolicitud(7, "aprobada"),
            ],
          }),
        ),
    });

    renderPage(<MantenimientosPage />);

    await waitFor(() => {
      expect(screen.getAllByText("Pendiente").length).toBeGreaterThanOrEqual(1);
    });

    // Click row 6
    const row6 = screen.getByText("#6").closest("tr");
    fireEvent.click(row6!);

    await waitFor(() => {
      expect(screen.getByText(/Solicitud de extracción #106/)).toBeInTheDocument();
    });

    // Click row 7 — detail should switch
    const row7 = screen.getByText("#7").closest("tr");
    fireEvent.click(row7!);

    await waitFor(() => {
      expect(screen.getByText(/Solicitud de extracción #107/)).toBeInTheDocument();
      expect(screen.getAllByText("Aprobada").length).toBeGreaterThanOrEqual(2);
    });
  });
});
