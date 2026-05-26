import { describe, it, expect, vi, beforeEach, afterEach, type Mock } from "vitest";
import { render, screen, act, fireEvent } from "@testing-library/react";
import ReportesAveriasPage from "../page";
import { useAuth } from "@/lib/auth/context";
import { FleetStatusProvider } from "@/lib/dashboard/fleet-status-context";
import * as api from "@/lib/averias/api";

vi.mock("@/lib/auth/context", () => ({
  useAuth: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: vi.fn(),
  usePathname: vi.fn(() => "/reportes-averias"),
  useSearchParams: vi.fn(() => new URLSearchParams()),
}));

const mockAveriaData = {
  averias: [
    {
      id: 1,
      vehiculo: 1,
      vehiculo_matricula: "AA001AA",
      vehiculo_modelo: "Hilux",
      nivel_urgencia: "alta" as const,
      nivel_urgencia_display: "Alta",
      estado: "reportada" as const,
      estado_display: "Reportada",
      descripcion: "Fallo en el motor",
      fecha_reporte: "2026-05-26T10:00:00Z",
      creado_por: 1,
      creado_por_nombre: "Admin User",
      created_at: "2026-05-26T10:00:00Z",
      updated_at: "2026-05-26T10:00:00Z",
    },
  ],
  totalCount: 1,
  totalPages: 1,
};

let fetchAveriasMock: Mock;

beforeEach(() => {
  vi.useFakeTimers();

  (useAuth as Mock).mockReturnValue({
    tokens: { access: "test-token", refresh: "test-refresh" },
    user: {
      id: 1,
      username: "admin",
      email: "admin@test.com",
      full_name: "Admin User",
      first_name: "Admin",
      last_name: "User",
      rol: "director",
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

  fetchAveriasMock = vi.spyOn(api, "fetchAverias").mockResolvedValue(mockAveriaData);

  vi.stubGlobal(
    "matchMedia",
    vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("ReportesAveriasPage — debounce & loading split", () => {
  function renderPage() {
    return render(
      <FleetStatusProvider>
        <ReportesAveriasPage />
      </FleetStatusProvider>,
    );
  }

  it("shows skeleton on initial load", async () => {
    fetchAveriasMock.mockImplementation(
      () =>
        new Promise(() => {
          /* never resolves */
        }),
    );

    renderPage();

    const skeletons = document.querySelectorAll(".skeleton");
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it("shows averia data once API resolves", async () => {
    renderPage();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });

    expect(screen.getByText("AA001AA")).toBeInTheDocument();
    expect(screen.getByText("Fallo en el motor")).toBeInTheDocument();
  });

  it("debounces search and triggers refetch after delay", async () => {
    renderPage();

    // Wait for initial load
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });

    expect(fetchAveriasMock).toHaveBeenCalledTimes(1);

    // Type in search
    const searchInput = screen.getByPlaceholderText(/buscar por descripción o matrícula/i);
    fireEvent.change(searchInput, { target: { value: "motor" } });

    // Should NOT fire yet (debounce 300ms not elapsed)
    expect(fetchAveriasMock).toHaveBeenCalledTimes(1);

    // Advance past debounce delay
    await act(async () => {
      await vi.advanceTimersByTimeAsync(400);
    });

    // Should fire after debounce
    expect(fetchAveriasMock).toHaveBeenCalledTimes(2);
  });
});
