import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import SolicitudesPage from "@/app/(protected)/[rol]/flota/solicitudes/page";
import { FleetStatusProvider } from "@/lib/dashboard/fleet-status-context";

function renderPage(ui: React.ReactElement) {
  return render(<FleetStatusProvider>{ui}</FleetStatusProvider>);
}

vi.mock("next/navigation", () => ({
  usePathname: () => "/solicitudes",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

// Mock useAuth with a dynamic mock
const mockUseAuth = vi.fn();
vi.mock("@/lib/auth/context", () => ({
  useAuth: () => mockUseAuth(),
}));

// Mock the API
const mockFetchSolicitudes = vi.fn();
const mockFetchSolicitud = vi.fn();
vi.mock("@/lib/solicitudes/api", () => ({
  fetchSolicitudes: (...args: unknown[]) => mockFetchSolicitudes(...args),
  fetchSolicitud: (...args: unknown[]) => mockFetchSolicitud(...args),
  aprobarSolicitud: vi.fn(),
  rechazarSolicitud: vi.fn(),
}));

function buildSolicitud(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: 1,
    estado: "pendiente",
    fecha_solicitud: "2026-05-24T10:00:00Z",
    piezas_count: 3,
    tecnico_nombre: "Carlos López",
    vehiculo_dominio: "AA001AA",
    informe_id: 10,
    aprobacion: null,
    ...overrides,
  };
}

describe("SolicitudesPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    // Default auth: director with valid token
    mockUseAuth.mockReturnValue({
      tokens: { access: "test-access", refresh: "test-refresh" },
      user: {
        id: 1,
        username: "drdirector",
        email: "director@test.com",
        rol: "director",
        first_name: "Dr.",
        last_name: "Director",
        full_name: "Dr. Director",
        rol_display: "Director",
      },
      isAuthenticated: true,
      isLoading: false,
      isValidating: false,
      error: null,
      login: vi.fn(),
      logout: vi.fn(),
      clearError: vi.fn(),
    });

    mockFetchSolicitudes.mockResolvedValue({
      solicitudes: [
        buildSolicitud({ id: 1, vehiculo_dominio: "AA001AA" }),
        buildSolicitud({
          id: 2,
          estado: "aprobada",
          vehiculo_dominio: "BB222BB",
          tecnico_nombre: "Ana Martínez",
          piezas_count: 5,
        }),
      ],
      totalCount: 2,
      totalPages: 1,
    });
  });

  it("renders the page title", async () => {
    renderPage(<SolicitudesPage />);

    await waitFor(() => {
      expect(
        screen.getByText("Solicitudes de Extracción"),
      ).toBeInTheDocument();
    });
  });

  it("renders solicitudes in the table after loading", async () => {
    renderPage(<SolicitudesPage />);

    await waitFor(() => {
      expect(screen.getByText("AA001AA")).toBeInTheDocument();
      expect(screen.getByText("BB222BB")).toBeInTheDocument();
    });
  });

  it("renders estado filter dropdown", async () => {
    renderPage(<SolicitudesPage />);

    await waitFor(() => {
      const select = screen.getByLabelText("Estado");
      expect(select).toBeInTheDocument();
    });
  });

  it("shows error banner when API fails", async () => {
    mockFetchSolicitudes.mockRejectedValueOnce(new Error("Error de conexión"));

    renderPage(<SolicitudesPage />);

    await waitFor(() => {
      expect(screen.getByText("Error de conexión")).toBeInTheDocument();
    });
  });

  it("calls fetchSolicitud when director clicks a pendiente solicitud", async () => {
    mockFetchSolicitud.mockResolvedValue({
      ...buildSolicitud({ id: 1 }),
      piezas: [
        { codigo: "PZ-001", descripcion: "Filtro de aceite", cantidad_solicitada: 3 },
      ],
      tecnico: { id: 2, username: "Carlos López" },
      vehiculo: { id: 3, dominio: "AA001AA", modelo: "Test" },
    });

    renderPage(<SolicitudesPage />);

    await waitFor(() => {
      expect(screen.getByText("AA001AA")).toBeInTheDocument();
    });

    // Click on the AA001AA row to trigger handleSelectSolicitud
    const vehiculoCell = screen.getByText("AA001AA");
    const row = vehiculoCell.closest("tr");
    expect(row).not.toBeNull();
    fireEvent.click(row!);

    // Verify fetchSolicitud was called with the solicitud id and token
    await waitFor(() => {
      expect(mockFetchSolicitud).toHaveBeenCalledWith(1, "test-access");
    });
  });

  it("opens AprobacionDialog after fetching detail", async () => {
    mockFetchSolicitud.mockResolvedValue({
      ...buildSolicitud({ id: 1 }),
      piezas: [
        { codigo: "PZ-001", descripcion: "Filtro de aceite", cantidad_solicitada: 3 },
      ],
      tecnico: { id: 2, username: "Carlos López" },
      vehiculo: { id: 3, dominio: "AA001AA", modelo: "Test" },
    });

    renderPage(<SolicitudesPage />);

    await waitFor(() => {
      expect(screen.getByText("AA001AA")).toBeInTheDocument();
    });

    // Click on the AA001AA row
    const vehiculoCell = screen.getByText("AA001AA");
    const row = vehiculoCell.closest("tr");
    expect(row).not.toBeNull();
    fireEvent.click(row!);

    // Dialog should show the solicitud title
    await waitFor(() => {
      expect(screen.getByText("Solicitud #1")).toBeInTheDocument();
    });
  });
});

