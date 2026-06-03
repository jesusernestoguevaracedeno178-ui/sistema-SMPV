import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import AlertasPage from "../page";
import { FleetStatusProvider } from "@/lib/dashboard/fleet-status-context";

function renderPage(ui: React.ReactElement) {
  return render(<FleetStatusProvider>{ui}</FleetStatusProvider>);
}

// Mock next/navigation
vi.mock("next/navigation", () => ({
  usePathname: () => "/flota/alertas",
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
    vehiculo: { id: 1, matricula: "AA001AA", modelo: "Hilux" },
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

describe("AlertasPage", () => {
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

  it("renders the page title 'Alertas Preventivas'", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });

    renderPage(<AlertasPage />);

    await waitFor(() => {
      expect(screen.getByText("Alertas Preventivas")).toBeInTheDocument();
    });
  });

  it("renders the page description", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });

    renderPage(<AlertasPage />);

    await waitFor(() => {
      expect(
        screen.getByText(
          /Gestiona las alertas preventivas de la flota/i,
        ),
      ).toBeInTheDocument();
    });
  });

  it("displays alerta data in the table after successful fetch", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve(
          buildApiResponse({
            results: [
              buildApiItem({ id: 1, vehiculo: { id: 5, matricula: "AA001AA", modelo: "Hilux" } }),
              buildApiItem({
                id: 2,
                vehiculo: { id: 3, matricula: "BB222BB", modelo: "Ranger" },
                tipo_alerta: "revision",
                tipo_alerta_display: "Revisión",
                estado: "en_curso",
                estado_display: "En Curso",
              }),
            ],
          }),
        ),
    });

    renderPage(<AlertasPage />);

    await waitFor(() => {
      expect(screen.getByText("AA001AA")).toBeInTheDocument();
      expect(screen.getByText("BB222BB")).toBeInTheDocument();
      expect(screen.getAllByText("Mantenimiento")[0]).toBeInTheDocument();
      expect(screen.getByText("Revisión")).toBeInTheDocument();
      // "Pendiente" and "En Curso" appear in filter dropdown AND badge, so check they exist
      expect(screen.getAllByText("Pendiente").length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText("En Curso").length).toBeGreaterThanOrEqual(1);
    });
  });

  it("shows error banner on fetch failure", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockRejectedValue(
      new Error("Network error"),
    );

    renderPage(<AlertasPage />);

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
          Promise.resolve(buildApiResponse({ results: [buildApiItem()] })),
      });

    (global.fetch as ReturnType<typeof vi.fn>) = mockFetch;

    renderPage(<AlertasPage />);

    await waitFor(() => {
      expect(screen.getByText("Network error")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText("Reintentar"));

    await waitFor(() => {
      expect(screen.getByText("AA001AA")).toBeInTheDocument();
    });
  });

  it("filters by estado when filter dropdown changes", async () => {
    let capturedUrl = "";
    const mockFetch = vi.fn((url: string) => {
      capturedUrl += url;
      return Promise.resolve({
        ok: true,
        json: () =>
          Promise.resolve(
            buildApiResponse({ results: [buildApiItem()] }),
          ),
      });
    });

    (global.fetch as ReturnType<typeof vi.fn>) = mockFetch;

    renderPage(<AlertasPage />);

    await waitFor(() => {
      expect(screen.getByText("AA001AA")).toBeInTheDocument();
    });

    // Clear captured URL from initial render
    capturedUrl = "";

    // Change filter
    const select = screen.getByLabelText("Estado");
    fireEvent.change(select, { target: { value: "en_curso" } });

    await waitFor(() => {
      expect(capturedUrl).toContain("estado=en_curso");
    });
  });
});

describe("AlertasPage — search", () => {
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

    renderPage(<AlertasPage />);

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

    renderPage(<AlertasPage />);

    await waitFor(() => {
      expect(screen.getByText("Alertas Preventivas")).toBeInTheDocument();
    });

    capturedUrl = "";
    const input = screen.getByPlaceholderText("Buscar...");
    fireEvent.change(input, { target: { value: "freno" } });

    await new Promise((r) => setTimeout(r, 350));

    await waitFor(() => {
      expect(capturedUrl).toContain("search=freno");
    });
  });

  it("coalesces rapid keystrokes into a single API call", async () => {
    let callCount = 0;
    const mockFetch = vi.fn(() => {
      callCount++;
      return Promise.resolve({ ok: true, json: () => Promise.resolve(buildApiResponse()) });
    });
    (global.fetch as ReturnType<typeof vi.fn>) = mockFetch;

    renderPage(<AlertasPage />);

    await waitFor(() => {
      expect(screen.getByText("Alertas Preventivas")).toBeInTheDocument();
    });

    callCount = 0;
    const input = screen.getByPlaceholderText("Buscar...");
    fireEvent.change(input, { target: { value: "a" } });
    await new Promise((r) => setTimeout(r, 50));
    fireEvent.change(input, { target: { value: "ab" } });
    await new Promise((r) => setTimeout(r, 50));
    fireEvent.change(input, { target: { value: "abc" } });

    await new Promise((r) => setTimeout(r, 350));

    expect(callCount).toBe(1);
  });
});