describe("SolicitudesPage — search", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mockUseAuth.mockReturnValue({
      tokens: { access: "test-access", refresh: "test-refresh" },
      user: {
        id: 1, username: "drdirector", email: "director@test.com",
        rol: "director", first_name: "Dr.", last_name: "Director",
        full_name: "Dr. Director", rol_display: "Director",
      },
      isAuthenticated: true, isLoading: false, isValidating: false, error: null,
      login: vi.fn(), logout: vi.fn(), clearError: vi.fn(),
    });

    mockFetchSolicitudes.mockResolvedValue({
      solicitudes: [buildSolicitud({ id: 1, vehiculo_dominio: "AA001AA" })],
      totalCount: 1, totalPages: 1,
    });
  });

  it("renders a search input", async () => {
    renderPage(<SolicitudesPage />);

    await waitFor(() => {
      expect(screen.getByPlaceholderText("Buscar...")).toBeInTheDocument();
    });
  });

  it("includes search param in API call after typing", async () => {
    renderPage(<SolicitudesPage />);

    await waitFor(() => {
      expect(screen.getByText("AA001AA")).toBeInTheDocument();
    });

    const input = screen.getByPlaceholderText("Buscar...");
    fireEvent.change(input, { target: { value: "juan" } });

    // Wait for debounce
    await new Promise((r) => setTimeout(r, 350));

    // fetchSolicitudes is called with (token, page, estado, search)
    const lastCall = mockFetchSolicitudes.mock.calls[mockFetchSolicitudes.mock.calls.length - 1];
    expect(lastCall[3]).toBe("juan");
  });

  it("coalesces rapid keystrokes into a single API call", async () => {
    renderPage(<SolicitudesPage />);

    await waitFor(() => {
      expect(screen.getByText("AA001AA")).toBeInTheDocument();
    });

    mockFetchSolicitudes.mockClear();

    const input = screen.getByPlaceholderText("Buscar...");
    fireEvent.change(input, { target: { value: "a" } });
    await new Promise((r) => setTimeout(r, 50));
    fireEvent.change(input, { target: { value: "ab" } });
    await new Promise((r) => setTimeout(r, 50));
    fireEvent.change(input, { target: { value: "abc" } });

    await new Promise((r) => setTimeout(r, 350));

    // Should have called fetchSolicitudes once for the debounced value
    expect(mockFetchSolicitudes).toHaveBeenCalledTimes(1);
  });
});
